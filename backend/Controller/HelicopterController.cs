using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HelicopterController : ControllerBase
{
    private readonly AppDbContext _context;

    public HelicopterController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM HELİKOPTERLER
    [HttpGet]
    public async Task<IActionResult> GetHelicopters()
    {
        var helicopters = await _context.Helicopters.ToListAsync();

        return Ok(helicopters);
    }

    // ID'YE GÖRE HELİKOPTER
    [HttpGet("{id}")]
    public async Task<IActionResult> GetHelicopter(int id)
    {
        var helicopter = await _context.Helicopters
            .FirstOrDefaultAsync(h => h.HelicopterID == id);

        if (helicopter == null)
        {
            return NotFound(new
            {
                message = "Helikopter bulunamadı"
            });
        }

        return Ok(helicopter);
    }

    // HELİKOPTER EKLE
    [HttpPost]
    public async Task<IActionResult> CreateHelicopter(Helicopter helicopter)
    {
        _context.Helicopters.Add(helicopter);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Helikopter oluşturuldu",
            helicopter
        });
    }

    // HELİKOPTER GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateHelicopter(int id, Helicopter updatedHelicopter)
    {
        var helicopter = await _context.Helicopters.FindAsync(id);

        if (helicopter == null)
        {
            return NotFound(new
            {
                message = "Helikopter bulunamadı"
            });
        }

        helicopter.Model = updatedHelicopter.Model;
        helicopter.Capacity = updatedHelicopter.Capacity;
        helicopter.RegistrationNo = updatedHelicopter.RegistrationNo;
        helicopter.IsActive = updatedHelicopter.IsActive;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Helikopter güncellendi",
            helicopter
        });
    }

    // HELİKOPTER SİL
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteHelicopter(int id)
    {
        var helicopter = await _context.Helicopters.FindAsync(id);

        if (helicopter == null)
        {
            return NotFound(new
            {
                message = "Helikopter bulunamadı"
            });
        }

        _context.Helicopters.Remove(helicopter);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Helikopter silindi"
        });
    }
}