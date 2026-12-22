
using System.Security.Cryptography;
using System.Text;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class RecuperacaoSenhaService
{
    private readonly AuthRepository _repository;
    private readonly EmailService _email;
    private readonly IConfiguration _configuration;

    public RecuperacaoSenhaService(
        AuthRepository repository,
        EmailService email,
        IConfiguration configuration)
    {
        _repository = repository;
        _email = email;
        _configuration = configuration;
    }

    public async Task SolicitarAsync(string email, CancellationToken cancellationToken = default)
    {
        var usuario = await _repository.BuscarPorEmailAsync(
            email.Trim().ToLowerInvariant());

        if (usuario == null || !usuario.Ativo)
            return;

        var token = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

        var hash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        await _repository.CriarTokenRecuperacaoAsync(
            usuario.Id,
            hash,
            DateTime.UtcNow.AddMinutes(30));

        var baseUrl = (
            _configuration["Email:FrontendUrl"] ?? "http://localhost:5173"
        ).TrimEnd('/');

        var link = $"{baseUrl}/redefinir-senha?email={Uri.EscapeDataString(usuario.Email)}&token={Uri.EscapeDataString(token)}";

        await _email.EnviarRecuperacaoAsync(
            usuario.Email,
            usuario.Nome,
            link,
            cancellationToken);
    }

    public async Task<string?> RedefinirAsync(
        string email,
        string token,
        string novaSenha)
    {
        var usuario = await _repository.BuscarPorEmailAsync(
            email.Trim().ToLowerInvariant());

        if (usuario == null || !usuario.Ativo)
            return "O link é inválido ou expirou. Solicite uma nova recuperação.";

        if (BCrypt.Net.BCrypt.Verify(novaSenha, usuario.SenhaHash))
            return "Você precisa escolher uma senha diferente da senha atual.";

        var hashToken = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        var hashSenha = BCrypt.Net.BCrypt.HashPassword(novaSenha);

        var sucesso = await _repository.RedefinirSenhaAsync(
            email.Trim().ToLowerInvariant(),
            hashToken,
            hashSenha);

        if (!sucesso)
            return "O link é inválido ou expirou. Solicite uma nova recuperação.";

        return null;
    }
}
