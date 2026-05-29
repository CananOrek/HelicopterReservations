namespace Backend.Models;

public class BookingSeat
{
    public int BookingSeatID { get; set; }

    public int BookingID { get; set; }

    public int SeatNo { get; set; }

    public string PassengerFullName { get; set; } = string.Empty;

    public decimal PassengerWeight { get; set; }

    public string Gender { get; set; } = string.Empty;

    public Booking? Booking { get; set; }
}