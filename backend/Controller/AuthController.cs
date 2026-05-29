using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

using Backend.Data;
using Backend.Models;
using Backend.DTOs;

using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(
        AppDbContext context,
        IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpGet]
    [AllowAnonymous]
    public IActionResult Test()
    {
        return Ok("Auth API çalışıyor");
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var email = request.Email.Trim().ToLower();
        var phone = request.Phone.Trim();

        var existingEmail = await _context.Users
            .AnyAsync(x => x.Email.ToLower() == email);

        if (existingEmail)
        {
            return BadRequest(new
            {
                message = "Bu e-posta zaten kayıtlı."
            });
        }

        var existingPhone = await _context.Users
            .AnyAsync(x => x.Phone == phone);

        if (existingPhone)
        {
            return BadRequest(new
            {
                message = "Bu telefon numarası zaten kayıtlı."
            });
        }

        var customerRole = await _context.Roles
            .FirstOrDefaultAsync(r => r.RoleID == 2 || r.RoleName == "Customer");

        if (customerRole == null)
        {
            return BadRequest(new
            {
                message = "Customer rolü bulunamadı. Roles tablosunda RoleID = 2, RoleName = Customer olmalı."
            });
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = phone,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            RoleID = customerRole.RoleID,
            IsActive = true,
            CreatedDate = DateTime.UtcNow
        };

        try
        {
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Kullanıcı oluşturuldu."
            });
        }
        catch (DbUpdateException ex)
        {
            return StatusCode(500, new
            {
                message = "Kullanıcı veritabanına kaydedilirken hata oluştu.",
                detail = ex.InnerException?.Message ?? ex.Message
            });
        }
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var email = request.Email.Trim().ToLower();

        var user = await _context.Users
            .FirstOrDefaultAsync(x => x.Email.ToLower() == email);

        if (user == null)
        {
            return Unauthorized(new
            {
                message = "E-posta veya şifre hatalı."
            });
        }

        if (!user.IsActive)
        {
            return Unauthorized(new
            {
                message = "Bu kullanıcı hesabı aktif değil."
            });
        }

        var isPasswordValid = BCrypt.Net.BCrypt.Verify(
            request.Password,
            user.PasswordHash
        );

        if (!isPasswordValid)
        {
            return Unauthorized(new
            {
                message = "E-posta veya şifre hatalı."
            });
        }

        var jwtKey = _configuration["Jwt:Key"];

        if (string.IsNullOrWhiteSpace(jwtKey))
        {
            return StatusCode(500, new
            {
                message = "JWT Key bulunamadı. appsettings.json veya user-secrets kontrol edilmeli."
            });
        }

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.UserID.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.RoleID.ToString())
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(2),
            signingCredentials: credentials
        );

        return Ok(new
        {
            message = "Giriş başarılı.",
            token = new JwtSecurityTokenHandler().WriteToken(token),
            user = new
            {
                userID = user.UserID,
                fullName = user.FullName,
                email = user.Email,
                roleID = user.RoleID
            }
        });
    }
}