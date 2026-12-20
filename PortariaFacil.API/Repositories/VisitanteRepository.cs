
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class VisitanteRepository
{
    private readonly DatabaseConnection _database;

    public VisitanteRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task<int> CriarAsync(
        int unidadeId,
        int cadastradoPor,
        string nome,
        string? documento,
        string tipo,
        string? observacao)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO visitantes
                (
                    unidade_id,
                    cadastrado_por,
                    nome,
                    documento,
                    tipo,
                    observacao,
                    status,
                    criado_em
                )
            VALUES
                (
                    @UnidadeId,
                    @CadastradoPor,
                    @Nome,
                    @Documento,
                    @Tipo,
                    @Observacao,
                    'Aguardando',
                    CURRENT_TIMESTAMP
                )
            RETURNING id;
            """,
            new
            {
                UnidadeId = unidadeId,
                CadastradoPor = cadastradoPor,
                Nome = nome,
                Documento = documento,
                Tipo = tipo,
                Observacao = observacao
            }
        );
    }

    public async Task<IEnumerable<VisitanteResumo>> ListarAsync(
        int? unidadeId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<VisitanteResumo>(
            """
            SELECT
                v.id AS Id,
                v.unidade_id AS UnidadeId,
                un.identificacao AS Unidade,
                v.cadastrado_por AS CadastradoPor,
                u.nome AS CadastradoPorNome,
                v.nome AS Nome,
                v.documento AS Documento,
                v.tipo AS Tipo,
                v.observacao AS Observacao,
                v.status AS Status,
                v.entrada_em AS EntradaEm,
                v.saida_em AS SaidaEm,
                v.criado_em AS CriadoEm
            FROM visitantes v
            INNER JOIN unidades un ON un.id = v.unidade_id
            INNER JOIN usuarios u ON u.id = v.cadastrado_por
            WHERE (@UnidadeId IS NULL OR v.unidade_id = @UnidadeId)
            ORDER BY v.criado_em DESC;
            """,
            new { UnidadeId = unidadeId }
        );
    }

    public async Task<bool> UnidadeExisteAsync(int unidadeId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<bool>(
            """
            SELECT EXISTS(
                SELECT 1
                FROM unidades
                WHERE id = @UnidadeId
            );
            """,
            new { UnidadeId = unidadeId }
        );
    }

    public async Task<bool> CancelarAsync(
        int visitanteId,
        int usuarioId)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE visitantes
            SET status = 'Cancelado'
            WHERE id = @VisitanteId
              AND cadastrado_por = @UsuarioId
              AND status = 'Aguardando';
            """,
            new
            {
                VisitanteId = visitanteId,
                UsuarioId = usuarioId
            }
        );

        return linhas > 0;
    }

    public async Task<bool> RegistrarEntradaAsync(int visitanteId)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE visitantes
            SET status = 'Dentro',
                entrada_em = CURRENT_TIMESTAMP
            WHERE id = @VisitanteId
              AND status = 'Aguardando'
              AND entrada_em IS NULL;
            """,
            new { VisitanteId = visitanteId }
        );

        return linhas > 0;
    }

    public async Task<bool> RegistrarSaidaAsync(int visitanteId)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE visitantes
            SET status = 'Finalizado',
                saida_em = CURRENT_TIMESTAMP
            WHERE id = @VisitanteId
              AND status = 'Dentro'
              AND entrada_em IS NOT NULL
              AND saida_em IS NULL;
            """,
            new { VisitanteId = visitanteId }
        );

        return linhas > 0;
    }
}

public class VisitanteResumo
{
    public int Id { get; set; }
    public int UnidadeId { get; set; }
    public string Unidade { get; set; } = string.Empty;
    public int CadastradoPor { get; set; }
    public string CadastradoPorNome { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string? Documento { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string? Observacao { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? EntradaEm { get; set; }
    public DateTime? SaidaEm { get; set; }
    public DateTime CriadoEm { get; set; }
}

