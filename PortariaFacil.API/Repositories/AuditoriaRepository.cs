
using Dapper;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Repositories;

public class AuditoriaRepository
{
    private readonly DatabaseConnection _database;

    public AuditoriaRepository(DatabaseConnection database)
    {
        _database = database;
    }

    public async Task RegistrarAsync(
        int? usuarioId,
        string acao,
        string modulo,
        int? registroId,
        string? descricao)
    {
        await using var connection = _database.CreateConnection();

        await connection.ExecuteAsync(
            """
            INSERT INTO auditoria
                (usuario_id, acao, modulo, registro_id, descricao)
            VALUES
                (@UsuarioId, @Acao, @Modulo, @RegistroId, @Descricao);
            """,
            new
            {
                UsuarioId = usuarioId,
                Acao = acao,
                Modulo = modulo,
                RegistroId = registroId,
                Descricao = descricao
            }
        );
    }

    public async Task<IEnumerable<AuditoriaResumo>> ListarAsync(
        int? usuarioId = null,
        string? modulo = null,
        int limite = 100)
    {
        await using var connection = _database.CreateConnection();

        return await connection.QueryAsync<AuditoriaResumo>(
            """
            SELECT
                a.id AS Id,
                a.usuario_id AS UsuarioId,
                u.nome AS Usuario,
                a.acao AS Acao,
                a.modulo AS Modulo,
                a.registro_id AS RegistroId,
                a.descricao AS Descricao,
                a.criado_em AS CriadoEm
            FROM auditoria a
            LEFT JOIN usuarios u ON u.id = a.usuario_id
            WHERE (@UsuarioId IS NULL OR a.usuario_id = @UsuarioId)
              AND (@Modulo IS NULL OR a.modulo = @Modulo)
            ORDER BY a.criado_em DESC, a.id DESC
            LIMIT @Limite;
            """,
            new
            {
                UsuarioId = usuarioId,
                Modulo = modulo,
                Limite = Math.Clamp(limite, 1, 500)
            }
        );
    }
}

public class AuditoriaResumo
{
    public long Id { get; set; }
    public int? UsuarioId { get; set; }
    public string? Usuario { get; set; }
    public string Acao { get; set; } = string.Empty;
    public string Modulo { get; set; } = string.Empty;
    public int? RegistroId { get; set; }
    public string? Descricao { get; set; }
    public DateTime CriadoEm { get; set; }
}
