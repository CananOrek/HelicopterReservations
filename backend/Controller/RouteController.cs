using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RouteController : ControllerBase
{
    private readonly AppDbContext _context;

    public RouteController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM ROTALAR
    [HttpGet]
    public async Task<IActionResult> GetRoutes()
    {
        var routes = await _context.Routes
            .Include(r => r.FromLocation)
            .Include(r => r.ToLocation)
            .ToListAsync();

        return Ok(routes);
    }

    // ID'YE GÖRE ROTA
    [HttpGet("{id}")]
    public async Task<IActionResult> GetRoute(int id)
    {
        var route = await _context.Routes
            .Include(r => r.FromLocation)
            .Include(r => r.ToLocation)
            .FirstOrDefaultAsync(r => r.RouteID == id);

        if (route == null)
        {
            return NotFound(new
            {
                message = "Rota bulunamadı"
            });
        }

        return Ok(route);
    }

    // ROTA EKLE
    [HttpPost]
    public async Task<IActionResult> CreateRoute(Backend.Models.Route route)
    {
        _context.Routes.Add(route);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Rota oluşturuldu",
            route
        });
    }

    // ROTA GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateRoute(int id, Backend.Models.Route updatedRoute)
    {
        var route = await _context.Routes.FindAsync(id);

        if (route == null)
        {
            return NotFound(new
            {
                message = "Rota bulunamadı"
            });
        }

        route.FromLocationID = updatedRoute.FromLocationID;
        route.ToLocationID = updatedRoute.ToLocationID;
        route.DistanceKM = updatedRoute.DistanceKM;
        route.EstimatedMinutes = updatedRoute.EstimatedMinutes;
        route.BasePrice = updatedRoute.BasePrice;
        route.IsActive = updatedRoute.IsActive;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Rota güncellendi",
            route
        });
    }

    // ROTA SİL
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRoute(int id)
    {
        var route = await _context.Routes.FindAsync(id);

        if (route == null)
        {
            return NotFound(new
            {
                message = "Rota bulunamadı"
            });
        }

        _context.Routes.Remove(route);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Rota silindi"
        });
    }
}