using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class FlightRequest
{
    [Required]
    public int RouteID { get; set; }

    [Required]
    public int HelicopterID { get; set; }

    [Required]
    public DateTime FlightDate { get; set; }

    [Required]
    public TimeSpan DepartureTime { get; set; }

    [Required]
    public TimeSpan ArrivalTime { get; set; }

    [Required]
    [Range(0.01, double.MaxValue)]
    public decimal Price { get; set; }

    [Required]
    [StringLength(30)]
    public string FlightStatus { get; set; } = "Scheduled";
}