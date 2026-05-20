using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models;
using WarePro.API.Models.DTOs;

namespace WarePro.API.Services;

public class StockService
{
    private readonly AppDbContext _db;

    public StockService(AppDbContext db)
    {
        _db = db;
    }

    public List<StockItem> BuildStock(string? supplierFilter = null, string? customerFilter = null)
    {
        var inwards = _db.Inwards.Include(i => i.Lines).ToList();
        var challans = _db.Challans.Include(c => c.Lines).ToList();
        var stock = new List<StockItem>();
        int seq = 1;

        foreach (var iw in inwards.OrderBy(i => i.InwardDate))
        {
            foreach (var line in iw.Lines)
            {
                var dispatched = challans
                    .SelectMany(dc => dc.Lines)
                    .Where(cl => cl.PartCode == line.PartCode && cl.FromGRN == iw.GrnNo)
                    .Sum(cl => cl.DispQty);

                var avail = Math.Max(0, line.Qty - dispatched);
                if (avail <= 0) continue;

                var doh = (int)(DateTime.UtcNow - DateTime.Parse(iw.InwardDate)).TotalDays;

                stock.Add(new StockItem
                {
                    PartCode = line.PartCode,
                    Description = line.Description,
                    Supplier = iw.Supplier,
                    GrnNo = iw.GrnNo,
                    LotBatch = line.LotBatch,
                    Location = line.Location,
                    Qty = avail,
                    PackType = line.PackType,
                    NumPacks = line.NumPacks,
                    PerPackQty = line.PerPackQty,
                    InwardDate = iw.InwardDate,
                    DaysOnHand = doh,
                    FifoSeq = seq++,
                    Status = avail < 30 ? "Low Stock" : avail < 100 ? "Normal" : "Healthy",
                    Customer = iw.Customer ?? line.LinkedCustomer,
                    Category = line.Category
                });
            }
        }

        if (!string.IsNullOrEmpty(supplierFilter))
            stock = stock.Where(s => s.Supplier == supplierFilter).ToList();
        if (!string.IsNullOrEmpty(customerFilter))
            stock = stock.Where(s => s.Customer == customerFilter).ToList();

        return stock;
    }

    public StockItem? GetFifoStock(string partCode)
    {
        return BuildStock()
            .Where(s => s.PartCode.Equals(partCode, StringComparison.OrdinalIgnoreCase))
            .OrderBy(s => DateTime.Parse(s.InwardDate))
            .FirstOrDefault();
    }
}
