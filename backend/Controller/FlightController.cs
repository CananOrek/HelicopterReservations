using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FlightController : ControllerBase
{
    private readonly AppDbContext _context;

    public FlightController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM UÇUŞLARI GETİR
    [HttpGet]
    public async Task<IActionResult> GetFlights()
    {
        var flights = await _context.Flights
            .Include(f => f.Route!)
                .ThenInclude(r => r.FromLocation)
            .Include(f => f.Route!)
                .ThenInclude(r => r.ToLocation)
            .Include(f => f.Helicopter)
            .ToListAsync();

        return Ok(flights);
    }

    // ID'YE GÖRE UÇUŞ GETİR
    [HttpGet("{id}")]
    public async Task<IActionResult> GetFlight(int id)
    {
        var flight = await _context.Flights
            .Include(f => f.Route!)
                .ThenInclude(r => r.FromLocation)
            .Include(f => f.Route!)
                .ThenInclude(r => r.ToLocation)
            .Include(f => f.Helicopter)
            .FirstOrDefaultAsync(f => f.FlightID == id);

        if (flight == null)
        {
            return NotFound(new
            {
                message = "Uçuş bulunamadı"
            });
        }

        return Ok(flight);
    }

    // UÇUŞ EKLE
    [HttpPost]
    public async Task<IActionResult> CreateFlight(Flight flight)
    {
        flight.CreatedDate = DateTime.Now;

        _context.Flights.Add(flight);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Uçuş başarıyla oluşturuldu",
            flight
        });
    }

    // UÇUŞ GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateFlight(int id, Flight updatedFlight)
    {
        var flight = await _context.Flights.FindAsync(id);

        if (flight == null)
        {
            return NotFound(new
            {
                message = "Uçuş bulunamadı"
            });
        }

        flight.RouteID = updatedFlight.RouteID;
        flight.HelicopterID = updatedFlight.HelicopterID;
        flight.FlightDate = updatedFlight.FlightDate;
        flight.DepartureTime = updatedFlight.DepartureTime;
        flight.ArrivalTime = updatedFlight.ArrivalTime;
        flight.Price = updatedFlight.Price;
        flight.FlightStatus = updatedFlight.FlightStatus;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Uçuş güncellendi",
            flight
        });
    }

    // UÇUŞ SİL
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteFlight(int id)
    {
        var flight = await _context.Flights.FindAsync(id);

        if (flight == null)
        {
            return NotFound(new
            {
                message = "Uçuş bulunamadı"
            });
        }

        _context.Flights.Remove(flight);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Uçuş silindi"
        });
    }
}