using System.ComponentModel.DataAnnotations;

namespace HelicopterReservationAPI.DTOs
{
    public class PaymentCreateRequest
    {
        [Required]
        public int BookingId { get; set; }

        [Required]
        public decimal Amount { get; set; }

        [Required]
        public string PaymentMethod { get; set; } = string.Empty;
    }
}