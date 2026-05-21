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
public class InwardController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _audit;
    private readonly UserAccessService _access;

    public InwardController(AppDbContext db, AuditService audit, UserAccessService access)
    {
        _db = db;
        _audit = audit;
        _access = access;
    }

    [HttpGet]
    public IActionResult GetAll([FromQuery] string? search, [FromQuery] string? supplier)
    {
        if (!_access.HasScreenAccess(User, "inward"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var query = _db.Inwards.Include(i => i.Lines).AsQueryable();

        if (role == "supplier" && account != null)
            query = query.Where(i => i.Supplier == account);
        if (role == "customer" && account != null)
            query = query.Where(i => i.Customer == account);

        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            query = query.Where(i =>
                i.GrnNo.ToLower().Contains(s) ||
                i.InvoiceNo.ToLower().Contains(s) ||
                i.Supplier.ToLower().Contains(s) ||
                i.Lines.Any(l => l.PartCode.ToLower().Contains(s)));
        }

        if (!string.IsNullOrEmpty(supplier))
            query = query.Where(i => i.Supplier == supplier);

        return Ok(query.OrderByDescending(i => i.CreatedAt).ToList());
    }

    [HttpGet("{grnNo}")]
    public IActionResult GetByGrn(string grnNo)
    {
        if (!_access.HasScreenAccess(User, "inward"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var inward = _db.Inwards.Include(i => i.Lines)
            .FirstOrDefault(i => i.GrnNo == grnNo);
        if (inward == null) return NotFound();
        if (role == "supplier" && account != null && inward.Supplier != account)
            return Forbid();
        if (role == "customer" && account != null && inward.Customer != account)
            return Forbid();
        return Ok(inward);
    }

    [HttpPost]
    public IActionResult Create([FromBody] InwardDto dto)
    {
        if (!_access.HasScreenAccess(User, "inward"))
            return Forbid();

        if (string.IsNullOrWhiteSpace(dto.GrnNo) || string.IsNullOrWhiteSpace(dto.InvoiceNo) || string.IsNullOrWhiteSpace(dto.Supplier))
            return BadRequest(new { message = "GRN#, Invoice No., and Supplier are required" });

        if (!DateTime.TryParse(dto.InwardDate, out _))
            return BadRequest(new { message = "Invalid inward date format" });
        if (!string.IsNullOrEmpty(dto.InvoiceDate) && !DateTime.TryParse(dto.InvoiceDate, out _))
            return BadRequest(new { message = "Invalid invoice date format" });

        if (dto.Lines.Count == 0)
            return BadRequest(new { message = "At least one part line is required" });

        // Check duplicate GRN
        if (_db.Inwards.Any(i => i.GrnNo == dto.GrnNo))
            return BadRequest(new { message = $"GRN# {dto.GrnNo} already exists" });

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";

        var inward = new Inward
        {
            GrnNo = dto.GrnNo,
            InvoiceNo = dto.InvoiceNo,
            InvoiceDate = dto.InvoiceDate,
            InwardDate = dto.InwardDate,
            Supplier = dto.Supplier,
            Vehicle = dto.Vehicle,
            GrossWeight = dto.GrossWeight,
            Condition = dto.Condition,
            Remarks = dto.Remarks,
            Status = "Received",
            Customer = dto.Lines.Select(l => l.LinkedCustomer).Where(c => !string.IsNullOrWhiteSpace(c)).Distinct().FirstOrDefault(),
            CreatedBy = username,
            Lines = dto.Lines.Select(l => new InwardLine
            {
                PartCode = l.PartCode,
                Description = l.Description,
                Category = l.Category,
                Qty = l.NumPacks * l.PerPackQty,
                PackType = l.PackType,
                NumPacks = l.NumPacks,
                PerPackQty = l.PerPackQty,
                LotBatch = l.LotBatch,
                Expiry = l.Expiry,
                Location = l.Location,
                Weight = l.Weight,
                LinkedCustomer = l.LinkedCustomer
            }).ToList()
        };

        _db.Inwards.Add(inward);
        _db.SaveChanges();

        _audit.Log(username, "Inward Entry", $"{dto.GrnNo} · {dto.Supplier} · {dto.Lines.Count} parts");

        return Ok(inward);
    }

    [HttpDelete("{grnNo}")]
    public IActionResult Delete(string grnNo)
    {
        if (!_access.HasScreenAccess(User, "inward"))
            return Forbid();

        var inward = _db.Inwards.Include(i => i.Lines).FirstOrDefault(i => i.GrnNo == grnNo);
        if (inward == null) return NotFound();

        // Check if any dispatch references this GRN
        var hasDispatches = _db.Challans.Include(c => c.Lines)
            .Any(c => c.Lines.Any(l => l.FromGRN == grnNo));
        if (hasDispatches)
            return BadRequest(new { message = "Cannot delete — dispatches reference this GRN" });

        _db.Inwards.Remove(inward);
        _db.SaveChanges();

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";
        _audit.Log(username, "Inward Deleted", grnNo);

        return Ok(new { message = $"Inward {grnNo} deleted" });
    }

    [HttpGet("next-grn")]
    public IActionResult GetNextGrn()
    {
        if (!_access.HasScreenAccess(User, "inward"))
            return Forbid();

        var max = _db.Inwards
            .Select(i => i.GrnNo)
            .AsEnumerable()
            .Select(g =>
            {
                var parts = g.Split('-');
                return parts.Length >= 3 && int.TryParse(parts[^1], out var n) ? n : 0;
            })
            .DefaultIfEmpty(1000)
            .Max();

        return Ok(new { grnNo = $"GRN-{DateTime.UtcNow.Year}-{max + 1}" });
    }
}
