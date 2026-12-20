
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class CriarEncomendaRequest
{
    [Range(1, int.MaxValue)]
    public int UnidadeId { get; set; }

    [Range(1, int.MaxValue)]
    public int DestinatarioId { get; set; }

    [Required, MaxLength(100)]
    public string Transportadora { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Tipo { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? CodigoRastreio { get; set; }

    [MaxLength(500)]
    public string? Observacao { get; set; }
}

public class RetirarEncomendaRequest
{
    [Required, MinLength(3), MaxLength(120)]
    public string RetiradoPorNome { get; set; } = string.Empty;

    [Required, MinLength(2), MaxLength(80)]
    public string RetiradoPorVinculo { get; set; } = string.Empty;

    [Range(1000, 9999)]
    public int? Pin { get; set; }

    public bool RetiradaSemPin { get; set; }

    [MaxLength(500)]
    public string? MotivoRetiradaSemPin { get; set; }
}
