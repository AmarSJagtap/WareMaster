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
public class StockController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly StockService _stock;
    private readonly UserAccessService _access;
    private readonly AuditService _audit;

    public StockController(AppDbContext db, StockService stock, UserAccessService access, AuditService audit)
    {
        _db = db;
        _stock = stock;
        _access = access;
        _audit = audit;
    }

    [HttpGet]
    public IActionResult GetStock([FromQuery] string? search, [FromQuery] string? supplier, [FromQuery] string? location)
    {
        if (!_access.HasScreenAccess(User, "stock"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var account = User.FindFirst("account")?.Value;

        var supplierFilter = role == "supplier" ? account : supplier;
        var customerFilter = role == "customer" ? account : null;

        var stock = _stock.BuildStock(supplierFilter, customerFilter);

        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            stock = stock.Where(x =>
                x.PartCode.ToLower().Contains(s) ||
                x.Description.ToLower().Contains(s) ||
                (x.LotBatch?.ToLower().Contains(s) ?? false)
            ).ToList();
        }

        if (!string.IsNullOrEmpty(location))
            stock = stock.Where(x => x.Location == location).ToList();

        return Ok(stock);
    }

    [HttpGet("locations")]
    public IActionResult GetLocations([FromQuery] string warehouse = "Chicago-IL-01")
    {
        if (!_access.HasScreenAccess(User, "locations"))
            return Forbid();

        var stock = _stock.BuildStock();
        var locations = _db.StorageLocations
            .Where(l => l.IsActive && l.Warehouse == warehouse)
            .OrderBy(l => l.Code).ToList();
        var bins = new List<object>();

        foreach (var loc in locations)
        {
            var items = stock.Where(x => x.Location == loc.Code).ToList();
            var qty = items.Sum(x => x.Qty);
            var capacity = loc.BinCapacity > 0 ? loc.BinCapacity : 1000;
            var pct = Math.Min(100, (int)Math.Round((double)qty / capacity * 100));

            bins.Add(new
            {
                bin = loc.Code,
                qty,
                pct,
                capacity,
                items = items.Select(i => new
                {
                    i.PartCode,
                    i.Supplier,
                    i.Qty,
                    i.LotBatch,
                    i.NumPacks,
                    i.PerPackQty,
                    i.PackType,
                    i.FifoSeq
                })
            });
        }

        return Ok(bins);
    }

    [HttpGet("transfers")]
    public IActionResult GetTransferHistory()
    {
        if (!_access.HasScreenAccess(User, "stock"))
            return Forbid();

        var transfers = _db.AuditLogs
            .Where(a => a.Action == "Stock Transfer")
            .OrderByDescending(a => a.CreatedAt)
            .Take(200)
            .Select(a => new
            {
                a.Time,
                a.User,
                a.Detail,
                a.CreatedAt
            })
            .ToList();

        return Ok(transfers);
    }

    [HttpPost("transfer")]
    public IActionResult TransferStock([FromBody] StockTransferRequest req)
    {
        if (!_access.HasScreenAccess(User, "stock"))
            return Forbid();

        if (string.IsNullOrWhiteSpace(req.PartCode) || string.IsNullOrWhiteSpace(req.FromBin) || string.IsNullOrWhiteSpace(req.ToBin))
            return BadRequest(new { message = "Part Code, From Bin, and To Bin are required" });

        if (req.FromBin == req.ToBin)
            return BadRequest(new { message = "Source and destination bins cannot be the same" });

        if (req.TransferQty <= 0)
            return BadRequest(new { message = "Transfer quantity must be greater than zero" });

        // Find matching InwardLine(s) at the source bin, FIFO order
        var lines = _db.InwardLines
            .Where(l => l.PartCode == req.PartCode && l.Location == req.FromBin)
            .OrderBy(l => l.Id)
            .ToList();

        if (!lines.Any())
            return BadRequest(new { message = $"No stock found for {req.PartCode} at {req.FromBin}" });

        // Check available qty (need stock service to account for dispatched)
        var stock = _stock.BuildStock();
        var available = stock
            .Where(s => s.PartCode == req.PartCode && s.Location == req.FromBin)
            .Sum(s => s.Qty);

        if (available < req.TransferQty)
            return BadRequest(new { message = $"Insufficient stock. Available: {available}, Requested: {req.TransferQty}" });

        // Check target bin capacity
        var targetLoc = _db.StorageLocations.FirstOrDefault(l => l.Code == req.ToBin && l.IsActive);
        if (targetLoc != null && targetLoc.BinCapacity > 0)
        {
            var targetQty = stock.Where(s => s.Location == req.ToBin).Sum(s => s.Qty);
            if (targetQty + req.TransferQty > targetLoc.BinCapacity)
                return BadRequest(new { message = $"Target bin {req.ToBin} capacity exceeded. Current: {targetQty}/{targetLoc.BinCapacity}" });
        }

        // Move qty across InwardLines (FIFO), using net available per line
        var remaining = req.TransferQty;
        // Build a map of already-dispatched qty per line (distribute by GRN+part, FIFO)
        var challans = _db.Challans.Include(c => c.Lines).ToList();
        var dispByGrnPart = challans.SelectMany(c => c.Lines)
            .Where(cl => !string.IsNullOrEmpty(cl.FromGRN))
            .GroupBy(cl => (cl.FromGRN!, cl.PartCode))
            .ToDictionary(g => g.Key, g => g.Sum(cl => cl.DispQty));

        // Build InwardId → GrnNo map
        var inwardGrnMap = _db.Inwards.ToDictionary(i => i.Id, i => i.GrnNo);

        foreach (var line in lines)
        {
            if (remaining <= 0) break;

            // Calculate net available for this line
            var grnNo = inwardGrnMap.GetValueOrDefault(line.InwardId, "");
            var dispKey = (grnNo, line.PartCode);
            var siblingLines = _db.InwardLines
                .Where(l => l.PartCode == line.PartCode && l.InwardId == line.InwardId)
                .OrderBy(l => l.Id).ToList();
            var totalDisp = dispByGrnPart.GetValueOrDefault(dispKey, 0);
            var remainDisp = totalDisp;
            var lineDispatched = 0;
            foreach (var sib in siblingLines)
            {
                var d = Math.Min(remainDisp, sib.Qty);
                if (sib.Id == line.Id) lineDispatched = d;
                remainDisp -= d;
            }

            var lineAvail = Math.Max(0, line.Qty - lineDispatched);
            if (lineAvail <= 0) continue;
            var moveQty = Math.Min(remaining, lineAvail);

            if (moveQty == lineAvail)
            {
                // Move entire line
                line.Location = req.ToBin;
            }
            else
            {
                // Split the line: reduce current, create new line at target
                line.Qty -= moveQty;
                line.NumPacks = line.PerPackQty > 0 ? (int)Math.Ceiling((double)line.Qty / line.PerPackQty) : line.NumPacks;

                var newLine = new Models.InwardLine
                {
                    InwardId = line.InwardId,
                    PartCode = line.PartCode,
                    Description = line.Description,
                    Category = line.Category,
                    Qty = moveQty,
                    PackType = line.PackType,
                    NumPacks = line.PerPackQty > 0 ? (int)Math.Ceiling((double)moveQty / line.PerPackQty) : 1,
                    PerPackQty = line.PerPackQty,
                    LotBatch = line.LotBatch,
                    Expiry = line.Expiry,
                    Location = req.ToBin,
                    Weight = line.Weight > 0 ? line.Weight * moveQty / (moveQty + line.Qty) : 0,
                    LinkedCustomer = line.LinkedCustomer
                };
                _db.InwardLines.Add(newLine);
            }
            remaining -= moveQty;
        }

        _db.SaveChanges();

        var username = User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";
        _audit.Log(username, "Stock Transfer", $"{req.PartCode} · {req.TransferQty} units · {req.FromBin} → {req.ToBin}");

        return Ok(new { message = $"Transferred {req.TransferQty} units of {req.PartCode} from {req.FromBin} to {req.ToBin}" });
    }
}

public class StockTransferRequest
{
    public string PartCode { get; set; } = string.Empty;
    public string FromBin { get; set; } = string.Empty;
    public string ToBin { get; set; } = string.Empty;
    public int TransferQty { get; set; }
}
