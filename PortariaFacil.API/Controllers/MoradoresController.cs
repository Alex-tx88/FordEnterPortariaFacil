
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PortariaFacil.API.Services;
using System.ComponentModel.DataAnnotations;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/moradores")]
[Authorize]
public class MoradoresController : ControllerBase
{
    private readonly UnidadeService _service;

    public MoradoresController(UnidadeService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Listar()
    {
        var moradores = await _service.ListarMoradoresAsync();

        return Ok(moradores);
    }

    [HttpGet("ativos")]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> ListarAtivosParaOperacao()
    {
        return Ok(await _service.ListarMoradoresAtivosAsync());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Atualizar(int id, AtualizarMoradorRequest request)
    {
        var atualizado = await _service.AtualizarMoradorAsync(id, request.Nome, request.Telefone, request.UnidadeId);
        return atualizado ? Ok(new { mensagem = "Dados do morador atualizados com sucesso." }) : NotFound(new { mensagem = "Morador ou unidade ativa não encontrados." });
    }

    [HttpPatch("{id:int}/desativar")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Desativar(int id)
    {
        return await _service.DefinirMoradorAtivoAsync(id, false)
            ? Ok(new { mensagem = "Conta desativada com sucesso." })
            : NotFound(new { mensagem = "Morador não encontrado." });
    }

    public sealed class AtualizarMoradorRequest
    {
        [Required, MinLength(3), MaxLength(120)] public string Nome { get; set; } = string.Empty;
        [MaxLength(20)] public string? Telefone { get; set; }
        [Range(1, int.MaxValue)] public int UnidadeId { get; set; }
    }
}
