using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LocationController : ControllerBase
{
    private readonly AppDbContext _context;

    public LocationController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM LOKASYONLAR
    [HttpGet]
    public async Task<IActionResult> GetLocations()
    {
        var locations = await _context.Locations.ToListAsync();

        return Ok(locations);
    }

    // ID'YE GÖRE LOKASYON
    [HttpGet("{id}")]
    public async Task<IActionResult> GetLocation(int id)
    {
        var location = await _context.Locations
            .FirstOrDefaultAsync(l => l.LocationID == id);

        if (location == null)
        {
            return NotFound(new
            {
                message = "Lokasyon bulunamadı"
            });
        }

        return Ok(location);
    }

    // LOKASYON EKLE
    [HttpPost]
    public async Task<IActionResult> CreateLocation(Location location)
    {
        _context.Locations.Add(location);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Lokasyon oluşturuldu",
            location
        });
    }

    // LOKASYON GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateLocation(int id, Location updatedLocation)
    {
        var location = await _context.Locations.FindAsync(id);

        if (location == null)
        {
            return NotFound(new
            {
                message = "Lokasyon bulunamadı"
            });
        }

        location.LocationName = updatedLocation.LocationName;
        location.City = updatedLocation.City;
        location.Country = updatedLocation.Country;
        location.IsActive = updatedLocation.IsActive;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Lokasyon güncellendi",
            location
        });
    }

    // LOKASYON SİL
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteLocation(int id)
    {
        var location = await _context.Locations.FindAsync(id);

        if (location == null)
        {
            return NotFound(new
            {
                message = "Lokasyon bulunamadı"
            });
        }

        _context.Locations.Remove(location);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Lokasyon silindi"
        });
    }
}