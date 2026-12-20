
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EncomendasController : ControllerBase
{
    private readonly EncomendaService _service;

    public EncomendasController(EncomendaService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "Morador,PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Listar()
    {
        try
        {
            var encomendas = await _service.ListarAsync(User);
            return Ok(encomendas);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpPost]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Criar(
        [FromBody] CriarEncomendaRequest request)
    {
        try
        {
            var id = await _service.CriarAsync(request, User);

            return Ok(new
            {
                mensagem = "Encomenda cadastrada com sucesso.",
                encomendaId = id
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
    }

    [HttpGet("{id:int}/pin")]
    [Authorize(Roles = "Morador")]
    public async Task<IActionResult> ConsultarPin(int id)
    {
        var pin = await _service.ConsultarPinAsync(id, User);

        if (pin == null)
        {
            return NotFound(new
            {
                mensagem = "Encomenda não encontrada, não disponível ou não pertence a você."
            });
        }

        return Ok(new { pin });
    }

    [HttpPut("{id:int}/retirada")]
    [Authorize(Roles = "PortariaSindico,Portaria,Funcionario")]
    public async Task<IActionResult> Retirar(
        int id,
        [FromBody] RetirarEncomendaRequest request)
    {
        try
        {
            var sucesso = await _service.RetirarAsync(
                id,
                request,
                User
            );

            if (!sucesso)
            {
                return NotFound(new
                {
                    mensagem = "Encomenda não encontrada ou já retirada."
                });
            }

            return Ok(new
            {
                mensagem = "Retirada registrada com sucesso."
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
    }
}
