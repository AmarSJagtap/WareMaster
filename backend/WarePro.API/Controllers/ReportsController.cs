using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReportsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly StockService _stock;
    private readonly UserAccessService _access;

    public ReportsController(AppDbContext db, StockService stock, UserAccessService access)
    {
        _db = db;
        _stock = stock;
        _access = access;
    }

    [HttpGet("stock-statement")]
    public IActionResult StockStatement()
    {
        if (!_access.HasScreenAccess(User, "reports"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var supplierFilter = role == "supplier" ? account : null;
        var customerFilter = role == "customer" ? account : null;

        var stock = _stock.BuildStock(supplierFilter, customerFilter);

        var grouped = stock.GroupBy(s => s.PartCode).Select(g => new
        {
            PartCode = g.Key,
            Description = g.First().Description,
            Supplier = g.First().Supplier,
            Location = string.Join(", ", g.Select(x => x.Location).Distinct()),
            TotalQty = g.Sum(x => x.Qty),
            Lots = g.Count(),
            MinDoh = g.Min(x => x.DaysOnHand),
            MaxDoh = g.Max(x => x.DaysOnHand),
            Status = g.Sum(x => x.Qty) < 30 ? "Low" : g.Sum(x => x.Qty) < 100 ? "Normal" : "Healthy"
        });

        return Ok(grouped);
    }

    [HttpGet("aging")]
    public IActionResult Aging()
    {
        if (!_access.HasScreenAccess(User, "reports"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var supplierFilter = role == "supplier" ? account : null;
        var customerFilter = role == "customer" ? account : null;

        var stock = _stock.BuildStock(supplierFilter, customerFilter)
            .OrderByDescending(s => s.DaysOnHand)
            .Select(s => new
            {
                s.PartCode,
                s.Description,
                s.Supplier,
                s.GrnNo,
                s.LotBatch,
                s.Qty,
                s.InwardDate,
                s.DaysOnHand,
                Risk = s.DaysOnHand > 60 ? "High Risk" : s.DaysOnHand > 30 ? "Medium" : "Low"
            });

        return Ok(stock);
    }

    [HttpGet("movement")]
    public IActionResult Movement([FromQuery] string? from, [FromQuery] string? to)
    {
        if (!_access.HasScreenAccess(User, "reports"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;
        var inwards = _db.Inwards.Include(i => i.Lines).ToList();
        var challans = _db.Challans.Include(c => c.Lines).ToList();

        if (role == "supplier" && account != null)
            inwards = inwards.Where(i => i.Supplier == account).ToList();
        if (role == "customer" && account != null)
        {
            inwards = inwards.Where(i => i.Customer == account).ToList();
            challans = challans.Where(c => c.Customer == account).ToList();
        }

        var locWarehouseMap = _db.StorageLocations
            .Where(l => l.IsActive)
            .ToDictionary(l => l.Code, l => l.Warehouse);

        var movements = new List<object>();

        foreach (var iw in inwards)
        {
            foreach (var l in iw.Lines)
            {
                movements.Add(new
                {
                    Date = iw.InwardDate,
                    Type = "IN",
                    Reference = $"{iw.GrnNo}/{iw.InvoiceNo}",
                    PartCode = l.PartCode,
                    Party = iw.Supplier,
                    Qty = l.Qty,
                    Location = l.Location,
                    Warehouse = locWarehouseMap.GetValueOrDefault(l.Location ?? "", "—"),
                    LotBatch = l.LotBatch
                });
            }
        }

        foreach (var dc in challans)
        {
            foreach (var l in dc.Lines)
            {
                movements.Add(new
                {
                    Date = dc.Date,
                    Type = "OUT",
                    Reference = $"{dc.DcNo}/{dc.PoNo}",
                    PartCode = l.PartCode,
                    Party = dc.Customer,
                    Qty = l.DispQty,
                    Location = l.Location ?? "—",
                    Warehouse = locWarehouseMap.GetValueOrDefault(l.Location ?? "", "—"),
                    LotBatch = l.LotBatch ?? "—"
                });
            }
        }

        return Ok(movements
            .Where(m => {
                var dateStr = ((dynamic)m).Date as string ?? "";
                if (!string.IsNullOrEmpty(from) && string.Compare(dateStr, from, StringComparison.Ordinal) < 0) return false;
                if (!string.IsNullOrEmpty(to) && string.Compare(dateStr, to, StringComparison.Ordinal) > 0) return false;
                return true;
            })
            .OrderByDescending(m => ((dynamic)m).Date));
    }

    [HttpGet("billing-summary")]
    public IActionResult BillingSummary()
    {
        if (!_access.HasScreenAccess(User, "reports"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var query = _db.BillingInvoices.AsQueryable();

        if (role == "supplier" && account != null)
            query = query.Where(b => b.ToName == account);
        if (role == "customer" && account != null)
            query = query.Where(b => b.ToName == account);

        var invoices = query.ToList();
        var total = invoices.Sum(b => b.Total);
        var paid = invoices.Where(b => b.Status == "Paid").Sum(b => b.Total);

        return Ok(new
        {
            TotalBilled = total,
            Collected = paid,
            Outstanding = total - paid,
            Invoices = invoices.Select(b => new
            {
                b.InvoiceNo,
                b.Date,
                b.Period,
                b.ToName,
                b.ToType,
                b.Total,
                b.Status
            })
        });
    }
}
