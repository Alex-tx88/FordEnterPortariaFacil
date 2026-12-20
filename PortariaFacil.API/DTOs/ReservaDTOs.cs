
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.DTOs;

public class SalvarEspacoRequest
{
    [Required, MinLength(2), MaxLength(100)]
    public string Nome { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Descricao { get; set; }

    [Range(1, int.MaxValue)]
    public int Capacidade { get; set; }

    public bool RequerAprovacao { get; set; }

    [Range(1, int.MaxValue)]
    public int LimiteReservasMes { get; set; } = 1;

    public bool Ativo { get; set; } = true;
}

public class CriarReservaRequest
{
    [Range(1, int.MaxValue)]
    public int EspacoId { get; set; }

    [Required]
    public DateOnly DataReserva { get; set; }

    [Required]
    [RegularExpression(
        "^(Manha|Tarde|Noite)$",
        ErrorMessage = "O turno deve ser Manha, Tarde ou Noite."
    )]
    public string Turno { get; set; } = string.Empty;

    public bool RegrasAceitas { get; set; }

    [MaxLength(1000)]
    public string? Observacao { get; set; }

    public List<CriarReservaConvidadoRequest> Convidados { get; set; }
        = new();
}

public class CriarReservaConvidadoRequest
{
    [Required]
    [MinLength(3)]
    [MaxLength(120)]
    public string Nome { get; set; } = string.Empty;
}

public class DecidirReservaRequest
{
    [Required]
    [RegularExpression("^(Confirmada|Rejeitada)$")]
    public string Status { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Observacao { get; set; }
}
