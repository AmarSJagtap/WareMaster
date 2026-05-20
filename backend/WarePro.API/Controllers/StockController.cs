using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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

    public StockController(AppDbContext db, StockService stock, UserAccessService access)
    {
        _db = db;
        _stock = stock;
        _access = access;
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
        var locations = _db.StorageLocations.Where(l => l.IsActive).OrderBy(l => l.Code).ToList();
        var bins = new List<object>();

        foreach (var loc in locations)
        {
            var items = stock.Where(x => x.Location == loc.Code).ToList();
            var qty = items.Sum(x => x.Qty);
            var capacity = loc.BinCapacity > 0 ? loc.BinCapacity : 1000;
            var pct = (int)Math.Round((double)qty / capacity * 100);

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
}
