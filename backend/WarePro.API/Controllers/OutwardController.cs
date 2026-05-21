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
public class OutwardController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly StockService _stock;
    private readonly AuditService _audit;
    private readonly UserAccessService _access;

    public OutwardController(AppDbContext db, StockService stock, AuditService audit, UserAccessService access)
    {
        _db = db;
        _stock = stock;
        _audit = audit;
        _access = access;
    }

    [HttpGet("challans")]
    public IActionResult GetChallans([FromQuery] string? search)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var query = _db.Challans.Include(c => c.Lines).AsQueryable();

        if (role == "customer" && account != null)
            query = query.Where(c => c.Customer == account);

        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            query = query.Where(c =>
                c.DcNo.ToLower().Contains(s) ||
                (c.PoNo != null && c.PoNo.ToLower().Contains(s)) ||
                c.Customer.ToLower().Contains(s));
        }

        return Ok(query.OrderByDescending(c => c.CreatedAt).ToList());
    }

    [HttpGet("challans/{dcNo}")]
    public IActionResult GetChallan(string dcNo)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var challan = _db.Challans.Include(c => c.Lines)
            .FirstOrDefault(c => c.DcNo == dcNo);
        if (challan == null) return NotFound();
        if (role == "customer" && account != null && challan.Customer != account)
            return Forbid();
        return Ok(challan);
    }

    [HttpPost]
    public IActionResult CreateDispatch([FromBody] ChallanDto dto)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        if (string.IsNullOrWhiteSpace(dto.DcNo) || string.IsNullOrWhiteSpace(dto.Customer))
            return BadRequest(new { message = "DC No. and Customer are required" });

        if (!DateTime.TryParse(dto.Date, out _))
            return BadRequest(new { message = "Invalid dispatch date format" });

        if (dto.Lines.Count == 0)
            return BadRequest(new { message = "At least one part line is required" });

        // Validate positive quantities
        foreach (var line in dto.Lines)
        {
            if (line.DispQty <= 0)
                return BadRequest(new { message = $"Dispatch quantity for {line.PartCode} must be greater than zero" });
        }

        // Check duplicate DC number
        if (_db.Challans.Any(c => c.DcNo == dto.DcNo))
            return BadRequest(new { message = $"DC No. {dto.DcNo} already exists" });

        // Validate FIFO stock availability
        foreach (var line in dto.Lines)
        {
            var fifo = _stock.GetFifoStock(line.PartCode);
            if (fifo == null)
                return BadRequest(new { message = $"Part {line.PartCode} not found in stock" });
            if (fifo.Qty < line.DispQty)
                return BadRequest(new { message = $"Insufficient stock for {line.PartCode}. Available: {fifo.Qty}, Requested: {line.DispQty}" });
        }

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";

        var challan = new Challan
        {
            DcNo = dto.DcNo,
            PoNo = dto.PoNo,
            Date = dto.Date,
            Customer = dto.Customer,
            Carrier = dto.Carrier,
            Vehicle = dto.Vehicle,
            Address = dto.Address,
            Status = "Dispatched",
            CreatedBy = username,
            Lines = dto.Lines.Select(l => new ChallanLine
            {
                PartCode = l.PartCode,
                Description = l.Description,
                DispQty = l.DispQty,
                FromGRN = l.FromGRN,
                LotBatch = l.LotBatch,
                Location = l.Location,
                NumPacks = l.NumPacks,
                PackType = l.PackType
            }).ToList()
        };

        _db.Challans.Add(challan);
        _db.SaveChanges();

        _audit.Log(username, "Outward Dispatch", $"{dto.DcNo} · {dto.Customer} · {dto.Lines.Count} parts");

        return Ok(challan);
    }

    [HttpDelete("challans/{dcNo}")]
    public IActionResult Delete(string dcNo)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var challan = _db.Challans.Include(c => c.Lines).FirstOrDefault(c => c.DcNo == dcNo);
        if (challan == null) return NotFound();

        if (challan.Status == "Delivered")
            return BadRequest(new { message = "Cannot delete a delivered challan" });

        _db.Challans.Remove(challan);
        _db.SaveChanges();

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";
        _audit.Log(username, "Challan Deleted", dcNo);

        return Ok(new { message = $"Challan {dcNo} deleted" });
    }

    [HttpPut("challans/{dcNo}/status")]
    public IActionResult UpdateStatus(string dcNo, [FromBody] StatusUpdateRequest req)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var challan = _db.Challans.FirstOrDefault(c => c.DcNo == dcNo);
        if (challan == null) return NotFound();

        var validStatuses = new[] { "Dispatched", "In Transit", "Delivered" };
        if (!validStatuses.Contains(req.Status))
            return BadRequest(new { message = "Invalid status. Use: Dispatched, In Transit, or Delivered" });

        challan.Status = req.Status;
        _db.SaveChanges();

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";
        _audit.Log(username, "Challan Status", $"{dcNo} → {req.Status}");

        return Ok(challan);
    }

    [HttpGet("next-dc")]
    public IActionResult GetNextDc()
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var max = _db.Challans
            .Select(c => c.DcNo)
            .AsEnumerable()
            .Select(d =>
            {
                var parts = d.Split('-');
                return parts.Length >= 3 && int.TryParse(parts[^1], out var n) ? n : 0;
            })
            .DefaultIfEmpty(5000)
            .Max();

        return Ok(new { dcNo = $"DC-{DateTime.UtcNow.Year}-{max + 1}" });
    }

    [HttpGet("fifo/{partCode}")]
    public IActionResult GetFifoInfo(string partCode)
    {
        if (!_access.HasScreenAccess(User, "outward"))
            return Forbid();

        var fifo = _stock.GetFifoStock(partCode);
        if (fifo == null)
            return NotFound(new { message = "Part not found in stock" });
        return Ok(fifo);
    }
}

public class StatusUpdateRequest
{
    public string Status { get; set; } = string.Empty;
}
