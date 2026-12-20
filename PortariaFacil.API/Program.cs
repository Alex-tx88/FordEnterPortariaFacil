
using System.IO;
using System.Text;
using System.Runtime.Loader;
using System.Reflection;
using PortariaFacil.API.Repositories;
using PortariaFacil.API.Services;
using PortariaFacil.API.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.DataProtection.KeyManagement;
using Microsoft.AspNetCore.DataProtection.Repositories;
using Microsoft.IdentityModel.Tokens;
using PortariaFacil.API.Data;


var builder = WebApplication.CreateBuilder(args);

// Serviços da aplicação
builder.Services.AddControllers();
var origensFrontend = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? (builder.Environment.IsDevelopment()
        ? ["http://localhost:5173", "http://127.0.0.1:5173"]
        : []);
// Permite comunicação com o frontend React em desenvolvimento
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(origensFrontend)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});
builder.Services.AddScoped<AuthRepository>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<FuncionarioRepository>();
builder.Services.AddScoped<FuncionarioService>();
builder.Services.AddScoped<EmailService>();
builder.Services.AddScoped<RecuperacaoSenhaService>();
builder.Services.AddOpenApi();
builder.Services.AddScoped<TokenService>();

builder.Services.AddScoped<UnidadeRepository>();
builder.Services.AddScoped<AvisoRepository>();
builder.Services.AddScoped<AvisoService>();
builder.Services.AddScoped<UnidadeService>();

// Persistência das chaves do Data Protection
var dataProtectionRepository = new PostgresDataProtectionXmlRepository(builder.Configuration);
builder.Services.AddSingleton(dataProtectionRepository);
builder.Services.AddSingleton<IXmlRepository>(dataProtectionRepository);
builder.Services
    .AddDataProtection()
    .SetApplicationName("PortariaFacil");
builder.Services.Configure<KeyManagementOptions>(
    options => options.XmlRepository = dataProtectionRepository);

// Módulo de encomendas
builder.Services.AddScoped<EncomendaRepository>();
builder.Services.AddScoped<EncomendaService>();

// Módulo de visitantes
builder.Services.AddScoped<VisitanteRepository>();
builder.Services.AddScoped<VisitanteService>();

// Módulo de reservas
builder.Services.AddScoped<ReservaRepository>();
builder.Services.AddScoped<ReservaService>();

// Módulo de auditoria
builder.Services.AddScoped<AuditoriaRepository>();
builder.Services.AddScoped<AuditoriaService>();

// Conexão com o banco de dados
builder.Services.AddScoped<DatabaseConnection>();

// Configurações JWT
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key não configurada.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("Jwt:Issuer não configurado.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("Jwt:Audience não configurado.");

var keyBytes = Convert.FromBase64String(jwtKey);

if (keyBytes.Length < 32)
{
    throw new InvalidOperationException(
        "A chave JWT precisa ter pelo menos 32 bytes."
    );
}

// Autenticação
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var idClaim = context.Principal?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
                if (!int.TryParse(idClaim, out var usuarioId))
                {
                    context.Fail("Token sem identificador de usuario valido.");
                    return;
                }

                var authRepository = context.HttpContext.RequestServices.GetRequiredService<AuthRepository>();
                if (!await authRepository.UsuarioEstaAtivoAsync(usuarioId))
                    context.Fail("Conta inativa.");
            }
        };

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(keyBytes),

            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,

            ValidateAudience = true,
            ValidAudience = jwtAudience,

            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

// Autorização
builder.Services.AddAuthorization();

var app = builder.Build();

dataProtectionRepository.ImportLegacyKeyIfConfigured(
    builder.Configuration["DataProtection:LegacyKeyXmlBase64"]);

var keyRingElements = dataProtectionRepository.GetAllElements();
var requiredLegacyPinKeyId = Guid.Parse("cb432ecc-e96e-496e-b44b-d49ab2bb3cd8");
if (!keyRingElements.Any(element =>
        Guid.TryParse((string?)element.Attribute("id"), out var keyId) &&
        keyId == requiredLegacyPinKeyId))
{
    throw new InvalidOperationException(
        "The required legacy Data Protection key is not available in PostgreSQL.");
}

// Initialize the provider's in-memory key-ring cache before serving requests.
_ = app.Services.GetRequiredService<IDataProtectionProvider>()
    .CreateProtector("PortariaFacil.Encomendas.Pin.v1")
    .Protect("PortariaFacil.DataProtection.KeyRingWarmup");

// Middleware global de exceções
app.UseMiddleware<ExceptionMiddleware>();

app.UseCors("Frontend");

// Pipeline HTTP
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

try
{
    app.MapControllers();
}
catch (ReflectionTypeLoadException ex)
{
    Console.WriteLine("=== ERROS INTERNOS AO CARREGAR CONTROLLERS ===");

    foreach (var erro in ex.LoaderExceptions)
    {
        Console.WriteLine(erro?.ToString());
    }

    throw;
}

app.Run();
