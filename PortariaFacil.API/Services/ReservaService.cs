
using System.Security.Claims;
using Npgsql;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class ReservaService
{
    private readonly ReservaRepository _repository;
    private readonly AuditoriaService _auditoria;

    public ReservaService(
        ReservaRepository repository,
        AuditoriaService auditoria)
    {
        _repository = repository;
        _auditoria = auditoria;
    }

    public async Task<IEnumerable<EspacoResumo>> ListarEspacosAsync()
    {
        return await _repository.ListarEspacosAsync();
    }

    public async Task<IEnumerable<EspacoResumo>> ListarTodosEspacosAsync(
        ClaimsPrincipal usuario)
    {
        ExigirSindico(usuario);
        return await _repository.ListarTodosEspacosAsync();
    }

    public async Task<int> CriarEspacoAsync(
        SalvarEspacoRequest request,
        ClaimsPrincipal usuario)
    {
        ExigirSindico(usuario);
        ValidarEspaco(request);

        return await _repository.CriarEspacoAsync(
            request.Nome.Trim(),
            request.Descricao?.Trim(),
            request.Capacidade,
            request.RequerAprovacao,
            request.LimiteReservasMes
        );
    }

    public async Task<bool> AtualizarEspacoAsync(
        int id,
        SalvarEspacoRequest request,
        ClaimsPrincipal usuario)
    {
        ExigirSindico(usuario);
        ValidarEspaco(request);

        return await _repository.AtualizarEspacoAsync(
            id,
            request.Nome.Trim(),
            request.Descricao?.Trim(),
            request.Capacidade,
            request.RequerAprovacao,
            request.LimiteReservasMes,
            request.Ativo
        );
    }

    public async Task<IEnumerable<string>> ListarTurnosOcupadosAsync(
        int espacoId,
        DateOnly dataReserva,
        ClaimsPrincipal usuario)
    {
        if (ObterPerfil(usuario) != "Morador")
            throw new UnauthorizedAccessException("Somente moradores podem consultar disponibilidade.");

        if (dataReserva < DateOnly.FromDateTime(DateTime.Today))
            throw new ArgumentException("Não é possível consultar uma data passada.");

        if (await _repository.BuscarEspacoAsync(espacoId) is null)
            throw new ArgumentException("Espaço não encontrado ou inativo.");

        return await _repository.ListarTurnosOcupadosAsync(
            espacoId,
            dataReserva
        );
    }

    public async Task<IEnumerable<ReservaResumo>> ListarAsync(
        ClaimsPrincipal usuario)
    {
        var perfil = ObterPerfil(usuario);

        if (perfil == "PortariaSindico")
            return await _repository.ListarAsync(null);

        if (perfil == "Morador")
            return await _repository.ListarAsync(
                ObterUnidadeId(usuario),
                ObterUsuarioId(usuario)
            );

        throw new UnauthorizedAccessException(
            "Perfil não autorizado."
        );
    }

    public async Task<int> CriarAsync(
        CriarReservaRequest request,
        ClaimsPrincipal usuario)
    {
        if (ObterPerfil(usuario) != "Morador")
            throw new UnauthorizedAccessException(
                "Somente moradores podem solicitar reservas."
            );

        var usuarioId = ObterUsuarioId(usuario);
        var unidadeId = ObterUnidadeId(usuario);

        if (!request.RegrasAceitas)
            throw new ArgumentException(
                "É necessário aceitar as regras do espaço."
            );

        var hoje = DateOnly.FromDateTime(DateTime.Today);

        if (request.DataReserva < hoje)
            throw new ArgumentException(
                "Não é possível reservar uma data passada."
            );

        var espaco = await _repository.BuscarEspacoAsync(
            request.EspacoId
        );

        if (espaco is null)
            throw new ArgumentException(
                "Espaço não encontrado ou indisponível."
            );

        var convidados = request.Convidados
            .Select(c => c.Nome.Trim())
            .Where(nome => !string.IsNullOrWhiteSpace(nome))
            .ToList();

        if (convidados.Count != request.Convidados.Count)
            throw new ArgumentException(
                "Informe um nome válido para todos os convidados."
            );

        if (convidados.Count + 1 > espaco.Capacidade)
            throw new ArgumentException(
                $"A capacidade máxima do espaço é de {espaco.Capacidade} pessoas, incluindo o morador."
            );

        var dataReserva = request.DataReserva;
        var inicioMes = new DateOnly(dataReserva.Year, dataReserva.Month, 1);

        var inicioProximoMes = inicioMes.AddMonths(1);

        var reservasNoMes =
            await _repository.ContarReservasMesAsync(
                unidadeId,
                request.EspacoId,
                inicioMes,
                inicioProximoMes
            );

        if (reservasNoMes >= espaco.LimiteReservasMes)
            throw new ArgumentException(
                $"Sua unidade já atingiu o limite de {espaco.LimiteReservasMes} reserva(s) mensal(is) para este espaço."
            );

        var status = espaco.RequerAprovacao
            ? "PendenteAprovacao"
            : "Confirmada";

        int reservaId;

        try
        {
            reservaId = await _repository.CriarAsync(
                request.EspacoId,
                unidadeId,
                usuarioId,
                dataReserva,
                request.Turno,
                convidados.Count,
                status,
                request.Observacao?.Trim(),
                convidados
            );
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            throw new ArgumentException(
                "Este espaço já possui uma reserva para a data e o turno selecionados."
            );
        }

        await _auditoria.RegistrarAsync(
            usuarioId,
            "CRIACAO",
            "RESERVAS",
            reservaId,
            $"Reserva do espaço {espaco.Nome}, data {request.DataReserva:dd/MM/yyyy}, turno {request.Turno}. Status: {status}."
        );

        return reservaId;
    }

    public async Task<bool> DecidirAsync(
        int reservaId,
        DecidirReservaRequest request,
        ClaimsPrincipal usuario)
    {
        if (ObterPerfil(usuario) != "PortariaSindico")
            throw new UnauthorizedAccessException(
                "Somente o síndico pode aprovar ou rejeitar reservas."
            );

        var aprovadorId = ObterUsuarioId(usuario);

        var resultado = await _repository.DecidirAsync(
            reservaId,
            aprovadorId,
            request.Status,
            request.Observacao?.Trim()
        );

        if (!resultado)
            throw new ArgumentException(
                "Reserva não encontrada ou não está aguardando aprovação."
            );

        await _auditoria.RegistrarAsync(
            aprovadorId,
            request.Status == "Confirmada" ? "APROVACAO" : "REJEICAO",
            "RESERVAS",
            reservaId,
            request.Observacao?.Trim()
                ?? $"Reserva {request.Status.ToLowerInvariant()}."
        );

        return true;
    }

    public async Task<bool> CancelarAsync(
        int reservaId,
        ClaimsPrincipal usuario)
    {
        if (ObterPerfil(usuario) != "Morador")
            throw new UnauthorizedAccessException(
                "Somente o morador responsável pode cancelar sua reserva."
            );

        var usuarioId = ObterUsuarioId(usuario);

        var resultado = await _repository.CancelarAsync(
            reservaId,
            usuarioId
        );

        if (!resultado)
            throw new ArgumentException(
                "Reserva não encontrada ou não pode mais ser cancelada."
            );

        await _auditoria.RegistrarAsync(
            usuarioId,
            "CANCELAMENTO",
            "RESERVAS",
            reservaId,
            "Reserva cancelada pelo morador responsável."
        );

        return true;
    }

    private static string ObterPerfil(ClaimsPrincipal usuario)
    {
        return usuario.FindFirst(ClaimTypes.Role)?.Value
            ?? throw new UnauthorizedAccessException(
                "Perfil do usuário não identificado."
            );
    }

    private static int ObterUsuarioId(ClaimsPrincipal usuario)
    {
        var valor = usuario.FindFirst(
            ClaimTypes.NameIdentifier
        )?.Value;

        if (!int.TryParse(valor, out var usuarioId))
            throw new UnauthorizedAccessException(
                "Identificação do usuário inválida."
            );

        return usuarioId;
    }

    private static int ObterUnidadeId(ClaimsPrincipal usuario)
    {
        var valor = usuario.FindFirst("UnidadeId")?.Value;

        if (!int.TryParse(valor, out var unidadeId))
            throw new UnauthorizedAccessException(
                "Unidade do morador não identificada."
            );

        return unidadeId;
    }

    private static void ExigirSindico(ClaimsPrincipal usuario)
    {
        if (ObterPerfil(usuario) != "PortariaSindico")
            throw new UnauthorizedAccessException("Somente o Síndico pode administrar espaços.");
    }

    private static void ValidarEspaco(SalvarEspacoRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nome) || request.Nome.Trim().Length < 2)
            throw new ArgumentException("Informe o nome do espaço.");

        if (request.Capacidade < 1)
            throw new ArgumentException("A capacidade deve ser maior que zero.");

        if (request.LimiteReservasMes < 1)
            throw new ArgumentException("O limite mensal deve ser maior que zero.");
    }
}
