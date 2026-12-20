
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Senha { get; set; } = string.Empty;
}

public class CadastroRequest
{
    [Required, MinLength(3), MaxLength(120)]
    public string Nome { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? Telefone { get; set; }

    [Required, MinLength(8)]
    public string Senha { get; set; } = string.Empty;

    [Required]
    public string Perfil { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? CodigoAcesso { get; set; }

    [Range(1, int.MaxValue)]
    public int? UnidadeId { get; set; }

    [Range(typeof(bool), "true", "true",
        ErrorMessage = "É necessário confirmar a leitura da Política de Privacidade.")]
    public bool AceitouPoliticaPrivacidade { get; set; }
}

public class SolicitarRecuperacaoRequest
{
    [Required, EmailAddress, MaxLength(150)]
    public string Email { get; set; } = string.Empty;
}

public class RedefinirSenhaRequest
{
    [Required, EmailAddress, MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;

    [Required, MinLength(8)]
    public string NovaSenha { get; set; } = string.Empty;
}
