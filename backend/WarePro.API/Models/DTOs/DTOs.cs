namespace WarePro.API.Models.DTOs;

public class LoginRequest
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Portal { get; set; } = string.Empty;
}

public class LoginResponse
{
    public string Token { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Account { get; set; }
    public List<string> Permissions { get; set; } = new();
}

public class ManagedUserDto
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Account { get; set; }
    public List<string> Permissions { get; set; } = new();
}

public class SaveUserRequest
{
    public string Username { get; set; } = string.Empty;
    public string? Password { get; set; }
    public string Role { get; set; } = string.Empty;
    public string? Account { get; set; }
    public List<string> Permissions { get; set; } = new();
}

public class ScreenDefinitionDto
{
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public bool AdminOnly { get; set; }
}

public class InwardDto
{
    public string GrnNo { get; set; } = string.Empty;
    public string InvoiceNo { get; set; } = string.Empty;
    public string InvoiceDate { get; set; } = string.Empty;
    public string InwardDate { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public string? Vehicle { get; set; }
    public double? GrossWeight { get; set; }
    public string Condition { get; set; } = "Good";
    public string? Remarks { get; set; }
    public List<InwardLineDto> Lines { get; set; } = new();
}

public class InwardLineDto
{
    public string PartCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public string PackType { get; set; } = "Carton Box";
    public int NumPacks { get; set; }
    public int PerPackQty { get; set; }
    public int Qty { get; set; }
    public string? LotBatch { get; set; }
    public string? Expiry { get; set; }
    public string Location { get; set; } = "A-01-01";
    public double Weight { get; set; }
    public string? LinkedCustomer { get; set; }
}

public class ChallanDto
{
    public string DcNo { get; set; } = string.Empty;
    public string? PoNo { get; set; }
    public string Date { get; set; } = string.Empty;
    public string Customer { get; set; } = string.Empty;
    public string? Carrier { get; set; }
    public string? Vehicle { get; set; }
    public string? Address { get; set; }
    public List<ChallanLineDto> Lines { get; set; } = new();
}

public class ChallanLineDto
{
    public string PartCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int DispQty { get; set; }
    public string? FromGRN { get; set; }
    public string? LotBatch { get; set; }
    public string? Location { get; set; }
    public int NumPacks { get; set; } = 1;
    public string PackType { get; set; } = "Carton Box";
}

public class BillingInvoiceDto
{
    public string InvoiceNo { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string Period { get; set; } = string.Empty;
    public string ToType { get; set; } = "Supplier";
    public string ToName { get; set; } = string.Empty;
    public List<BillingLineDto> Lines { get; set; } = new();
}

public class BillingLineDto
{
    public string Service { get; set; } = string.Empty;
    public int Qty { get; set; }
    public double Rate { get; set; }
}

public class StockItem
{
    public string PartCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public string GrnNo { get; set; } = string.Empty;
    public string? LotBatch { get; set; }
    public string Location { get; set; } = string.Empty;
    public string Warehouse { get; set; } = string.Empty;
    public int Qty { get; set; }
    public string PackType { get; set; } = string.Empty;
    public int NumPacks { get; set; }
    public int PerPackQty { get; set; }
    public string InwardDate { get; set; } = string.Empty;
    public int DaysOnHand { get; set; }
    public int FifoSeq { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Customer { get; set; }
    public string? Category { get; set; }
}

public class DashboardData
{
    public List<StatCard> Stats { get; set; } = new();
    public ChartData Charts { get; set; } = new();
    public List<AlertItem> Alerts { get; set; } = new();
}

public class StatCard
{
    public string Icon { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string CssClass { get; set; } = string.Empty;
    public string? Delta { get; set; }
}

public class ChartData
{
    public List<int> InwardDaily { get; set; } = new();
    public List<int> OutwardDaily { get; set; } = new();
    public Dictionary<string, int> StockBySupplier { get; set; } = new();
    public Dictionary<string, int> GrnBySupplier { get; set; } = new();
    public Dictionary<string, int> Aging { get; set; } = new();
}

public class AlertItem
{
    public string Type { get; set; } = "info";
    public string Message { get; set; } = string.Empty;
}
