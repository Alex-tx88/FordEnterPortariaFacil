
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class CriarVisitanteRequest
{
    public int? UnidadeId { get; set; }

    [Required]
    [MinLength(3)]
    [MaxLength(120)]
    public string Nome { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? Documento { get; set; }

    [Required]
    [RegularExpression(
        "^(Visitante|Prestador)$",
        ErrorMessage = "O tipo deve ser Visitante ou Prestador."
    )]
    public string Tipo { get; set; } = string.Empty;

    public string? Observacao { get; set; }
}
