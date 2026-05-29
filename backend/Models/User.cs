namespace Backend.Models;

public class User
{
    public int UserID { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public int RoleID { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedDate { get; set; }

    // Navigation Property
    public Role? Role { get; set; }
}