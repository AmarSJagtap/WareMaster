using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models.DTOs;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly StockService _stock;
    private readonly UserAccessService _access;

    public DashboardController(AppDbContext db, StockService stock, UserAccessService access)
    {
        _db = db;
        _stock = stock;
        _access = access;
    }

    [HttpGet]
    public IActionResult Get()
    {
        if (!_access.HasScreenAccess(User, "dashboard"))
            return Forbid();

        var role = User.FindFirst(ClaimTypes.Role)?.Value ?? "operator";
        var account = User.FindFirst("account")?.Value;

        var allStock = _stock.BuildStock();
        var myStock = FilterByRole(allStock, role, account);
        var totalQty = myStock.Sum(s => s.Qty);
        var lowStock = myStock.Count(s => s.Status == "Low Stock");

        var stats = new List<StatCard>();
        if (role == "customer")
        {
            var customerChallans = _db.Challans.Count(c => c.Customer == account);
            stats.AddRange(new[]
            {
                new StatCard { Icon = "📦", Value = myStock.Count.ToString(), Label = "Active Part Codes", CssClass = "sc-blue" },
                new StatCard { Icon = "🚚", Value = customerChallans.ToString(), Label = "Deliveries", CssClass = "sc-green" },
                new StatCard { Icon = "📋", Value = "0", Label = "In Transit", CssClass = "sc-orange" },
                new StatCard { Icon = "↩️", Value = "0", Label = "Pending Returns", CssClass = "sc-red" },
            });
        }
        else if (role == "supplier")
        {
            stats.AddRange(new[]
            {
                new StatCard { Icon = "📦", Value = totalQty.ToString("N0"), Label = "Your Units in Warehouse", CssClass = "sc-blue" },
                new StatCard { Icon = "📋", Value = myStock.Count.ToString(), Label = "Active Lots", CssClass = "sc-green" },
                new StatCard { Icon = "⚠️", Value = lowStock.ToString(), Label = "Low Stock Alerts", CssClass = "sc-orange" },
            });
        }
        else
        {
            var totalGrn = _db.Inwards.Count();
            var totalChallans = _db.Challans.Count();
            stats.AddRange(new[]
            {
                new StatCard { Icon = "📦", Value = totalQty.ToString("N0"), Label = "Total Units in Stock", CssClass = "sc-blue", Delta = "Live count" },
                new StatCard { Icon = "📥", Value = totalGrn.ToString(), Label = "Total GRN Records", CssClass = "sc-green" },
                new StatCard { Icon = "🚚", Value = totalChallans.ToString(), Label = "Delivery Challans", CssClass = "sc-orange" },
                new StatCard { Icon = "⚠️", Value = lowStock.ToString(), Label = "Low Stock Alerts", CssClass = "sc-red" },
            });
        }

        // Chart data
        var aging = new Dictionary<string, int>
        {
            ["0-15d"] = myStock.Where(s => s.DaysOnHand <= 15).Sum(s => s.Qty),
            ["16-30d"] = myStock.Where(s => s.DaysOnHand > 15 && s.DaysOnHand <= 30).Sum(s => s.Qty),
            ["31-60d"] = myStock.Where(s => s.DaysOnHand > 30 && s.DaysOnHand <= 60).Sum(s => s.Qty),
            ["61-90d"] = myStock.Where(s => s.DaysOnHand > 60 && s.DaysOnHand <= 90).Sum(s => s.Qty),
            ["90d+"] = myStock.Where(s => s.DaysOnHand > 90).Sum(s => s.Qty)
        };

        var stockBySup = myStock.GroupBy(s => s.Supplier)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.Qty));

        var grnBySup = _db.Inwards
            .GroupBy(i => i.Supplier)
            .ToDictionary(g => g.Key, g => g.Count());

        var today = DateTime.UtcNow.Date;
        var inwardDaily = Enumerable.Range(0, 7).Select(i =>
        {
            var date = today.AddDays(-6 + i).ToString("yyyy-MM-dd");
            return _db.Inwards.Count(inv => inv.InwardDate == date);
        }).ToList();
        var outwardDaily = Enumerable.Range(0, 7).Select(i =>
        {
            var date = today.AddDays(-6 + i).ToString("yyyy-MM-dd");
            return _db.Challans.Count(c => c.Date == date);
        }).ToList();

        var charts = new ChartData
        {
            InwardDaily = inwardDaily,
            OutwardDaily = outwardDaily,
            StockBySupplier = stockBySup,
            GrnBySupplier = grnBySup,
            Aging = aging
        };

        var alerts = new List<AlertItem>();
        foreach (var s in myStock.Where(s => s.Status == "Low Stock").Take(3))
            alerts.Add(new AlertItem { Type = "warn", Message = $"Low Stock: {s.PartCode} ({s.Description}) — {s.Qty} units at {s.Location}" });
        foreach (var s in myStock.Where(s => s.DaysOnHand > 60).Take(2))
            alerts.Add(new AlertItem { Type = "warn", Message = $"Aging Stock: {s.PartCode} has been in warehouse for {s.DaysOnHand} days ({s.Location})" });

        return Ok(new DashboardData { Stats = stats, Charts = charts, Alerts = alerts });
    }

    private static List<StockItem> FilterByRole(List<StockItem> stock, string role, string? account)
    {
        if (role == "supplier" && account != null)
            return stock.Where(s => s.Supplier == account).ToList();
        if (role == "customer" && account != null)
            return stock.Where(s => s.Customer == account).ToList();
        return stock;
    }
}
