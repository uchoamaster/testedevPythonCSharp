using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using AuthService.Models;
using Microsoft.IdentityModel.Tokens;

namespace AuthService.Services;

/// <summary>
/// Implements JWT access-token generation using HS256 (HMAC-SHA256).
/// The secret key is read from configuration / environment variables and
/// must be shared with the Python Reservations Service so it can validate tokens.
/// </summary>
public class TokenService : ITokenService
{
    private readonly IConfiguration _config;

    public TokenService(IConfiguration config)
    {
        _config = config;
    }

    /// <inheritdoc />
    public string GenerateAccessToken(User user)
    {
        // Retrieve the shared secret — same value that Python service uses
        var secret = _config["JWT:Secret"]
            ?? Environment.GetEnvironmentVariable("JWT__Secret")
            ?? throw new InvalidOperationException(
                "JWT:Secret is not configured. Set it via appsettings.json or the JWT__Secret environment variable.");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        // Minimum required claims: sub (user id) and email
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };

        var issuer  = _config["JWT:Issuer"]   ?? "banana-auth-service";
        var audience = _config["JWT:Audience"] ?? "banana-reservations";

        var token = new JwtSecurityToken(
            issuer:             issuer,
            audience:           audience,
            claims:             claims,
            expires:            DateTime.UtcNow.AddHours(1),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <inheritdoc />
    public string GenerateRefreshToken()
    {
        // 64 random bytes → URL-safe Base64 string
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }
}
