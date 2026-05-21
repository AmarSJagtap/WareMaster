using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WarePro.API.Data;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AuditController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly UserAccessService _access;

    public AuditController(AppDbContext db, UserAccessService access)
    {
        _db = db;
        _access = access;
    }

    [HttpGet]
    public IActionResult GetAll([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 300)
    {
        if (!_access.HasScreenAccess(User, "audit"))
            return Forbid();

        if (pageSize > 1000) pageSize = 1000;
        if (page < 1) page = 1;

        var query = _db.AuditLogs.AsQueryable();

        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            query = query.Where(l =>
                l.User.ToLower().Contains(s) ||
                l.Action.ToLower().Contains(s) ||
                l.Detail.ToLower().Contains(s));
        }

        var total = query.Count();
        var logs = query.OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        Response.Headers["X-Total-Count"] = total.ToString();
        return Ok(logs);
    }

    [HttpGet("export")]
    public IActionResult Export()
    {
        if (!_access.HasScreenAccess(User, "audit"))
            return Forbid();

        var logs = _db.AuditLogs.OrderByDescending(l => l.CreatedAt).ToList();
        var csv = "Time,User,Action,Detail\n" +
                  string.Join("\n", logs.Select(l =>
                      $"\"{CsvEscape(l.Time)}\",\"{CsvEscape(l.User)}\",\"{CsvEscape(l.Action)}\",\"{CsvEscape(l.Detail)}\""
                  ));

        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", "audit-log.csv");
    }

    private static string CsvEscape(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        return value.Replace("\"", "\"\"").Replace("\n", " ").Replace("\r", "");
    }
}
