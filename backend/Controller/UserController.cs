using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using Backend.DTOs;
using System.Security.Claims;

using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly AppDbContext _context;

    public UserController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM KULLANICILAR
    [HttpGet]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _context.Users
            .ToListAsync();

        return Ok(users);
    }

    // ID'YE GÖRE KULLANICI
    [HttpGet("{id}")]
    public async Task<IActionResult> GetUser(int id)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(x =>
                x.UserID == id);

        if (user == null)
        {
            return NotFound(new
            {
                message = "Kullanıcı bulunamadı"
            });
        }

        return Ok(user);
    }

    // KULLANICI GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateUser(
        int id,
        [FromBody] User updatedUser)
    {
        var user = await _context.Users
            .FindAsync(id);

        if (user == null)
        {
            return NotFound(new
            {
                message = "Kullanıcı bulunamadı"
            });
        }

        user.FullName = updatedUser.FullName;
        user.Email = updatedUser.Email;
        user.Phone = updatedUser.Phone;
        user.IsActive = updatedUser.IsActive;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Kullanıcı güncellendi",
            user
        });
    }

    // KULLANICI SİL
    [HttpDelete("{id}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var user = await _context.Users
            .FindAsync(id);

        if (user == null)
        {
            return NotFound(new
            {
                message = "Kullanıcı bulunamadı"
            });
        }

        _context.Users.Remove(user);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Kullanıcı silindi"
        });
    }
    [HttpPut("{id}/change-password")]
public async Task<IActionResult> ChangePassword(
    int id,
    [FromBody] ChangePasswordRequest request)
{
    var currentUserId = int.Parse(
        User.FindFirstValue(ClaimTypes.NameIdentifier)!
    );

    var isAdmin = User.IsInRole("1");

    if (!isAdmin && currentUserId != id)
    {
        return Forbid();
    }

    var user = await _context.Users.FindAsync(id);

    if (user == null)
    {
        return NotFound(new { message = "Kullanıcı bulunamadı." });
    }

    var oldPasswordValid = BCrypt.Net.BCrypt.Verify(
        request.OldPassword,
        user.PasswordHash
    );

    if (!oldPasswordValid)
    {
        return BadRequest(new { message = "Eski şifre yanlış." });
    }

    user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);

    await _context.SaveChangesAsync();

    return Ok(new { message = "Şifre değiştirildi." });
}
}