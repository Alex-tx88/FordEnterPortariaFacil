
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class ReservaRepository
{
    private readonly DatabaseConnection _database;

    public ReservaRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task<IEnumerable<EspacoResumo>> ListarEspacosAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<EspacoResumo>(
            """
            SELECT
                id AS Id,
                nome AS Nome,
                descricao AS Descricao,
                capacidade AS Capacidade,
                requer_aprovacao AS RequerAprovacao,
                limite_reservas_mes AS LimiteReservasMes,
                ativo AS Ativo
            FROM espacos
            WHERE ativo = TRUE
            ORDER BY nome;
            """
        );
    }

    public async Task<IEnumerable<EspacoResumo>> ListarTodosEspacosAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<EspacoResumo>(
            """
            SELECT
                id AS Id,
                nome AS Nome,
                descricao AS Descricao,
                capacidade AS Capacidade,
                requer_aprovacao AS RequerAprovacao,
                limite_reservas_mes AS LimiteReservasMes,
                ativo AS Ativo
            FROM espacos
            ORDER BY nome;
            """
        );
    }

    public async Task<int> CriarEspacoAsync(
        string nome,
        string? descricao,
        int capacidade,
        bool requerAprovacao,
        int limiteReservasMes)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO espacos
                (nome, descricao, capacidade, requer_aprovacao, limite_reservas_mes, ativo)
            VALUES
                (@Nome, @Descricao, @Capacidade, @RequerAprovacao, @LimiteReservasMes, TRUE)
            RETURNING id;
            """,
            new { Nome = nome, Descricao = descricao, Capacidade = capacidade,
                RequerAprovacao = requerAprovacao, LimiteReservasMes = limiteReservasMes }
        );
    }

    public async Task<bool> AtualizarEspacoAsync(
        int id,
        string nome,
        string? descricao,
        int capacidade,
        bool requerAprovacao,
        int limiteReservasMes,
        bool ativo)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE espacos
            SET nome = @Nome,
                descricao = @Descricao,
                capacidade = @Capacidade,
                requer_aprovacao = @RequerAprovacao,
                limite_reservas_mes = @LimiteReservasMes,
                ativo = @Ativo
            WHERE id = @Id;
            """,
            new { Id = id, Nome = nome, Descricao = descricao, Capacidade = capacidade,
                RequerAprovacao = requerAprovacao, LimiteReservasMes = limiteReservasMes,
                Ativo = ativo }
        );

        if (linhas > 0)
            return true;

        return await connection.ExecuteScalarAsync<bool>(
            "SELECT EXISTS(SELECT 1 FROM espacos WHERE id = @Id);",
            new { Id = id }
        );
    }

    public async Task<IEnumerable<string>> ListarTurnosOcupadosAsync(
        int espacoId,
        DateOnly dataReserva)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<string>(
            """
            SELECT turno
            FROM reservas
            WHERE espaco_id = @EspacoId
              AND data_reserva = @DataReserva
              AND status IN ('Confirmada', 'PendenteAprovacao');
            """,
            new { EspacoId = espacoId, DataReserva = dataReserva }
        );
    }

    public async Task<EspacoResumo?> BuscarEspacoAsync(int espacoId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QuerySingleOrDefaultAsync<EspacoResumo>(
            """
            SELECT
                id AS Id,
                nome AS Nome,
                descricao AS Descricao,
                capacidade AS Capacidade,
                requer_aprovacao AS RequerAprovacao,
                limite_reservas_mes AS LimiteReservasMes,
                ativo AS Ativo
            FROM espacos
            WHERE id = @EspacoId
              AND ativo = TRUE;
            """,
            new { EspacoId = espacoId }
        );
    }

    public async Task<int> ContarReservasMesAsync(
        int unidadeId,
        int espacoId,
        DateOnly inicioMes,
        DateOnly inicioProximoMes)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            SELECT COUNT(*)
            FROM reservas
            WHERE unidade_id = @UnidadeId
              AND espaco_id = @EspacoId
              AND data_reserva >= @InicioMes
              AND data_reserva < @InicioProximoMes
              AND status IN ('Confirmada', 'PendenteAprovacao');
            """,
            new
            {
                UnidadeId = unidadeId,
                EspacoId = espacoId,
                InicioMes = inicioMes,
                InicioProximoMes = inicioProximoMes
            }
        );
    }

    public async Task<IEnumerable<ReservaResumo>> ListarAsync(
        int? unidadeId,
        int? usuarioId = null)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<ReservaResumo>(
            """
            SELECT
                r.id AS Id,
                r.espaco_id AS EspacoId,
                e.nome AS Espaco,
                r.unidade_id AS UnidadeId,
                un.identificacao AS Unidade,
                r.usuario_id AS UsuarioId,
                u.nome AS Solicitante,
                r.data_reserva::timestamp AS DataReserva,
                r.turno AS Turno,
                r.quantidade_convidados AS QuantidadeConvidados,
                r.status AS Status,
                r.regras_aceitas AS RegrasAceitas,
                r.regras_aceitas_em AS RegrasAceitasEm,
                r.aprovado_por AS AprovadoPor,
                aprovador.nome AS Aprovador,
                r.aprovado_em AS AprovadoEm,
                r.observacao AS Observacao,
                r.criada_em AS CriadaEm
            FROM reservas r
            INNER JOIN espacos e ON e.id = r.espaco_id
            INNER JOIN unidades un ON un.id = r.unidade_id
            INNER JOIN usuarios u ON u.id = r.usuario_id
            LEFT JOIN usuarios aprovador ON aprovador.id = r.aprovado_por
            WHERE (@UnidadeId IS NULL OR r.unidade_id = @UnidadeId)
              AND (@UsuarioId IS NULL OR r.usuario_id = @UsuarioId)
            ORDER BY r.data_reserva DESC, r.turno;
            """,
            new { UnidadeId = unidadeId, UsuarioId = usuarioId }
        );
    }

    public async Task<IEnumerable<ReservaConvidadoResumo>>
        ListarConvidadosAsync(int reservaId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<ReservaConvidadoResumo>(
            """
            SELECT
                id AS Id,
                reserva_id AS ReservaId,
                nome AS Nome
            FROM reserva_convidados
            WHERE reserva_id = @ReservaId
            ORDER BY nome;
            """,
            new { ReservaId = reservaId }
        );
    }

    public async Task<int> CriarAsync(
        int espacoId,
        int unidadeId,
        int usuarioId,
        DateOnly dataReserva,
        string turno,
        int quantidadeConvidados,
        string status,
        string? observacao,
        IReadOnlyCollection<string> convidados)
    {
        await using var connection = _database.CreateConnection();
        await connection.OpenAsync();

        await using var transaction =
            await connection.BeginTransactionAsync();

        var reservaId = await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO reservas
                (
                    espaco_id,
                    unidade_id,
                    usuario_id,
                    data_reserva,
                    turno,
                    quantidade_convidados,
                    status,
                    regras_aceitas,
                    regras_aceitas_em,
                    observacao,
                    slot_ativo
                )
            VALUES
                (
                    @EspacoId,
                    @UnidadeId,
                    @UsuarioId,
                    @DataReserva,
                    @Turno,
                    @QuantidadeConvidados,
                    @Status,
                    TRUE,
                    CURRENT_TIMESTAMP,
                    @Observacao,
                    1
                )
            RETURNING id;
            """,
            new
            {
                EspacoId = espacoId,
                UnidadeId = unidadeId,
                UsuarioId = usuarioId,
                DataReserva = dataReserva,
                Turno = turno,
                QuantidadeConvidados = quantidadeConvidados,
                Status = status,
                Observacao = observacao
            },
            transaction
        );

        if (convidados.Count > 0)
        {
            await connection.ExecuteAsync(
                """
                INSERT INTO reserva_convidados
                    (reserva_id, nome)
                VALUES
                    (@ReservaId, @Nome);
                """,
                convidados.Select(nome => new
                {
                    ReservaId = reservaId,
                    Nome = nome
                }),
                transaction
            );
        }

        await transaction.CommitAsync();

        return reservaId;
    }

    public async Task<bool> DecidirAsync(
        int reservaId,
        int aprovadorId,
        string status,
        string? observacao)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE reservas
            SET status = @Status,
                aprovado_por = @AprovadorId,
                aprovado_em = CURRENT_TIMESTAMP,
                observacao = COALESCE(@Observacao, observacao),
                slot_ativo = CASE
                    WHEN @Status = 'Rejeitada' THEN NULL
                    ELSE 1
                END
            WHERE id = @ReservaId
              AND status = 'PendenteAprovacao';
            """,
            new
            {
                ReservaId = reservaId,
                AprovadorId = aprovadorId,
                Status = status,
                Observacao = observacao
            }
        );

        return linhas > 0;
    }

    public async Task<bool> CancelarAsync(
        int reservaId,
        int usuarioId)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE reservas
            SET status = 'Cancelada',
                slot_ativo = NULL
            WHERE id = @ReservaId
              AND usuario_id = @UsuarioId
              AND status IN ('Confirmada', 'PendenteAprovacao');
            """,
            new
            {
                ReservaId = reservaId,
                UsuarioId = usuarioId
            }
        );

        return linhas > 0;
    }
}

public class EspacoResumo
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public int Capacidade { get; set; }
    public bool RequerAprovacao { get; set; }
    public int LimiteReservasMes { get; set; }
    public bool Ativo { get; set; }
}

public class ReservaResumo
{
    public int Id { get; set; }
    public int EspacoId { get; set; }
    public string Espaco { get; set; } = string.Empty;
    public int UnidadeId { get; set; }
    public string Unidade { get; set; } = string.Empty;
    public int UsuarioId { get; set; }
    public string Solicitante { get; set; } = string.Empty;
    public DateTime DataReserva { get; set; }
    public string Turno { get; set; } = string.Empty;
    public int QuantidadeConvidados { get; set; }
    public string Status { get; set; } = string.Empty;
    public bool RegrasAceitas { get; set; }
    public DateTime? RegrasAceitasEm { get; set; }
    public int? AprovadoPor { get; set; }
    public string? Aprovador { get; set; }
    public DateTime? AprovadoEm { get; set; }
    public string? Observacao { get; set; }
    public DateTime CriadaEm { get; set; }
}

public class ReservaConvidadoResumo
{
    public int Id { get; set; }
    public int ReservaId { get; set; }
    public string Nome { get; set; } = string.Empty;
}

