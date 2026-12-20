using Dapper;
using PortariaFacil.API.Data;
using PortariaFacil.API.DTOs;

namespace PortariaFacil.API.Repositories;

public sealed class FuncionarioRepository(DatabaseConnection database)
{
    public async Task<IEnumerable<FuncionarioResumo>> ListarAsync()
    {
        await using var connection = database.CreateConnection();
        return await connection.QueryAsync<FuncionarioResumo>("""
            SELECT id AS Id, nome AS Nome, email AS Email, telefone AS Telefone,
                   perfil AS Perfil, ativo AS Ativo
            FROM usuarios WHERE perfil IN ('Portaria', 'Funcionario')
            ORDER BY nome;
            """);
    }

    public async Task<bool> AtualizarAsync(int id, string nome, string email, string? telefone)
    {
        await using var connection = database.CreateConnection();
        var alteradas = await connection.ExecuteAsync("""
            UPDATE usuarios SET nome = @Nome, email = @Email, telefone = @Telefone
            WHERE id = @Id AND perfil IN ('Portaria', 'Funcionario');
            """, new { Id = id, Nome = nome, Email = email, Telefone = telefone }) > 0;
        return alteradas || await connection.ExecuteScalarAsync<bool>("""
            SELECT EXISTS(SELECT 1 FROM usuarios WHERE id = @Id AND perfil IN ('Portaria', 'Funcionario'));
            """, new { Id = id });
    }

    public async Task<bool> DefinirAtivoAsync(int id, bool ativo)
    {
        await using var connection = database.CreateConnection();
        var alteradas = await connection.ExecuteAsync("""
            UPDATE usuarios SET ativo = @Ativo
            WHERE id = @Id AND perfil IN ('Portaria', 'Funcionario');
            """, new { Id = id, Ativo = ativo }) > 0;
        return alteradas || await connection.ExecuteScalarAsync<bool>("""
            SELECT EXISTS(SELECT 1 FROM usuarios WHERE id = @Id AND perfil IN ('Portaria', 'Funcionario'));
            """, new { Id = id });
    }
}
