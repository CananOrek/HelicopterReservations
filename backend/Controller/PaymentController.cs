using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaymentController : ControllerBase
{
    private readonly AppDbContext _context;

    public PaymentController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM ÖDEMELER
    [HttpGet]
    public async Task<IActionResult> GetPayments()
    {
        var payments = await _context.Payments
            .Include(p => p.Booking)
            .ToListAsync();

        return Ok(payments);
    }

    // ID'YE GÖRE ÖDEME
    [HttpGet("{id}")]
    public async Task<IActionResult> GetPayment(int id)
    {
        var payment = await _context.Payments
            .Include(p => p.Booking)
            .FirstOrDefaultAsync(p => p.PaymentID == id);

        if (payment == null)
            return NotFound();

        return Ok(payment);
    }

    // ÖDEME EKLE
    [HttpPost]
    public async Task<IActionResult> CreatePayment(Payment payment)
    {
        payment.PaymentDate = DateTime.Now;

        _context.Payments.Add(payment);
        await _context.SaveChangesAsync();

        return Ok(payment);
    }

    // GÜNCELLE
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePayment(int id, Payment updatedPayment)
    {
        var payment = await _context.Payments.FindAsync(id);

        if (payment == null)
            return NotFound();

        payment.Amount = updatedPayment.Amount;
        payment.PaymentMethod = updatedPayment.PaymentMethod;
        payment.PaymentStatus = updatedPayment.PaymentStatus;
        payment.TransactionNo = updatedPayment.TransactionNo;

        await _context.SaveChangesAsync();

        return Ok(payment);
    }

    // SİL
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePayment(int id)
    {
        var payment = await _context.Payments.FindAsync(id);

        if (payment == null)
            return NotFound();

        _context.Payments.Remove(payment);
        await _context.SaveChangesAsync();

        return Ok("Ödeme silindi");
    }
}