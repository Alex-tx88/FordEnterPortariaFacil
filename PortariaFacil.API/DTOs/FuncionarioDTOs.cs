using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public sealed class AtualizarFuncionarioRequest
{
    [Required, MinLength(3), MaxLength(120)] public string Nome { get; set; } = string.Empty;
    [Required, EmailAddress, MaxLength(150)] public string Email { get; set; } = string.Empty;
    [MaxLength(20)] public string? Telefone { get; set; }
}

public sealed class FuncionarioResumo
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public string Perfil { get; set; } = "Portaria";
    public bool Ativo { get; set; }
}
