namespace Backend.Models;

public class Helicopter
{
    public int HelicopterID { get; set; }

    public string Model { get; set; } = string.Empty;

    public int Capacity { get; set; }

    public string RegistrationNo { get; set; } = string.Empty;

    public bool IsActive { get; set; }

    public ICollection<Flight>? Flights { get; set; }
}