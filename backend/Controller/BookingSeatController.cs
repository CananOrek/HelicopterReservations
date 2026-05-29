using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using Backend.Data;
using Backend.Models;
using Backend.DTOs;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingSeatController : ControllerBase
{
    private readonly AppDbContext _context;

    public BookingSeatController(AppDbContext context)
    {
        _context = context;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private bool IsAdmin =>
        User.IsInRole("1");

    [HttpGet("flight/{flightId}/available")]
    public async Task<IActionResult> GetAvailableSeats(int flightId)
    {
        var flight = await _context.Flights
            .Include(f => f.Helicopter)
            .FirstOrDefaultAsync(f => f.FlightID == flightId);

        if (flight == null || flight.Helicopter == null)
        {
            return NotFound(new { message = "Uçuş bulunamadı." });
        }

        var occupiedSeats = await _context.BookingSeats
            .Where(bs =>
                bs.Booking!.FlightID == flightId &&
                bs.Booking.BookingStatus != "Cancelled")
            .Select(bs => bs.SeatNo)
            .ToListAsync();

        var availableSeats = Enumerable
            .Range(1, flight.Helicopter.Capacity)
            .Except(occupiedSeats)
            .ToList();

        return Ok(availableSeats);
    }

    [HttpGet("booking/{bookingId}")]
    public async Task<IActionResult> GetBookingSeats(int bookingId)
    {
        var booking = await _context.Bookings
            .Include(b => b.BookingSeats)
            .FirstOrDefaultAsync(b => b.BookingID == bookingId);

        if (booking == null)
        {
            return NotFound(new { message = "Rezervasyon bulunamadı." });
        }

        if (!IsAdmin && booking.UserID != CurrentUserId)
        {
            return Forbid();
        }

        return Ok(booking.BookingSeats);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetBookingSeat(int id)
    {
        var seat = await _context.BookingSeats
            .Include(bs => bs.Booking)
            .FirstOrDefaultAsync(bs => bs.BookingSeatID == id);

        if (seat == null)
        {
            return NotFound(new { message = "Koltuk kaydı bulunamadı." });
        }

        if (!IsAdmin && seat.Booking!.UserID != CurrentUserId)
        {
            return Forbid();
        }

        return Ok(seat);
    }

    [HttpPost]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> CreateBookingSeat([FromBody] BookingSeatCreateRequest request)
    {
        var booking = await _context.Bookings.FindAsync(request.BookingID);

        if (booking == null)
        {
            return NotFound(new { message = "Rezervasyon bulunamadı." });
        }

        var seat = new BookingSeat
        {
            BookingID = request.BookingID,
            SeatNo = request.SeatNo,
            PassengerFullName = request.PassengerFullName,
            PassengerWeight = request.PassengerWeight,
            Gender = request.Gender
        };

        _context.BookingSeats.Add(seat);
        await _context.SaveChangesAsync();

        return Ok(seat);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> UpdateBookingSeat(
        int id,
        [FromBody] BookingSeatRequest request)
    {
        var seat = await _context.BookingSeats.FindAsync(id);

        if (seat == null)
        {
            return NotFound(new { message = "Koltuk kaydı bulunamadı." });
        }

        seat.SeatNo = request.SeatNo;
        seat.PassengerFullName = request.PassengerFullName;
        seat.PassengerWeight = request.PassengerWeight;
        seat.Gender = request.Gender;

        await _context.SaveChangesAsync();

        return Ok(seat);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> DeleteBookingSeat(int id)
    {
        var seat = await _context.BookingSeats.FindAsync(id);

        if (seat == null)
        {
            return NotFound(new { message = "Koltuk kaydı bulunamadı." });
        }

        _context.BookingSeats.Remove(seat);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Koltuk kaydı silindi." });
    }
}

public class BookingSeatCreateRequest : BookingSeatRequest
{
    [Required]
    public int BookingID { get; set; }
}