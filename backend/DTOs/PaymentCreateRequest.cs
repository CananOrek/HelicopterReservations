using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class PaymentCreateRequest
{
    [Required]
    public int BookingID { get; set; }

    [Required]
    [Range(0.01, double.MaxValue)]
    public decimal Amount { get; set; }

    [Required]
    public string PaymentMethod { get; set; } = string.Empty;

    public string? TransactionNo { get; set; }
}