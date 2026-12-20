
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/unidades")]
[Authorize]
public class UnidadesController : ControllerBase
{
    private readonly UnidadeService _service;

    public UnidadesController(UnidadeService service)
    {
        _service = service;
    }

    [AllowAnonymous]
    [HttpGet("ativas")]
    public async Task<IActionResult> ListarAtivasParaCadastro()
    {
        return Ok(await _service.ListarAtivasAsync());
    }

    [HttpGet("minha")]
    [Authorize(Roles = "Morador")]
    public async Task<IActionResult> BuscarMinhaUnidade()
    {
        if (!int.TryParse(User.FindFirst("UnidadeId")?.Value, out var unidadeId))
            return NotFound(new { mensagem = "Sua conta ainda não está vinculada a uma unidade." });

        var unidade = await _service.BuscarPorIdAsync(unidadeId);
        if (unidade == null)
            return NotFound(new { mensagem = "Unidade não encontrada." });

        return Ok(unidade);
    }

    [HttpGet]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Listar()
    {
        return Ok(await _service.ListarAsync());
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Buscar(int id)
    {
        var unidade = await _service.BuscarPorIdAsync(id);

        if (unidade == null)
            return NotFound(new { mensagem = "Unidade não encontrada." });

        return Ok(unidade);
    }

    [HttpPost]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Criar(CriarUnidadeRequest request)
    {
        try
        {
            var id = await _service.CriarAsync(request);

            return CreatedAtAction(
                nameof(Buscar),
                new { id },
                new { id, mensagem = "Unidade cadastrada com sucesso." }
            );
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Conflict(new
            {
                mensagem = "Já existe uma unidade com essa identificação."
            });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Atualizar(
        int id,
        AtualizarUnidadeRequest request)
    {
        try
        {
            var atualizada = await _service.AtualizarAsync(id, request);

            if (!atualizada)
                return NotFound(new { mensagem = "Unidade não encontrada." });

            return Ok(new { mensagem = "Unidade atualizada com sucesso." });
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Conflict(new
            {
                mensagem = "Já existe uma unidade com essa identificação."
            });
        }
    }
}
