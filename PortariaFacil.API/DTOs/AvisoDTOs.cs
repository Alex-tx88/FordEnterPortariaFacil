
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class CriarAvisoRequest
{
    [Required, MinLength(3), MaxLength(150)]
    public string Titulo { get; set; } = string.Empty;

    [Required, MinLength(5)]
    public string Mensagem { get; set; } = string.Empty;
}

public class AtualizarAvisoRequest
{
    [Required, MinLength(3), MaxLength(150)]
    public string Titulo { get; set; } = string.Empty;

    [Required, MinLength(5)]
    public string Mensagem { get; set; } = string.Empty;

    public bool Ativo { get; set; }
}
