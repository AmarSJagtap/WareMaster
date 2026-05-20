namespace WarePro.API.Models;

public class BillingInvoice
{
    public int Id { get; set; }
    public string InvoiceNo { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string Period { get; set; } = string.Empty;
    public string ToType { get; set; } = "Supplier"; // Supplier or Customer
    public string ToName { get; set; } = string.Empty;
    public double Subtotal { get; set; }
    public double Tax { get; set; }
    public double Total { get; set; }
    public string Status { get; set; } = "Unpaid"; // Paid, Unpaid, Overdue
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<BillingLine> Lines { get; set; } = new();
}

public class BillingLine
{
    public int Id { get; set; }
    public int BillingInvoiceId { get; set; }
    public string Service { get; set; } = string.Empty;
    public int Qty { get; set; }
    public double Rate { get; set; }
    public double Amount { get; set; }
}
