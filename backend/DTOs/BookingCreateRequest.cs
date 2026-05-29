using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class BookingCreateRequest
{
    [Required]
    public int FlightID { get; set; }

    [Required]
    [Range(1, 20)]
    public int PassengerCount { get; set; }

    [Required]
    [MinLength(1)]
    public List<BookingSeatRequest> Seats { get; set; } = new();
}

public class BookingSeatRequest
{
    [Required]
    [Range(1, 100)]
    public int SeatNo { get; set; }

    [Required]
    [StringLength(100)]
    public string PassengerFullName { get; set; } = string.Empty;

    [Required]
    [Range(1, 500)]
    public decimal PassengerWeight { get; set; }

    [Required]
    [StringLength(20)]
    public string Gender { get; set; } = string.Empty;
}