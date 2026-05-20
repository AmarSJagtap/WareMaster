namespace WarePro.API.Models;

public class Challan
{
    public int Id { get; set; }
    public string DcNo { get; set; } = string.Empty;
    public string? PoNo { get; set; }
    public string Date { get; set; } = string.Empty;
    public string Customer { get; set; } = string.Empty;
    public string? Carrier { get; set; }
    public string? Vehicle { get; set; }
    public string? Address { get; set; }
    public string Status { get; set; } = "Dispatched";
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<ChallanLine> Lines { get; set; } = new();
}

public class ChallanLine
{
    public int Id { get; set; }
    public int ChallanId { get; set; }
    public string PartCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int DispQty { get; set; }
    public string? FromGRN { get; set; }
    public string? LotBatch { get; set; }
    public string? Location { get; set; }
    public int NumPacks { get; set; } = 1;
    public string PackType { get; set; } = "Carton Box";
}
