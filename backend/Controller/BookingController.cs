using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

using Backend.Data;
using Backend.Models;
using Backend.DTOs;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingController : ControllerBase
{
    private readonly AppDbContext _context;

    public BookingController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM REZERVASYONLAR
    // Sadece admin tüm rezervasyonları görebilir.
    [HttpGet]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> GetBookings()
    {
        var bookings = await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.FromLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.ToLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Helicopter)
            .Include(b => b.BookingSeats)
            .Include(b => b.Payments)
            .OrderByDescending(b => b.BookingDate)
            .ToListAsync();

        return Ok(bookings);
    }

    // KULLANICININ KENDİ REZERVASYONLARI
    // Frontend: bookingService.getMyBookings()
    // Endpoint: GET /api/booking/my-bookings
    [HttpGet("my-bookings")]
    public async Task<IActionResult> GetMyBookings()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userIdClaim))
        {
            return Unauthorized(new
            {
                message = "Token içinde kullanıcı bilgisi bulunamadı."
            });
        }

        var userId = int.Parse(userIdClaim);

        var bookings = await _context.Bookings
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.FromLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.ToLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Helicopter)
            .Include(b => b.BookingSeats)
            .Include(b => b.Payments)
            .Where(b => b.UserID == userId)
            .OrderByDescending(b => b.BookingDate)
            .ToListAsync();

        return Ok(bookings);
    }

    // ID'YE GÖRE REZERVASYON DETAYI
    // Endpoint: GET /api/booking/5
    // Bu satır Swagger çakışmasını çözer: [HttpGet("{id:int}")]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetBooking(int id)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userIdClaim))
        {
            return Unauthorized(new
            {
                message = "Token içinde kullanıcı bilgisi bulunamadı."
            });
        }

        var userId = int.Parse(userIdClaim);
        var isAdmin = User.IsInRole("1");

        var booking = await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.FromLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Route)
                    .ThenInclude(r => r!.ToLocation)
            .Include(b => b.Flight)
                .ThenInclude(f => f!.Helicopter)
            .Include(b => b.BookingSeats)
            .Include(b => b.Payments)
            .FirstOrDefaultAsync(b => b.BookingID == id);

        if (booking == null)
        {
            return NotFound(new
            {
                message = "Rezervasyon bulunamadı."
            });
        }

        if (!isAdmin && booking.UserID != userId)
        {
            return Forbid();
        }

        return Ok(booking);
    }

    // REZERVASYON OLUŞTUR
    // Frontend: bookingService.create()
    // Endpoint: POST /api/booking
    [HttpPost]
    public async Task<IActionResult> CreateBooking(
        [FromBody] BookingCreateRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userIdClaim))
        {
            return Unauthorized(new
            {
                message = "Token içinde kullanıcı bilgisi bulunamadı."
            });
        }

        var userId = int.Parse(userIdClaim);

        if (request.Seats == null || request.Seats.Count == 0)
        {
            return BadRequest(new
            {
                message = "En az bir koltuk/yolcu bilgisi gönderilmelidir."
            });
        }

        if (request.PassengerCount != request.Seats.Count)
        {
            return BadRequest(new
            {
                message = "PassengerCount ile koltuk sayısı aynı olmalı."
            });
        }

        var requestedSeatNos = request.Seats
            .Select(s => s.SeatNo)
            .ToList();

        if (requestedSeatNos.Distinct().Count() != requestedSeatNos.Count)
        {
            return BadRequest(new
            {
                message = "Aynı koltuk birden fazla seçilemez."
            });
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        var flight = await _context.Flights
            .Include(f => f.Helicopter)
            .FirstOrDefaultAsync(f => f.FlightID == request.FlightID);

        if (flight == null || flight.Helicopter == null)
        {
            return NotFound(new
            {
                message = "Uçuş bulunamadı."
            });
        }

        var capacity = flight.Helicopter.Capacity;

        if (requestedSeatNos.Any(s => s < 1 || s > capacity))
        {
            return BadRequest(new
            {
                message = $"Koltuk numarası 1 ile {capacity} arasında olmalı."
            });
        }

        var reservedSeatNos = await _context.BookingSeats
            .Where(bs =>
                bs.Booking!.FlightID == request.FlightID &&
                bs.Booking.BookingStatus != "Cancelled")
            .Select(bs => bs.SeatNo)
            .ToListAsync();

        var availableSeatCount = capacity - reservedSeatNos.Count;

        if (request.PassengerCount > availableSeatCount)
        {
            return BadRequest(new
            {
                message = "Bu uçuş için yeterli boş koltuk yok."
            });
        }

        var alreadyTakenSeats = requestedSeatNos
            .Intersect(reservedSeatNos)
            .ToList();

        if (alreadyTakenSeats.Any())
        {
            return BadRequest(new
            {
                message = $"Bu koltuklar dolu: {string.Join(", ", alreadyTakenSeats)}"
            });
        }

        var booking = new Booking
        {
            UserID = userId,
            FlightID = request.FlightID,
            BookingDate = DateTime.UtcNow,
            PassengerCount = request.PassengerCount,
            TotalPrice = flight.Price * request.PassengerCount,
            BookingStatus = "Pending",
            BookingSeats = request.Seats.Select(s => new BookingSeat
            {
                SeatNo = s.SeatNo,
                PassengerFullName = s.PassengerFullName,
                PassengerWeight = s.PassengerWeight,
                Gender = s.Gender
            }).ToList()
        };

        _context.Bookings.Add(booking);

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return CreatedAtAction(
            nameof(GetBooking),
            new { id = booking.BookingID },
            new
            {
                message = "Rezervasyon oluşturuldu.",
                booking
            });
    }

    // REZERVASYON İPTAL ET
    // Frontend: bookingService.cancel(id)
    // Endpoint: PATCH /api/booking/{id}/cancel
    [HttpPatch("{id:int}/cancel")]
    public async Task<IActionResult> CancelBooking(int id)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userIdClaim))
        {
            return Unauthorized(new
            {
                message = "Token içinde kullanıcı bilgisi bulunamadı."
            });
        }

        var userId = int.Parse(userIdClaim);
        var isAdmin = User.IsInRole("1");

        var booking = await _context.Bookings
            .Include(b => b.Payments)
            .FirstOrDefaultAsync(b => b.BookingID == id);

        if (booking == null)
        {
            return NotFound(new
            {
                message = "Rezervasyon bulunamadı."
            });
        }

        if (!isAdmin && booking.UserID != userId)
        {
            return Forbid();
        }

        if (booking.BookingStatus == "Cancelled")
        {
            return BadRequest(new
            {
                message = "Bu rezervasyon zaten iptal edilmiş."
            });
        }

        booking.BookingStatus = "Cancelled";

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Rezervasyon iptal edildi.",
            booking
        });
    }

    // REZERVASYON SİL
    // Sadece admin silebilir.
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> DeleteBooking(int id)
    {
        var booking = await _context.Bookings
            .Include(b => b.BookingSeats)
            .Include(b => b.Payments)
            .FirstOrDefaultAsync(b => b.BookingID == id);

        if (booking == null)
        {
            return NotFound(new
            {
                message = "Rezervasyon bulunamadı."
            });
        }

        _context.Bookings.Remove(booking);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Rezervasyon silindi."
        });
    }
}