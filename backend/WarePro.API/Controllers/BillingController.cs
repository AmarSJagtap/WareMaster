using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models;
using WarePro.API.Models.DTOs;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BillingController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;
    private readonly UserAccessService _access;

    public BillingController(AppDbContext db, AuditService audit, UserAccessService access)
    {
        _db = db;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public IActionResult GetAll([FromQuery] string? status)
    {
        if (!_access.HasScreenAccess(User, "billing"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var query = _db.BillingInvoices.Include(b => b.Lines).AsQueryable();

        if (role == "supplier" && account != null)
            query = query.Where(b => b.ToName == account);
        if (role == "customer" && account != null)
            query = query.Where(b => b.ToName == account);
        if (!string.IsNullOrEmpty(status))
            query = query.Where(b => b.Status == status);

        return Ok(query.OrderByDescending(b => b.CreatedAt).ToList());
    }

    [HttpGet("{invoiceNo}")]
    public IActionResult GetByNo(string invoiceNo)
    {
        if (!_access.HasScreenAccess(User, "billing"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var inv = _db.BillingInvoices.Include(b => b.Lines)
            .FirstOrDefault(b => b.InvoiceNo == invoiceNo);
        if (inv == null) return NotFound();
        if ((role == "supplier" || role == "customer") && account != null && inv.ToName != account)
            return Forbid();
        return Ok(inv);
    }

    [HttpPost]
    public IActionResult Create([FromBody] BillingInvoiceDto dto)
    {
        if (!_access.HasScreenAccess(User, "billing"))
            return Forbid();

        if (string.IsNullOrWhiteSpace(dto.InvoiceNo))
            return BadRequest(new { message = "Invoice number is required" });

        if (string.IsNullOrWhiteSpace(dto.ToName))
            return BadRequest(new { message = "Bill-to name is required" });

        if (dto.Lines.Count == 0)
            return BadRequest(new { message = "At least one billing line is required" });

        if (dto.Lines.Any(l => l.Qty <= 0 || l.Rate <= 0))
            return BadRequest(new { message = "All lines must have positive quantity and rate" });

        if (_db.BillingInvoices.Any(b => b.InvoiceNo == dto.InvoiceNo))
            return BadRequest(new { message = $"Invoice {dto.InvoiceNo} already exists" });

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";

        var lines = dto.Lines.Select(l => new BillingLine
        {
            Service = l.Service,
            Qty = l.Qty,
            Rate = l.Rate,
            Amount = l.Qty * l.Rate
        }).ToList();

        var subtotal = lines.Sum(l => l.Amount);

        var invoice = new BillingInvoice
        {
            InvoiceNo = dto.InvoiceNo,
            Date = dto.Date,
            Period = dto.Period,
            ToType = dto.ToType,
            ToName = dto.ToName,
            Lines = lines,
            Subtotal = subtotal,
            Tax = subtotal * 0.1,
            Total = subtotal * 1.1,
            Status = "Unpaid",
            CreatedBy = username
        };

        _db.BillingInvoices.Add(invoice);
        _db.SaveChanges();

        _audit.Log(username, "Billing Invoice Created", $"{dto.InvoiceNo} · {dto.ToName} · ${invoice.Total:F2}");

        return Ok(invoice);
    }

    [HttpPut("{invoiceNo}/mark-paid")]
    public IActionResult MarkPaid(string invoiceNo)
    {
        if (!_access.HasScreenAccess(User, "billing"))
            return Forbid();

        var inv = _db.BillingInvoices.FirstOrDefault(b => b.InvoiceNo == invoiceNo);
        if (inv == null) return NotFound();

        inv.Status = "Paid";
        _db.SaveChanges();

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";
        _audit.Log(username, "Invoice Marked Paid", invoiceNo);

        return Ok(new { message = "Marked as paid", invoiceNo });
    }

    [HttpGet("rate-card")]
    public IActionResult GetRateCard()
    {
        if (!_access.HasScreenAccess(User, "billing"))
            return Forbid();

        var rates = new[]
        {
            new { Service = "Storage", Unit = "Per pallet / week", Rate = 18.00, BilledTo = "Supplier", Notes = "Racked storage, climate-controlled available" },
            new { Service = "Inward Handling", Unit = "Per consignment", Rate = 45.00, BilledTo = "Supplier", Notes = "Unloading, counting, QR labeling, putaway" },
            new { Service = "Outward Handling", Unit = "Per dispatch", Rate = 35.00, BilledTo = "Customer", Notes = "Pick, pack, label, dispatch documentation" },
            new { Service = "Labeling / QR Printing", Unit = "Per label", Rate = 0.50, BilledTo = "Supplier / Customer", Notes = "Thermal barcode & QR labels" },
            new { Service = "Repackaging", Unit = "Per hour", Rate = 28.00, BilledTo = "As agreed", Notes = "Repacking, relabeling per customer spec" },
            new { Service = "Pick & Pack", Unit = "Per order line", Rate = 1.20, BilledTo = "Customer", Notes = "FIFO pick, quality check, pack" },
            new { Service = "Custom Clearance Assistance", Unit = "Per shipment", Rate = 120.00, BilledTo = "Supplier", Notes = "CBP / ISF documentation support" },
            new { Service = "Cycle Count", Unit = "Per SKU", Rate = 2.50, BilledTo = "Supplier", Notes = "Physical verification & reconciliation" },
            new { Service = "Returns Processing", Unit = "Per RMA", Rate = 25.00, BilledTo = "Customer", Notes = "Receive, inspect, disposition, restock" },
        };
        return Ok(rates);
    }
}
