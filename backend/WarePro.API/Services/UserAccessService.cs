using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models;
using WarePro.API.Models.DTOs;

namespace WarePro.API.Services;

public class UserAccessService
{
    private static readonly ScreenDefinitionDto[] ScreenCatalog =
    {
        new() { Key = "dashboard", Label = "Dashboard", Description = "Overview and KPI dashboard" },
        new() { Key = "inward", Label = "Inward", Description = "Inward entry and inward register" },
        new() { Key = "outward", Label = "Outward", Description = "Dispatch and challan screens" },
        new() { Key = "stock", Label = "Stock Ledger", Description = "Stock ledger and inventory search" },
        new() { Key = "locations", Label = "Locations", Description = "Warehouse bin and location map" },
        new() { Key = "billing", Label = "Billing", Description = "Invoices and warehouse billing" },
        new() { Key = "reports", Label = "Reports", Description = "Stock, movement, aging, and billing reports" },
        new() { Key = "masters", Label = "Masters", Description = "Part, supplier, and customer masters" },
        new() { Key = "audit", Label = "Audit", Description = "Audit log and CSV export" },
        new() { Key = "users", Label = "User Management", Description = "Create users and grant screen access", AdminOnly = true }
    };

    private readonly AppDbContext _db;

    public UserAccessService(AppDbContext db)
    {
        _db = db;
    }

    public static IReadOnlyList<string> GetDefaultPermissions(string role)
    {
        return role switch
        {
            "admin" => ScreenCatalog.Select(s => s.Key).ToList(),
            "operator" => new[] { "dashboard", "inward", "outward", "stock", "locations", "billing", "reports" },
            "supplier" => new[] { "dashboard", "stock", "reports" },
            "customer" => new[] { "dashboard", "stock", "reports" },
            _ => new[] { "dashboard" }
        };
    }

    public List<string> GetEffectivePermissions(User user)
    {
        var stored = ParsePermissions(user.ScreenAccess);
        var basePermissions = stored.Count > 0 ? stored : GetDefaultPermissions(user.Role);
        return NormalizePermissions(basePermissions, user.Role);
    }

    public string SerializePermissions(IEnumerable<string> permissions, string role)
    {
        return string.Join(',', NormalizePermissions(permissions, role));
    }

    public bool HasScreenAccess(ClaimsPrincipal principal, string screen)
    {
        var user = GetCurrentUser(principal);
        return user != null && GetEffectivePermissions(user).Contains(screen, StringComparer.OrdinalIgnoreCase);
    }

    public bool IsAdmin(ClaimsPrincipal principal)
    {
        var user = GetCurrentUser(principal);
        return user?.Role == "admin";
    }

    public User? GetCurrentUser(ClaimsPrincipal principal)
    {
        var userId = principal.FindFirst("userId")?.Value;
        if (int.TryParse(userId, out var id))
            return _db.Users.AsNoTracking().FirstOrDefault(u => u.Id == id);

        var username = principal.FindFirst(ClaimTypes.Name)?.Value;
        return string.IsNullOrWhiteSpace(username)
            ? null
            : _db.Users.AsNoTracking().FirstOrDefault(u => u.Username == username);
    }

    public IReadOnlyList<ScreenDefinitionDto> GetScreenDefinitions(bool includeAdminOnly = false)
    {
        return ScreenCatalog
            .Where(s => includeAdminOnly || !s.AdminOnly)
            .Select(s => new ScreenDefinitionDto
            {
                Key = s.Key,
                Label = s.Label,
                Description = s.Description,
                AdminOnly = s.AdminOnly
            })
            .ToList();
    }

    private static List<string> ParsePermissions(string? screenAccess)
    {
        if (string.IsNullOrWhiteSpace(screenAccess))
            return new List<string>();

        return screenAccess
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static List<string> NormalizePermissions(IEnumerable<string> permissions, string role)
    {
        var allowedKeys = ScreenCatalog
            .Where(s => role == "admin" || !s.AdminOnly)
            .Select(s => s.Key)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        return permissions
            .Where(p => allowedKeys.Contains(p))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(p => Array.FindIndex(ScreenCatalog, s => s.Key.Equals(p, StringComparison.OrdinalIgnoreCase)))
            .ToList();
    }
}