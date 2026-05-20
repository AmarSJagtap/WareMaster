using WarePro.API.Data;
using WarePro.API.Models;

namespace WarePro.API.Services;

public class AuditService
{
    private readonly AppDbContext _db;

    public AuditService(AppDbContext db)
    {
        _db = db;
    }

    public void Log(string user, string action, string detail)
    {
        _db.AuditLogs.Add(new AuditLog
        {
            Time = DateTime.UtcNow.ToString("HH:mm:ss"),
            User = user,
            Action = action,
            Detail = detail,
            CreatedAt = DateTime.UtcNow
        });
        _db.SaveChanges();
    }
}
