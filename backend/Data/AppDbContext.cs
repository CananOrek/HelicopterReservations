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
        modelBuilder.Entity<Flight>()
            .Property(f => f.Price)
            .HasPrecision(18,2);

        modelBuilder.Entity<Backend.Models.Route>()
            .Property(r => r.BasePrice)
            .HasPrecision(18,2);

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