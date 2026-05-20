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
    public IActionResult GetAll([FromQuery] string? search)
    {
        if (!_access.HasScreenAccess(User, "audit"))
            return Forbid();

        var query = _db.AuditLogs.AsQueryable();

        if (!string.IsNullOrEmpty(search))
        {
            var s = search.ToLower();
            query = query.Where(l =>
                l.User.ToLower().Contains(s) ||
                l.Action.ToLower().Contains(s) ||
                l.Detail.ToLower().Contains(s));
        }

        return Ok(query.OrderByDescending(l => l.CreatedAt).Take(300).ToList());
    }

    [HttpGet("export")]
    public IActionResult Export()
    {
        if (!_access.HasScreenAccess(User, "audit"))
            return Forbid();

        var logs = _db.AuditLogs.OrderByDescending(l => l.CreatedAt).ToList();
        var csv = "Time,User,Action,Detail\n" +
                  string.Join("\n", logs.Select(l => $"{l.Time},{l.User},\"{l.Action}\",\"{l.Detail}\""));

        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", "audit-log.csv");
    }
}
