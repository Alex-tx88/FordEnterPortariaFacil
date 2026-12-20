using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;
using System.Security.Cryptography;
using System.Text;

namespace PortariaFacil.API.Services;

public class AuthService
{
    private readonly AuthRepository _repository;
    private readonly TokenService _tokenService;
    private readonly IConfiguration _configuration;

    public AuthService(AuthRepository repository, TokenService tokenService, IConfiguration configuration)
    {
        _repository = repository;
        _tokenService = tokenService;
        _configuration = configuration;
    }

    public async Task<object?> LoginAsync(LoginRequest request)
    {
        var usuario = await _repository.BuscarPorEmailAsync(request.Email.Trim());
        if (usuario == null || !usuario.Ativo || !BCrypt.Net.BCrypt.Verify(request.Senha, usuario.SenhaHash))
            return null;

        var perfil = NormalizarPerfil(usuario.Perfil);
        var token = _tokenService.GenerateToken(usuario.Id, usuario.Nome, usuario.Email, perfil, usuario.UnidadeId);
        return new
        {
            token,
            usuario = new { usuario.Id, usuario.Nome, usuario.Email, Perfil = perfil, usuario.UnidadeId }
        };
    }

    public async Task<int> CadastrarAsync(CadastroRequest request)
    {
        if (!request.AceitouPoliticaPrivacidade)
            throw new InvalidOperationException("E necessario confirmar a leitura da Politica de Privacidade.");

        var perfilInformado = request.Perfil.Trim();
        string perfil;
        var primeiroSindico = false;
        if (perfilInformado.Equals("Morador", StringComparison.OrdinalIgnoreCase))
        {
            perfil = "Morador";
        }
        else if (perfilInformado.Equals("Funcionario", StringComparison.OrdinalIgnoreCase) ||
                 perfilInformado.Equals("Portaria", StringComparison.OrdinalIgnoreCase))
        {
            perfil = "Portaria";
        }
        else if (perfilInformado.Equals("Sindico", StringComparison.OrdinalIgnoreCase) ||
                 perfilInformado.Equals("PortariaSindico", StringComparison.OrdinalIgnoreCase))
        {
            ValidarCodigoAcesso(request.CodigoAcesso, "Setup:AdminBootstrapToken",
                "Informe o codigo de configuracao para criar o sindico inicial.");
            perfil = "PortariaSindico";
            primeiroSindico = true;
        }
        else
        {
            throw new ArgumentException("Selecione um perfil valido.");
        }

        int? unidadeId = null;
        if (perfil == "Morador")
        {
            if (!request.UnidadeId.HasValue || !await _repository.UnidadeExisteAsync(request.UnidadeId.Value))
                throw new ArgumentException("Selecione uma unidade ativa para o morador.");
            unidadeId = request.UnidadeId.Value;
        }

        var senhaHash = BCrypt.Net.BCrypt.HashPassword(request.Senha);
        if (primeiroSindico)
        {
            return await _repository.CriarPrimeiroAdminAsync(
                request.Nome.Trim(), request.Email.Trim().ToLowerInvariant(), senhaHash,
                "1.0", DateTime.UtcNow);
        }

        return await _repository.CriarUsuarioAsync(request.Nome.Trim(), request.Email.Trim().ToLowerInvariant(),
            request.Telefone?.Trim(), senhaHash, perfil, unidadeId, "1.0", DateTime.UtcNow);
    }

    private void ValidarCodigoAcesso(string? informado, string chaveConfiguracao, string mensagem)
    {
        var esperado = _configuration[chaveConfiguracao];
        if (string.IsNullOrWhiteSpace(informado) || string.IsNullOrWhiteSpace(esperado) ||
            !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(informado), Encoding.UTF8.GetBytes(esperado)))
            throw new ArgumentException(mensagem);
    }

    private static string NormalizarPerfil(string perfil) =>
        perfil.Equals("Funcionario", StringComparison.OrdinalIgnoreCase) ? "Portaria" : perfil;
}
