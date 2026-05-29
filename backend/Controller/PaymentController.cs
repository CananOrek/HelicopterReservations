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
public class PaymentController : ControllerBase
{
    private readonly AppDbContext _context;

    public PaymentController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM ÖDEMELER
    // Sadece admin tüm ödemeleri görebilir.
    [HttpGet]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> GetPayments()
    {
        var payments = await _context.Payments
            .Include(p => p.Booking)
                .ThenInclude(b => b!.User)
            .Include(p => p.Booking)
                .ThenInclude(b => b!.Flight)
            .OrderByDescending(p => p.PaymentDate)
            .ToListAsync();

        return Ok(payments);
    }

    // ID'YE GÖRE ÖDEME
    // Admin her ödemeyi görebilir.
    // Normal kullanıcı sadece kendi rezervasyonuna ait ödemeyi görebilir.
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPayment(int id)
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

        var payment = await _context.Payments
            .Include(p => p.Booking)
            .FirstOrDefaultAsync(p => p.PaymentID == id);

        if (payment == null)
        {
            return NotFound(new
            {
                message = "Ödeme bulunamadı."
            });
        }

        if (!isAdmin && payment.Booking?.UserID != userId)
        {
            return Forbid();
        }

        return Ok(payment);
    }

    // ÖDEME EKLE
    // Frontend: paymentService.create()
    // Endpoint: POST /api/payment
    // Ödeme tamamlanınca BookingStatus = Paid yapılır.
    [HttpPost]
    public async Task<IActionResult> CreatePayment(
        [FromBody] PaymentCreateRequest request)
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

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        var booking = await _context.Bookings
            .FirstOrDefaultAsync(b => b.BookingID == request.BookingID);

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
                message = "İptal edilmiş rezervasyon için ödeme yapılamaz."
            });
        }

        var existingCompletedPayment = await _context.Payments
            .AnyAsync(p =>
                p.BookingID == request.BookingID &&
                p.PaymentStatus == "Completed");

        if (existingCompletedPayment)
        {
            return BadRequest(new
            {
                message = "Bu rezervasyon için tamamlanmış bir ödeme zaten mevcut."
            });
        }

        if (request.Amount != booking.TotalPrice)
        {
            return BadRequest(new
            {
                message = "Ödeme tutarı rezervasyon tutarıyla eşleşmiyor."
            });
        }

        var payment = new Payment
        {
            BookingID = request.BookingID,
            Amount = request.Amount,
            PaymentMethod = request.PaymentMethod,
            TransactionNo = request.TransactionNo
                ?? $"TXN{DateTime.UtcNow:yyyyMMddHHmmss}",
            PaymentStatus = "Completed",
            PaymentDate = DateTime.UtcNow
        };

        _context.Payments.Add(payment);

        booking.BookingStatus = "Paid";

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(new
        {
            message = "Ödeme tamamlandı.",
            payment,
            bookingStatus = booking.BookingStatus
        });
    }

    // ÖDEME GÜNCELLE
    // Sadece admin ödeme kaydını güncelleyebilir.
    [HttpPut("{id:int}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> UpdatePayment(
        int id,
        [FromBody] Payment updatedPayment)
    {
        var payment = await _context.Payments
            .Include(p => p.Booking)
            .FirstOrDefaultAsync(p => p.PaymentID == id);

        if (payment == null)
        {
            return NotFound(new
            {
                message = "Ödeme bulunamadı."
            });
        }

        payment.Amount = updatedPayment.Amount;
        payment.PaymentMethod = updatedPayment.PaymentMethod;
        payment.PaymentStatus = updatedPayment.PaymentStatus;
        payment.TransactionNo = updatedPayment.TransactionNo;

        if (payment.Booking != null)
        {
            if (updatedPayment.PaymentStatus == "Completed")
            {
                payment.Booking.BookingStatus = "Paid";
            }
            else if (updatedPayment.PaymentStatus == "Failed")
            {
                payment.Booking.BookingStatus = "Pending";
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Ödeme güncellendi.",
            payment
        });
    }

    // ÖDEME SİL
    // Sadece admin ödeme kaydını silebilir.
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "1")]
    public async Task<IActionResult> DeletePayment(int id)
    {
        var payment = await _context.Payments
            .Include(p => p.Booking)
            .FirstOrDefaultAsync(p => p.PaymentID == id);

        if (payment == null)
        {
            return NotFound(new
            {
                message = "Ödeme bulunamadı."
            });
        }

        if (payment.Booking != null)
        {
            payment.Booking.BookingStatus = "Pending";
        }

        _context.Payments.Remove(payment);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Ödeme silindi."
        });
    }
}