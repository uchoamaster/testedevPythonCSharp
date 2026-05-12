using AuthService.Models;

namespace AuthService.Services;

/// <summary>
/// Contract for JWT access-token and refresh-token generation.
/// Separated into an interface so it can be easily mocked in unit tests.
/// </summary>
public interface ITokenService
{
    /// <summary>Creates a signed JWT access token for the given user.</summary>
    string GenerateAccessToken(User user);

    /// <summary>Creates a cryptographically random refresh token string.</summary>
    string GenerateRefreshToken();
}
