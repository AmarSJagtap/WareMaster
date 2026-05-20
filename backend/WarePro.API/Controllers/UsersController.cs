using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WarePro.API.Data;
using WarePro.API.Models;
using WarePro.API.Models.DTOs;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private static readonly HashSet<string> ValidRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        "admin", "operator", "supplier", "customer"
    };

    private readonly AppDbContext _db;
    private readonly UserAccessService _access;
    private readonly AuditService _audit;

    public UsersController(AppDbContext db, UserAccessService access, AuditService audit)
    {
        _db = db;
        _access = access;
        _audit = audit;
    }

    [HttpGet("screens")]
    public IActionResult GetScreens()
    {
        if (!_access.IsAdmin(User))
            return Forbid();

        return Ok(_access.GetScreenDefinitions(includeAdminOnly: true));
    }

    [HttpGet]
    public IActionResult GetUsers()
    {
        if (!_access.IsAdmin(User))
            return Forbid();

        var users = _db.Users
            .AsNoTracking()
            .OrderBy(u => u.Username)
            .ToList()
            .Select(ToDto);

        return Ok(users);
    }

    [HttpPost]
    public IActionResult Create([FromBody] SaveUserRequest req)
    {
        if (!_access.IsAdmin(User))
            return Forbid();

        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password) || string.IsNullOrWhiteSpace(req.Role))
            return BadRequest(new { message = "Username, password, and role are required" });

        if (!ValidRoles.Contains(req.Role))
            return BadRequest(new { message = "Invalid role selected" });

        if (_db.Users.Any(u => u.Username == req.Username))
            return BadRequest(new { message = "Username already exists" });

        var user = new User
        {
            Username = req.Username.Trim(),
            PasswordHash = req.Password.Trim(),
            Role = req.Role.Trim().ToLowerInvariant(),
            Account = NormalizeAccount(req.Account),
            ScreenAccess = _access.SerializePermissions(req.Permissions, req.Role.Trim().ToLowerInvariant())
        };

        _db.Users.Add(user);
        _db.SaveChanges();

        _audit.Log(GetActor(), "User Created", $"{user.Username} · {user.Role}");

        return Ok(ToDto(user));
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, [FromBody] SaveUserRequest req)
    {
        if (!_access.IsAdmin(User))
            return Forbid();

        var user = _db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null)
            return NotFound(new { message = "User not found" });

        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Role))
            return BadRequest(new { message = "Username and role are required" });

        if (!ValidRoles.Contains(req.Role))
            return BadRequest(new { message = "Invalid role selected" });

        var username = req.Username.Trim();
        if (_db.Users.Any(u => u.Id != id && u.Username == username))
            return BadRequest(new { message = "Username already exists" });

        user.Username = username;
        user.Role = req.Role.Trim().ToLowerInvariant();
        user.Account = NormalizeAccount(req.Account);
        user.ScreenAccess = _access.SerializePermissions(req.Permissions, user.Role);

        if (!string.IsNullOrWhiteSpace(req.Password))
            user.PasswordHash = req.Password.Trim();

        _db.SaveChanges();

        _audit.Log(GetActor(), "User Updated", $"{user.Username} · {user.Role}");

        return Ok(ToDto(user));
    }

    private ManagedUserDto ToDto(User user)
    {
        return new ManagedUserDto
        {
            Id = user.Id,
            Username = user.Username,
            Role = user.Role,
            Account = user.Account,
            Permissions = _access.GetEffectivePermissions(user)
        };
    }

    private string GetActor()
    {
        return User.FindFirst(ClaimTypes.Name)?.Value ?? "admin";
    }

    private static string? NormalizeAccount(string? account)
    {
        return string.IsNullOrWhiteSpace(account) ? null : account.Trim();
    }
}