using Microsoft.AspNetCore.Mvc;

using Backend.Data;
using Backend.Models;
using Backend.DTOs;

using Microsoft.IdentityModel.Tokens;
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

    // TEST
    [HttpGet]
    public IActionResult Test()
    {
        return Ok("Auth API çalışıyor");
    }

    // REGISTER
    [HttpPost("register")]
    public IActionResult Register([FromBody] RegisterRequest request)
    {
        // VALIDATION
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        // EMAIL KONTROL
        var existingUser = _context.Users
            .FirstOrDefault(x => x.Email == request.Email);

        if (existingUser != null)
        {
            return BadRequest(new
            {
                message = "Bu email zaten kayıtlı"
            });
        }

        // YENİ USER
        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email,
            Phone = request.Phone,

            PasswordHash =
                BCrypt.Net.BCrypt.HashPassword(request.Password),

            RoleID = 2,

            IsActive = true,

            CreatedDate = DateTime.Now
        };

        _context.Users.Add(user);

        _context.SaveChanges();

        return Ok(new
        {
            message = "Kullanıcı oluşturuldu"
        });
    }

    // LOGIN
    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        // VALIDATION
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        // USER BUL
        var user = _context.Users
            .FirstOrDefault(x => x.Email == request.Email);

        if (user == null)
        {
            return Unauthorized(new
            {
                message = "Email veya şifre hatalı"
            });
        }

        // ŞİFRE KONTROL
        bool isPasswordValid =
            BCrypt.Net.BCrypt.Verify(
                request.Password,
                user.PasswordHash);

        if (!isPasswordValid)
        {
            return Unauthorized(new
            {
                message = "Email veya şifre hatalı"
            });
        }

        // CLAIMS
        var claims = new[]
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                user.UserID.ToString()),

            new Claim(
                ClaimTypes.Name,
                user.FullName),

            new Claim(
                ClaimTypes.Email,
                user.Email),

            new Claim(
                ClaimTypes.Role,
                user.RoleID.ToString())
        };

        // KEY
        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(
                _configuration["Jwt:Key"]!));

        // SIGN
        var creds = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        // TOKEN
        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddHours(2),
            signingCredentials: creds
        );

        return Ok(new
        {
            message = "Giriş başarılı",

            token = new JwtSecurityTokenHandler()
                .WriteToken(token),

            user = new
            {
                user.UserID,
                user.FullName,
                user.Email,
                user.RoleID
            }
        });
    }
}