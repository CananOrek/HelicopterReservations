namespace Backend.Models;

public class Booking
{
    public int BookingID { get; set; }

    public int UserID { get; set; }

    public int FlightID { get; set; }

    public DateTime BookingDate { get; set; }

    public int PassengerCount { get; set; }

    public decimal TotalPrice { get; set; }

    public string BookingStatus { get; set; } = string.Empty;

    public User? User { get; set; }

    public Flight? Flight { get; set; }

    public ICollection<BookingSeat>? BookingSeats { get; set; }

    public ICollection<Payment>? Payments { get; set; }
}