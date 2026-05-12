namespace AuthService.Models;

/// <summary>
/// Long-lived refresh token stored in the database.
/// When used, the token is revoked and a new one is issued (rotation strategy).
/// </summary>
public class RefreshToken
{
    public int Id { get; set; }

    /// <summary>Cryptographically random opaque token value.</summary>
    public string Token { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }

    /// <summary>Marks the token as already used or manually invalidated.</summary>
    public bool IsRevoked { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Foreign key
    public int UserId { get; set; }

    /// <summary>Navigation property to the owning user.</summary>
    public User User { get; set; } = null!;
}
