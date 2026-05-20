namespace WarePro.API.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty; // operator, supplier, customer, admin
    public string? Account { get; set; } // linked supplier/customer name
    public string? ScreenAccess { get; set; }
}
