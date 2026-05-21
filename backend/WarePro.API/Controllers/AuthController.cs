using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WarePro.API.Data;
using WarePro.API.Models.DTOs;
using WarePro.API.Models;
using WarePro.API.Services;

namespace WarePro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtService _jwt;
    private readonly AuditService _audit;
    private readonly UserAccessService _access;

    public AuthController(AppDbContext db, JwtService jwt, AuditService audit, UserAccessService access)
    {
        _db = db;
        _jwt = jwt;
        _audit = audit;
        _access = access;
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest req)
    {
        var user = _db.Users.FirstOrDefault(u =>
            u.Username == req.Username &&
            u.Role == req.Portal);

        if (user == null)
            return Unauthorized(new { message = "Invalid credentials" });

        // Support both legacy plain-text and BCrypt hashed passwords
        bool validPassword;
        if (user.PasswordHash.StartsWith("$2"))
            validPassword = BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash);
        else
            validPassword = user.PasswordHash == req.Password;

        if (!validPassword)
            return Unauthorized(new { message = "Invalid credentials" });

        // Auto-upgrade plain-text passwords to BCrypt on successful login
        if (!user.PasswordHash.StartsWith("$2"))
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password);
            _db.SaveChanges();
        }

        var token = _jwt.GenerateToken(user);
        _audit.Log(user.Username, "Login", $"Portal: {user.Role}");

        return Ok(BuildLoginResponse(user, token));
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        var user = _access.GetCurrentUser(User);
        if (user == null)
            return Unauthorized(new { message = "Session not found" });

        return Ok(BuildLoginResponse(user));
    }

    private LoginResponse BuildLoginResponse(User user, string? token = null)
    {
        return new LoginResponse
        {
            Token = token ?? string.Empty,
            Username = user.Username,
            Role = user.Role,
            Account = user.Account,
            Permissions = _access.GetEffectivePermissions(user)
        };
    }
}
