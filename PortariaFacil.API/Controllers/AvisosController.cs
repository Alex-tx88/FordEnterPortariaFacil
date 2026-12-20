
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/avisos")]
[Authorize]
public class AvisosController : ControllerBase
{
    private readonly AvisoService _service;

    public AvisosController(AvisoService service)
    {
        _service = service;
    }

    // Perfis autenticados podem visualizar avisos ativos.
    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        return Ok(await _service.ListarAtivosAsync());
    }

    // Portaria e Síndico podem publicar avisos.
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    [HttpPost]
    public async Task<IActionResult> Criar(CriarAvisoRequest request)
    {
        try
        {
            var id = await _service.CriarAsync(request, User);

            return Created(
                $"/api/avisos/{id}",
                new
                {
                    id,
                    mensagem = "Aviso cadastrado com sucesso."
                }
            );
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return BadRequest(new
            {
                mensagem = "Usuário responsável não encontrado."
            });
        }
    }

    // Somente o síndico pode editar avisos.
    [Authorize(Roles = "PortariaSindico")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id,
        AtualizarAvisoRequest request)
    {
        var atualizado = await _service.AtualizarAsync(id, request);

        if (!atualizado)
            return NotFound(new { mensagem = "Aviso não encontrado." });

        return Ok(new { mensagem = "Aviso atualizado com sucesso." });
    }

    // Somente o síndico pode desativar avisos.
    [Authorize(Roles = "PortariaSindico")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Desativar(int id)
    {
        var desativado = await _service.DesativarAsync(id);

        if (!desativado)
            return NotFound(new
            {
                mensagem = "Aviso não encontrado ou já desativado."
            });

        return Ok(new { mensagem = "Aviso desativado com sucesso." });
    }
}
