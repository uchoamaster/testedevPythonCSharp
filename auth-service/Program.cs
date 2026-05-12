using System.Text;
using AuthService.Data;
using AuthService.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Swagger with JWT Bearer support (makes manual testing easier)
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title   = "Banana Ltda. — Auth Service",
        Version = "v1",
        Description = "Serviço de autenticação: registro, login e refresh de tokens JWT."
    });

    var bearerScheme = new OpenApiSecurityScheme
    {
        Description = "JWT Bearer token. Exemplo: 'Bearer eyJhbGci...'",
        Name        = "Authorization",
        In          = ParameterLocation.Header,
        Type        = SecuritySchemeType.ApiKey,
        Scheme      = "Bearer"
    };
    options.AddSecurityDefinition("Bearer", bearerScheme);
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// ---------------------------------------------------------------------------
// Database — SQLite via EF Core
// The connection string can be overridden with the
// ConnectionStrings__DefaultConnection environment variable.
// ---------------------------------------------------------------------------
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")
        ?? "Data Source=auth.db"));

// Register application services
builder.Services.AddScoped<ITokenService, TokenService>();

// ---------------------------------------------------------------------------
// CORS — allow the React frontend (any origin in development)
// Restrict to specific origins in production.
// ---------------------------------------------------------------------------
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader());
});

// ---------------------------------------------------------------------------
// JWT Authentication
// The secret is read from configuration; the same value MUST be set in the
// Python Reservations Service (JWT_SECRET env var) so it can validate tokens.
// ---------------------------------------------------------------------------
var jwtSecret  = builder.Configuration["JWT:Secret"]   ?? "banana-ltda-super-secret-jwt-key-must-be-at-least-32-chars!!";
var jwtIssuer  = builder.Configuration["JWT:Issuer"]   ?? "banana-auth-service";
var jwtAudience = builder.Configuration["JWT:Audience"] ?? "banana-reservations";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateIssuer           = true,
            ValidIssuer              = jwtIssuer,
            ValidateAudience         = true,
            ValidAudience            = jwtAudience,
            ValidateLifetime         = true,
            ClockSkew                = TimeSpan.Zero   // no tolerance on expiry
        };
    });

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------
var app = builder.Build();

// Auto-create database tables on first run (no manual migration step needed)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

// Swagger disponível em todos os ambientes (útil para avaliação)
app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Auth Service v1"));

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
