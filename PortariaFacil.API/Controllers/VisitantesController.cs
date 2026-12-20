
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class VisitantesController : ControllerBase
{
    private readonly VisitanteService _service;

    public VisitantesController(VisitanteService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "Morador,PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Listar()
    {
        try
        {
            var visitantes = await _service.ListarAsync(User);
            return Ok(visitantes);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpPost]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Criar(
        [FromBody] CriarVisitanteRequest request)
    {
        try
        {
            var id = await _service.CriarAsync(request, User);

            return Ok(new
            {
                mensagem = "Visitante cadastrado com sucesso.",
                visitanteId = id
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpPut("{id:int}/cancelar")]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Cancelar(int id)
    {
        try
        {
            var sucesso = await _service.CancelarAsync(id, User);

            if (!sucesso)
            {
                return NotFound(new
                {
                    mensagem = "Cadastro não encontrado ou não pode mais ser cancelado."
                });
            }

            return Ok(new
            {
                mensagem = "Cadastro cancelado com sucesso."
            });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpPut("{id:int}/entrada")]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> RegistrarEntrada(int id)
    {
        var sucesso = await _service.RegistrarEntradaAsync(
            id,
            User
        );

        if (!sucesso)
        {
            return BadRequest(new
            {
                mensagem = "Não foi possível registrar a entrada. Verifique se o cadastro está aguardando."
            });
        }

        return Ok(new
        {
            mensagem = "Entrada registrada com sucesso."
        });
    }

    [HttpPut("{id:int}/saida")]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> RegistrarSaida(int id)
    {
        var sucesso = await _service.RegistrarSaidaAsync(
            id,
            User
        );

        if (!sucesso)
        {
            return BadRequest(new
            {
                mensagem = "Não foi possível registrar a saída. Verifique se o visitante está dentro do condomínio."
            });
        }

        return Ok(new
        {
            mensagem = "Saída registrada com sucesso."
        });
    }
}
