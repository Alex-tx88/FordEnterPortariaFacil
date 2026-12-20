
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class AvisoRepository
{
    private readonly DatabaseConnection _database;

    public AvisoRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task<IEnumerable<Aviso>> ListarAtivosAsync()
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<Aviso>(
            """
            SELECT
                a.id AS Id,
                a.titulo AS Titulo,
                a.mensagem AS Mensagem,
                a.ativo AS Ativo,
                a.publicado_em AS PublicadoEm,
                u.nome AS Autor
            FROM avisos a
            INNER JOIN usuarios u ON u.id = a.usuario_id
            WHERE a.ativo = TRUE
            ORDER BY a.publicado_em DESC;
            """
        );
    }

    public async Task<Aviso?> BuscarPorIdAsync(int id)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QuerySingleOrDefaultAsync<Aviso>(
            """
            SELECT
                id AS Id,
                titulo AS Titulo,
                mensagem AS Mensagem,
                ativo AS Ativo,
                publicado_em AS PublicadoEm
            FROM avisos
            WHERE id = @Id;
            """,
            new { Id = id }
        );
    }

    public async Task<int> CriarAsync(
        string titulo,
        string mensagem,
        int usuarioId)
    {
        await using var connection = _database.CreateConnection();

        return await connection.ExecuteScalarAsync<int>(
            """
            INSERT INTO avisos
                (titulo, mensagem, usuario_id, ativo)
            VALUES
                (@Titulo, @Mensagem, @UsuarioId, TRUE)
            RETURNING id;
            """,
            new
            {
                Titulo = titulo,
                Mensagem = mensagem,
                UsuarioId = usuarioId
            }
        );
    }

    public async Task<bool> AtualizarAsync(
        int id,
        string titulo,
        string mensagem,
        bool ativo)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE avisos
            SET titulo = @Titulo,
                mensagem = @Mensagem,
                ativo = @Ativo,
                atualizado_em = CURRENT_TIMESTAMP
            WHERE id = @Id;
            """,
            new { Id = id, Titulo = titulo, Mensagem = mensagem, Ativo = ativo }
        );

        if (linhas > 0)
            return true;

        return await connection.ExecuteScalarAsync<bool>(
            "SELECT EXISTS(SELECT 1 FROM avisos WHERE id = @Id);",
            new { Id = id }
        );
    }

    public async Task<bool> DesativarAsync(int id)
    {
        await using var connection = _database.CreateConnection();

        var linhas = await connection.ExecuteAsync(
            """
            UPDATE avisos
            SET ativo = FALSE,
                atualizado_em = CURRENT_TIMESTAMP
            WHERE id = @Id AND ativo = TRUE;
            """,
            new { Id = id }
        );

        return linhas > 0;
    }
}

public class Aviso
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Mensagem { get; set; } = string.Empty;
    public bool Ativo { get; set; }
    public DateTime PublicadoEm { get; set; }
    public string? Autor { get; set; }
}
