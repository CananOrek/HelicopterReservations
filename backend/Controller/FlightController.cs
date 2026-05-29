using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

using Backend.DTOs;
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
    // Frontend login olmadan uçuşları çekebilsin diye public.
    [HttpGet]
    [AllowAnonymous]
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
    // Frontend login olmadan uçuş detayını çekebilsin diye public.
    [HttpGet("{id}")]
    [AllowAnonymous]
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
    // Sadece admin uçuş ekleyebilir.
    [HttpPost]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> CreateFlight([FromBody] FlightRequest request)
    {
        var flight = new Flight
        {
            RouteID = request.RouteID,
            HelicopterID = request.HelicopterID,
            FlightDate = request.FlightDate,
            DepartureTime = request.DepartureTime,
            ArrivalTime = request.ArrivalTime,
            Price = request.Price,
            FlightStatus = request.FlightStatus,
            CreatedDate = DateTime.UtcNow
        };

        _context.Flights.Add(flight);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Uçuş başarıyla oluşturuldu",
            flight
        });
    }

    // UÇUŞ GÜNCELLE
    // Raw Flight modeli alma. FlightRequest DTO kullan.
    // Sadece admin güncelleyebilir.
    [HttpPut("{id}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> UpdateFlight(
        int id,
        [FromBody] FlightRequest request)
    {
        var flight = await _context.Flights.FindAsync(id);

        if (flight == null)
        {
            return NotFound(new
            {
                message = "Uçuş bulunamadı"
            });
        }

        flight.RouteID = request.RouteID;
        flight.HelicopterID = request.HelicopterID;
        flight.FlightDate = request.FlightDate;
        flight.DepartureTime = request.DepartureTime;
        flight.ArrivalTime = request.ArrivalTime;
        flight.Price = request.Price;
        flight.FlightStatus = request.FlightStatus;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Uçuş güncellendi",
            flight
        });
    }

    // UÇUŞ SİL
    // Sadece admin silebilir.
    [HttpDelete("{id}")]
    [Authorize(Roles = "1")]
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