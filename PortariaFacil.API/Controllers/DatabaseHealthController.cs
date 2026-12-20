
using Dapper;
using Microsoft.AspNetCore.Mvc;
using PortariaFacil.API.Data;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/health")]
public class DatabaseHealthController : ControllerBase
{
    private readonly DatabaseConnection _database;

    public DatabaseHealthController(DatabaseConnection database)
    {
        _database = database;
    }

    [HttpGet("database")]
    public async Task<IActionResult> CheckDatabase()
    {
        await using var connection = _database.CreateConnection();

        var nomeBanco = await connection.QuerySingleAsync<string>("SELECT current_database();");
        var versao = await connection.QuerySingleAsync<string>("SELECT version();");

        return Ok(new
        {
            status = "Conexão com banco de dados realizada com sucesso!",
            banco = nomeBanco,
            versao,
        });
    }
}
