
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class UnidadeRepository
{
    private readonly DatabaseConnection _database;

    public UnidadeRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task<IEnumerable<Unidade>> ListarAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<Unidade>(
            """
            SELECT
                id AS Id,
                identificacao AS Identificacao,
                bloco AS Bloco,
                ativa AS Ativa,
                criado_em AS CriadoEm
            FROM unidades
            ORDER BY identificacao;
            """
        );
    }

    public async Task<IEnumerable<Unidade>> ListarAtivasAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<Unidade>(
            """
            SELECT
                id AS Id,
                identificacao AS Identificacao,
                bloco AS Bloco,
                ativa AS Ativa,
                criado_em AS CriadoEm
            FROM unidades
            WHERE ativa = TRUE
            ORDER BY identificacao;
            """
        );
    }

    public async Task<Unidade?> BuscarPorIdAsync(int id)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QuerySingleOrDefaultAsync<Unidade>(
            """
            SELECT
                id AS Id,
                identificacao AS Identificacao,
                bloco AS Bloco,
                ativa AS Ativa,
                criado_em AS CriadoEm
            FROM unidades
            WHERE id = @Id;
            """,
            new { Id = id }
        );
    }

    public async Task<int> CriarAsync(string identificacao, string? bloco)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO unidades (identificacao, bloco)
            VALUES (@Identificacao, @Bloco)
            RETURNING id;
            """,
            new
            {
                Identificacao = identificacao,
                Bloco = bloco
            }
        );

    }

    public async Task<bool> AtualizarAsync(
        int id,
        string identificacao,
        string? bloco,
        bool ativa)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE unidades
            SET identificacao = @Identificacao,
                bloco = @Bloco,
                ativa = @Ativa
            WHERE id = @Id;
            """,
            new
            {
                Id = id,
                Identificacao = identificacao,
                Bloco = bloco,
                Ativa = ativa
            }
        );

        if (linhas > 0)
            return true;

        return await connection.ExecuteScalarAsync<bool>(
            "SELECT EXISTS(SELECT 1 FROM unidades WHERE id = @Id);",
            new { Id = id }
        );
    }

    public async Task<IEnumerable<MoradorResumo>> ListarMoradoresAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<MoradorResumo>(
            """
            SELECT
                u.id AS Id,
                u.nome AS Nome,
                u.email AS Email,
                u.telefone AS Telefone,
                u.ativo AS Ativo,
                un.id AS UnidadeId,
                un.identificacao AS Unidade,
                un.bloco AS Bloco
            FROM usuarios u
            LEFT JOIN unidades un ON un.id = u.unidade_id
            WHERE u.perfil = 'Morador'
            ORDER BY un.identificacao, u.nome;
            """
        );
    }

    public async Task<IEnumerable<MoradorOperacionalResumo>> ListarMoradoresAtivosAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<MoradorOperacionalResumo>("""
            SELECT id AS Id, nome AS Nome, unidade_id AS UnidadeId
            FROM usuarios
            WHERE perfil = 'Morador' AND ativo = TRUE AND unidade_id IS NOT NULL
            ORDER BY nome;
            """);
    }

    public async Task<bool> AtualizarMoradorAsync(int id, string nome, string? telefone, int unidadeId)
    {
        await using var connection = _database.CreateConnection();
        var linhas = await connection.ExecuteAsync("""
            UPDATE usuarios SET nome = @Nome, telefone = @Telefone, unidade_id = @UnidadeId
            WHERE id = @Id AND perfil = 'Morador'
              AND EXISTS (SELECT 1 FROM unidades WHERE id = @UnidadeId AND ativa = TRUE);
            """, new { Id = id, Nome = nome, Telefone = telefone, UnidadeId = unidadeId });

        if (linhas > 0)
            return true;

        return await connection.ExecuteScalarAsync<bool>("""
            SELECT EXISTS(
                SELECT 1 FROM usuarios u
                INNER JOIN unidades un ON un.id = @UnidadeId AND un.ativa = TRUE
                WHERE u.id = @Id AND u.perfil = 'Morador'
            );
            """, new { Id = id, UnidadeId = unidadeId });
    }

    public async Task<bool> DefinirMoradorAtivoAsync(int id, bool ativo)
    {
        await using var connection = _database.CreateConnection();
        return await connection.ExecuteAsync("UPDATE usuarios SET ativo = @Ativo WHERE id = @Id AND perfil = 'Morador';",
            new { Id = id, Ativo = ativo }) > 0;
    }
}

public class Unidade
{
    public int Id { get; set; }
    public string Identificacao { get; set; } = string.Empty;
    public string? Bloco { get; set; }
    public bool Ativa { get; set; }
    public DateTime CriadoEm { get; set; }
}

public class MoradorResumo
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public bool Ativo { get; set; }
    public int? UnidadeId { get; set; }
    public string? Unidade { get; set; }
    public string? Bloco { get; set; }
}

public sealed class MoradorOperacionalResumo
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public int UnidadeId { get; set; }
}
