using Microsoft.EntityFrameworkCore;
using Backend.Models;

namespace Backend.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Flight> Flights => Set<Flight>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<BookingSeat> BookingSeats => Set<BookingSeat>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Helicopter> Helicopters => Set<Helicopter>();
    public DbSet<Location> Locations => Set<Location>();

    public DbSet<Backend.Models.Route> Routes => Set<Backend.Models.Route>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    base.OnModelCreating(modelBuilder);

    modelBuilder.Entity<BookingSeat>()
        .ToTable("BookingSeats", tb => tb.HasTrigger("TR_CheckSeatAvailability"));

    modelBuilder.Entity<Payment>()
        .ToTable("Payments", tb => tb.HasTrigger("TR_PaymentCompleted"));

    modelBuilder.Entity<Booking>()
        .ToTable("Bookings", tb => tb.HasTrigger("TR_Bookings"));

    modelBuilder.Entity<Booking>()
        .Property(b => b.TotalPrice)
        .HasPrecision(18, 2);

    modelBuilder.Entity<Payment>()
        .Property(p => p.Amount)
        .HasPrecision(18, 2);

    modelBuilder.Entity<Flight>()
        .Property(f => f.Price)
        .HasPrecision(18, 2);

    modelBuilder.Entity<Backend.Models.Route>()
        .Property(r => r.BasePrice)
        .HasPrecision(18, 2);

    modelBuilder.Entity<Backend.Models.Route>()
        .Property(r => r.DistanceKM)
        .HasPrecision(10, 2);

    modelBuilder.Entity<Backend.Models.Route>()
        .HasOne(r => r.FromLocation)
        .WithMany()
        .HasForeignKey(r => r.FromLocationID)
        .OnDelete(DeleteBehavior.Restrict);

    modelBuilder.Entity<Backend.Models.Route>()
        .HasOne(r => r.ToLocation)
        .WithMany()
        .HasForeignKey(r => r.ToLocationID)
        .OnDelete(DeleteBehavior.Restrict);
}
}