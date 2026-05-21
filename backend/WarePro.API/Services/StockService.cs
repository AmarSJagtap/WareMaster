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
        var locWarehouseMap = _db.StorageLocations
            .Where(l => l.IsActive)
            .ToDictionary(l => l.Code, l => l.Warehouse);
        var stock = new List<StockItem>();
        int seq = 1;

        // Pre-compute dispatched qty per InwardLine Id to avoid double-counting
        // ChallanLine.FromGRN stores GRN, match by partCode+GRN, distribute FIFO across lines
        var dispatchedByGrnPart = challans
            .SelectMany(dc => dc.Lines)
            .Where(cl => !string.IsNullOrEmpty(cl.FromGRN))
            .GroupBy(cl => (cl.FromGRN!, cl.PartCode))
            .ToDictionary(g => g.Key, g => g.Sum(cl => cl.DispQty));

        foreach (var iw in inwards.OrderBy(i => i.InwardDate))
        {
            // Get total dispatched for this GRN+part and distribute across lines FIFO
            var linesGrouped = iw.Lines.GroupBy(l => l.PartCode);

            foreach (var partGroup in linesGrouped)
            {
                var key = (iw.GrnNo, partGroup.Key);
                var totalDispatched = dispatchedByGrnPart.GetValueOrDefault(key, 0);
                var remainingDispatched = totalDispatched;

                foreach (var line in partGroup.OrderBy(l => l.Id))
                {
                    var lineDispatched = Math.Min(remainingDispatched, line.Qty);
                    remainingDispatched -= lineDispatched;

                    var avail = Math.Max(0, line.Qty - lineDispatched);
                    if (avail <= 0) continue;

                    var doh = (int)(DateTime.UtcNow - DateTime.Parse(iw.InwardDate)).TotalDays;

                stock.Add(new StockItem
                {
                    PartCode = line.PartCode,
                    Description = line.Description,
                    Supplier = iw.Supplier,
                    GrnNo = iw.GrnNo,
                    LotBatch = line.LotBatch,
                    Location = line.Location ?? "",
                    Warehouse = locWarehouseMap.GetValueOrDefault(line.Location ?? "", "—"),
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
