namespace Backend.Models;

public class Location
{
    public int LocationID { get; set; }

    public string LocationName { get; set; } = string.Empty;

    public string City { get; set; } = string.Empty;

    public string Country { get; set; } = string.Empty;

    public bool IsActive { get; set; }
}