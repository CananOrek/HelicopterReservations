namespace Backend.Models;

public class Flight
{
    public int FlightID { get; set; }

    public int RouteID { get; set; }

    public int HelicopterID { get; set; }

    public DateTime FlightDate { get; set; }

    public TimeSpan DepartureTime { get; set; }

    public TimeSpan ArrivalTime { get; set; }

    public decimal Price { get; set; }

    public string FlightStatus { get; set; } = string.Empty;

    public DateTime CreatedDate { get; set; }

    public Route? Route { get; set; }

    public Helicopter? Helicopter { get; set; }

    public ICollection<Booking>? Bookings { get; set; }
}