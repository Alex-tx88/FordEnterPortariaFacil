
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class EncomendaRepository
{
    private readonly DatabaseConnection _database;

    public EncomendaRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task<bool> MoradorPertenceUnidadeAsync(
        int moradorId,
        int unidadeId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS(
                SELECT 1
                FROM usuarios
                WHERE id = @MoradorId
                  AND unidade_id = @UnidadeId
                  AND perfil = 'Morador'
                  AND ativo = TRUE
            );
            """,
            new { MoradorId = moradorId, UnidadeId = unidadeId }
        );
    }

    public async Task<int> CriarAsync(
        int unidadeId,
        int destinatarioId,
        int cadastradoPor,
        string transportadora,
        string tipo,
        string? codigoRastreio,
        string? observacao,
        string pinHash,
        string pinEncriptado)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO encomendas
                (
                    unidade_id,
                    destinatario_id,
                    cadastrado_por,
                    transportadora,
                    tipo,
                    codigo_rastreio,
                    observacao,
                    pin_hash,
                    pin_encriptado,
                    status,
                    recebida_em
                )
            VALUES
                (
                    @UnidadeId,
                    @DestinatarioId,
                    @CadastradoPor,
                    @Transportadora,
                    @Tipo,
                    @CodigoRastreio,
                    @Observacao,
                    @PinHash,
                    @PinEncriptado,
                    'Aguardando',
                    CURRENT_TIMESTAMP
                )
            RETURNING id;
            """,
            new
            {
                UnidadeId = unidadeId,
                DestinatarioId = destinatarioId,
                CadastradoPor = cadastradoPor,
                Transportadora = transportadora,
                Tipo = tipo,
                CodigoRastreio = codigoRastreio,
                Observacao = observacao,
                PinHash = pinHash,
                PinEncriptado = pinEncriptado
            }
        );
    }

    public async Task<IEnumerable<EncomendaResumo>> ListarAsync(
        int? unidadeId,
        int? destinatarioId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<EncomendaResumo>(
            """
            SELECT
                e.id AS Id,
                e.unidade_id AS UnidadeId,
                un.identificacao AS Unidade,
                e.destinatario_id AS DestinatarioId,
                dest.nome AS Destinatario,
                dest.telefone AS Telefone,
                e.transportadora AS Transportadora,
                e.tipo AS Tipo,
                e.codigo_rastreio AS CodigoRastreio,
                e.observacao AS Observacao,
                e.status AS Status,
                e.recebida_em AS RecebidaEm,
                e.retirada_em AS RetiradaEm,
                e.retirado_por_nome AS RetiradoPorNome,
                e.retirado_por_vinculo AS RetiradoPorVinculo,
                e.retirada_sem_pin AS RetiradaSemPin
            FROM encomendas e
            INNER JOIN unidades un ON un.id = e.unidade_id
            INNER JOIN usuarios dest ON dest.id = e.destinatario_id
            WHERE (@UnidadeId IS NULL OR e.unidade_id = @UnidadeId)
              AND (@DestinatarioId IS NULL OR e.destinatario_id = @DestinatarioId)
            ORDER BY e.recebida_em DESC;
            """,
            new
            {
                UnidadeId = unidadeId,
                DestinatarioId = destinatarioId
            }
        );
    }

    public async Task<string?> BuscarPinEncriptadoAsync(
        int encomendaId,
        int unidadeId,
        int destinatarioId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QuerySingleOrDefaultAsync<string>(
            """
            SELECT pin_encriptado
            FROM encomendas
            WHERE id = @EncomendaId
              AND unidade_id = @UnidadeId
              AND destinatario_id = @DestinatarioId
              AND status = 'Aguardando';
            """,
            new
            {
                EncomendaId = encomendaId,
                UnidadeId = unidadeId,
                DestinatarioId = destinatarioId
            }
        );
    }

    public async Task<EncomendaPinEstado?> ObterEstadoPinAsync(
        int encomendaId)
    {
        await using var connection = _database.CreateConnection();

        // Libera automaticamente o bloqueio expirado.
        await connection.ExecuteAsync(
            """
            UPDATE encomendas
            SET tentativas_pin = 0,
                bloqueado_ate = NULL
            WHERE id = @Id
              AND status = 'Aguardando'
              AND bloqueado_ate IS NOT NULL
              AND bloqueado_ate <= CURRENT_TIMESTAMP;
            """,
            new { Id = encomendaId }
        );

        return await connection.QuerySingleOrDefaultAsync<EncomendaPinEstado>(
            """
            SELECT
                pin_hash AS PinHash,
                tentativas_pin AS Tentativas,
                bloqueado_ate AS BloqueadoAte,
                (bloqueado_ate > CURRENT_TIMESTAMP) AS Bloqueado
            FROM encomendas
            WHERE id = @Id
              AND status = 'Aguardando';
            """,
            new { Id = encomendaId }
        );
    }

    public async Task<EncomendaPinEstado?> RegistrarTentativaPinInvalidaAsync(
        int encomendaId)
    {
        await using var connection = _database.CreateConnection();

        await connection.ExecuteAsync(
            """
            UPDATE encomendas
            SET tentativas_pin = tentativas_pin + 1,
                bloqueado_ate = CASE
                    WHEN tentativas_pin + 1 >= 5
                    THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes'
                    ELSE NULL
                END
            WHERE id = @Id
              AND status = 'Aguardando'
              AND tentativas_pin < 5
              AND (
                  bloqueado_ate IS NULL
                  OR bloqueado_ate <= CURRENT_TIMESTAMP
              );
            """,
            new { Id = encomendaId }
        );

        return await connection.QuerySingleOrDefaultAsync<EncomendaPinEstado>(
            """
            SELECT
                pin_hash AS PinHash,
                tentativas_pin AS Tentativas,
                bloqueado_ate AS BloqueadoAte,
                (bloqueado_ate > CURRENT_TIMESTAMP) AS Bloqueado
            FROM encomendas
            WHERE id = @Id
              AND status = 'Aguardando';
            """,
            new { Id = encomendaId }
        );
    }

    public async Task<bool> RegistrarRetiradaAsync(
        int encomendaId,
        string nome,
        string vinculo,
        bool semPin)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE encomendas
            SET status = 'Retirada',
                retirada_em = CURRENT_TIMESTAMP,
                retirado_por_nome = @Nome,
                retirado_por_vinculo = @Vinculo,
                retirada_sem_pin = @SemPin,
                tentativas_pin = 0,
                bloqueado_ate = NULL
            WHERE id = @Id
              AND status = 'Aguardando'
              AND (
                  @SemPin = TRUE
                  OR bloqueado_ate IS NULL
                  OR bloqueado_ate <= CURRENT_TIMESTAMP
              );
            """,
            new
            {
                Id = encomendaId,
                Nome = nome,
                Vinculo = vinculo,
                SemPin = semPin
            }
        );

        return linhas > 0;
    }
}

public class EncomendaPinEstado
{
    public string PinHash { get; set; } = string.Empty;
    public int Tentativas { get; set; }
    public DateTime? BloqueadoAte { get; set; }
    public bool Bloqueado { get; set; }
}

public class EncomendaResumo
{
    public int Id { get; set; }
    public int UnidadeId { get; set; }
    public string Unidade { get; set; } = string.Empty;
    public int DestinatarioId { get; set; }
    public string Destinatario { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public string Transportadora { get; set; } = string.Empty;
    public string Tipo { get; set; } = string.Empty;
    public string? CodigoRastreio { get; set; }
    public string? Observacao { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime RecebidaEm { get; set; }
    public DateTime? RetiradaEm { get; set; }
    public string? RetiradoPorNome { get; set; }
    public string? RetiradoPorVinculo { get; set; }
    public bool RetiradaSemPin { get; set; }
}
