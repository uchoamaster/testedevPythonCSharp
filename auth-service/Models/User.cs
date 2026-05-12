namespace AuthService.Models;

/// <summary>
/// Represents a registered user in the system.
/// Passwords are stored as bcrypt hashes — never in plain text.
/// </summary>
public class User
{
    public int Id { get; set; }

    /// <summary>Unique e-mail address used as the login credential.</summary>
    public string Email { get; set; } = string.Empty;

    /// <summary>BCrypt hash of the user's password.</summary>
    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Navigation property: all refresh tokens issued to this user.</summary>
    public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
}
