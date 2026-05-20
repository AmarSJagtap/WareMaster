namespace WarePro.API.Models;

public class Inward
{
    public int Id { get; set; }
    public string GrnNo { get; set; } = string.Empty;
    public string InvoiceNo { get; set; } = string.Empty;
    public string InvoiceDate { get; set; } = string.Empty;
    public string InwardDate { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public string? Vehicle { get; set; }
    public double? GrossWeight { get; set; }
    public string Condition { get; set; } = "Good";
    public string? Remarks { get; set; }
    public string Status { get; set; } = "Received";
    public string? Customer { get; set; }
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<InwardLine> Lines { get; set; } = new();
}

public class InwardLine
{
    public int Id { get; set; }
    public int InwardId { get; set; }
    public string PartCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public int Qty { get; set; }
    public string PackType { get; set; } = "Carton Box";
    public int NumPacks { get; set; }
    public int PerPackQty { get; set; }
    public string? LotBatch { get; set; }
    public string? Expiry { get; set; }
    public string Location { get; set; } = "A-01-01";
    public double Weight { get; set; }
    public string? LinkedCustomer { get; set; }
}
