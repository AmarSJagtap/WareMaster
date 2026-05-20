using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WarePro.API.Models.DTOs;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly StockService _stock;
    private readonly UserAccessService _access;

    public DashboardController(StockService stock, UserAccessService access)
    {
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
            stats.AddRange(new[]
            {
                new StatCard { Icon = "📦", Value = myStock.Count.ToString(), Label = "Active Part Codes", CssClass = "sc-blue" },
                new StatCard { Icon = "🚚", Value = "0", Label = "Deliveries This Month", CssClass = "sc-green" },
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
            stats.AddRange(new[]
            {
                new StatCard { Icon = "📦", Value = totalQty.ToString("N0"), Label = "Total Units in Stock", CssClass = "sc-blue", Delta = "Live count" },
                new StatCard { Icon = "📥", Value = "18", Label = "Total GRN Records", CssClass = "sc-green" },
                new StatCard { Icon = "🚚", Value = "10", Label = "Delivery Challans", CssClass = "sc-orange" },
                new StatCard { Icon = "⚠️", Value = lowStock.ToString(), Label = "Low Stock Alerts", CssClass = "sc-red" },
            });
        }

        // Chart data
        var rng = new Random();
        var aging = new Dictionary<string, int>
        {
            ["0-15d"] = myStock.Where(s => s.DaysOnHand <= 15).Sum(s => s.Qty),
            ["16-30d"] = myStock.Where(s => s.DaysOnHand > 15 && s.DaysOnHand <= 30).Sum(s => s.Qty),
            ["31-60d"] = myStock.Where(s => s.DaysOnHand > 30 && s.DaysOnHand <= 60).Sum(s => s.Qty),
            ["61-90d"] = myStock.Where(s => s.DaysOnHand > 60 && s.DaysOnHand <= 90).Sum(s => s.Qty),
            ["90d+"] = myStock.Where(s => s.DaysOnHand > 90).Sum(s => s.Qty)
        };

        var suppliers = new[] { "ShanghaiTech Co.", "Korea Parts Ltd", "MexiParts SA", "EuroComp GmbH", "IndiaLogix Pvt" };
        var stockBySup = suppliers.ToDictionary(s => s, s => myStock.Where(x => x.Supplier == s).Sum(x => x.Qty));

        var charts = new ChartData
        {
            InwardDaily = Enumerable.Range(0, 7).Select(_ => rng.Next(50, 300)).ToList(),
            OutwardDaily = Enumerable.Range(0, 7).Select(_ => rng.Next(30, 250)).ToList(),
            StockBySupplier = stockBySup,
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
