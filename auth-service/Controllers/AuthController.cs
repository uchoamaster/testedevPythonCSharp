using AuthService.Data;
using AuthService.DTOs;
using AuthService.Models;
using AuthService.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AuthService.Controllers;

/// <summary>
/// Handles user registration, login and token refresh.
/// All routes are public (no [Authorize] required here).
/// </summary>
[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;

    public AuthController(AppDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/register
    // -------------------------------------------------------------------------

    /// <summary>Creates a new user account.</summary>
    /// <response code="200">User created successfully.</response>
    /// <response code="409">The e-mail address is already in use.</response>
    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        // Prevent duplicate accounts
        if (await _db.Users.AnyAsync(u => u.Email == request.Email))
            return Conflict(new { message = "E-mail já está em uso." });

        var user = new User
        {
            Email        = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Usuário criado com sucesso.", userId = user.Id });
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/login
    // -------------------------------------------------------------------------

    /// <summary>Authenticates a user and returns access + refresh tokens.</summary>
    /// <response code="200">Authentication successful; returns TokenResponse.</response>
    /// <response code="401">Invalid credentials.</response>
    [HttpPost("login")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email);

        // Validate password against stored hash
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "E-mail ou senha inválidos." });

        var accessToken     = _tokenService.GenerateAccessToken(user);
        var refreshTokenStr = _tokenService.GenerateRefreshToken();

        // Persist the refresh token
        _db.RefreshTokens.Add(new RefreshToken
        {
            Token     = refreshTokenStr,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            UserId    = user.Id
        });
        await _db.SaveChangesAsync();

        return Ok(new TokenResponse(accessToken, refreshTokenStr, user.Email, user.Id));
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/refresh  (Bonus: Refresh Token)
    // -------------------------------------------------------------------------

    /// <summary>
    /// Exchanges a valid refresh token for a new access token and rotated refresh token.
    /// The old refresh token is revoked immediately (rotation strategy prevents reuse).
    /// </summary>
    /// <response code="200">New tokens issued.</response>
    /// <response code="401">Refresh token is invalid, expired or already used.</response>
    [HttpPost("refresh")]
    [ProducesResponseType(typeof(TokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Refresh([FromBody] RefreshRequest request)
    {
        var storedToken = await _db.RefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.Token == request.RefreshToken);

        if (storedToken is null || storedToken.IsRevoked || storedToken.ExpiresAt < DateTime.UtcNow)
            return Unauthorized(new { message = "Refresh token inválido ou expirado." });

        // Revoke the current token (one-time use)
        storedToken.IsRevoked = true;

        // Issue rotated refresh token
        var newRefreshTokenStr = _tokenService.GenerateRefreshToken();
        _db.RefreshTokens.Add(new RefreshToken
        {
            Token     = newRefreshTokenStr,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            UserId    = storedToken.UserId
        });

        await _db.SaveChangesAsync();

        var newAccessToken = _tokenService.GenerateAccessToken(storedToken.User);
        return Ok(new TokenResponse(newAccessToken, newRefreshTokenStr, storedToken.User.Email, storedToken.User.Id));
    }
}
