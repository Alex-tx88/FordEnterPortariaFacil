
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class CriarUnidadeRequest
{
    [Required, MinLength(1), MaxLength(30)]
    public string Identificacao { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? Bloco { get; set; }
}

public class AtualizarUnidadeRequest
{
    [Required, MinLength(1), MaxLength(30)]
    public string Identificacao { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? Bloco { get; set; }

    public bool Ativa { get; set; }
}
