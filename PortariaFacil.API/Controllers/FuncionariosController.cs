using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/funcionarios")]
[Authorize(Roles = "PortariaSindico")]
public sealed class FuncionariosController(FuncionarioService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar() => Ok(await service.ListarAsync());

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, AtualizarFuncionarioRequest request)
    {
        try
        {
            if (!await service.AtualizarAsync(id, request)) return NotFound(new { mensagem = "Funcionário não encontrado." });
            return Ok(new { mensagem = "Funcionário atualizado com sucesso." });
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation) { return Conflict(new { mensagem = "Este e-mail já está cadastrado." }); }
    }

    [HttpPatch("{id:int}/ativo")]
    public async Task<IActionResult> DefinirAtivo(int id, [FromBody] DefinirAtivoRequest request)
    {
        if (!await service.DefinirAtivoAsync(id, request.Ativo)) return NotFound(new { mensagem = "Funcionário não encontrado." });
        return Ok(new { mensagem = request.Ativo ? "Funcionário reativado com sucesso." : "Funcionário desativado com sucesso." });
    }

    public sealed class DefinirAtivoRequest { public bool Ativo { get; set; } }
}
