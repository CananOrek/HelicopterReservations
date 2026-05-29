namespace Backend.Models;

public class Route
{
    public int RouteID { get; set; }

    public int FromLocationID { get; set; }

    public int ToLocationID { get; set; }

    public decimal DistanceKM { get; set; }

    public int EstimatedMinutes { get; set; }

    public decimal BasePrice { get; set; }

    public bool IsActive { get; set; }

    public Location? FromLocation { get; set; }

    public Location? ToLocation { get; set; }

    public ICollection<Flight>? Flights { get; set; }
}