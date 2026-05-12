using System.ComponentModel.DataAnnotations;

namespace AuthService.DTOs;

/// <summary>Request body for POST /api/auth/register</summary>
public record RegisterRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password
);

/// <summary>Request body for POST /api/auth/login</summary>
public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

/// <summary>Request body for POST /api/auth/refresh</summary>
public record RefreshRequest(
    [Required] string RefreshToken
);

/// <summary>
/// Unified token response returned on login and token refresh.
/// The frontend stores this and sends AccessToken in the Authorization header.
/// </summary>
public record TokenResponse(
    string AccessToken,
    string RefreshToken,
    string Email,
    int UserId
);
