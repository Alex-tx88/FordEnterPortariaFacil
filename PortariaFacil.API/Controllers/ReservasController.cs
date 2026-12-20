
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReservasController : ControllerBase
{
    private readonly ReservaService _service;

    public ReservasController(ReservaService service)
    {
        _service = service;
    }

    // Lista os espaços disponíveis para reserva.
    [HttpGet("espacos")]
    [Authorize(Roles = "Morador,PortariaSindico")]
    public async Task<IActionResult> ListarEspacos()
    {
        var espacos = await _service.ListarEspacosAsync();
        return Ok(espacos);
    }

    [HttpGet("espacos/administracao")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> ListarTodosEspacos()
    {
        return Ok(await _service.ListarTodosEspacosAsync(User));
    }

    [HttpPost("espacos")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> CriarEspaco(SalvarEspacoRequest request)
    {
        try
        {
            var id = await _service.CriarEspacoAsync(request, User);
            return Created($"/api/Reservas/espacos/{id}", new { id });
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Conflict(new { mensagem = "Já existe um espaço com esse nome." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
    }

    [HttpPut("espacos/{id:int}")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> AtualizarEspaco(int id, SalvarEspacoRequest request)
    {
        try
        {
            var atualizado = await _service.AtualizarEspacoAsync(id, request, User);
            if (!atualizado)
                return NotFound(new { mensagem = "Espaço não encontrado." });

            return Ok(new { mensagem = "Espaço atualizado com sucesso." });
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Conflict(new { mensagem = "Já existe um espaço com esse nome." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
    }

    [HttpGet("disponibilidade")]
    [Authorize(Roles = "Morador")]
    public async Task<IActionResult> ListarTurnosOcupados(
        [FromQuery] int espacoId,
        [FromQuery] DateOnly dataReserva)
    {
        try
        {
            return Ok(await _service.ListarTurnosOcupadosAsync(
                espacoId,
                dataReserva,
                User
            ));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensagem = ex.Message });
        }
    }

    // Lista reservas conforme o perfil do usuário.
    [HttpGet]
    [Authorize(Roles = "Morador,PortariaSindico")]
    public async Task<IActionResult> Listar()
    {
        var reservas = await _service.ListarAsync(User);
        return Ok(reservas);
    }

    // Morador solicita uma reserva.
    [HttpPost]
    [Authorize(Roles = "Morador")]
    public async Task<IActionResult> Criar(
        [FromBody] CriarReservaRequest request)
    {
        var reservaId = await _service.CriarAsync(request, User);

        return Ok(new
        {
            mensagem = "Solicitação de reserva registrada com sucesso.",
            id = reservaId
        });
    }

    // Síndico aprova ou rejeita uma reserva pendente.
    [HttpPut("{id:int}/decisao")]
    [Authorize(Roles = "PortariaSindico")]
    public async Task<IActionResult> Decidir(
        int id,
        [FromBody] DecidirReservaRequest request)
    {
        await _service.DecidirAsync(id, request, User);

        return Ok(new
        {
            mensagem = "Decisão da reserva registrada com sucesso."
        });
    }

    // Morador cancela sua própria reserva.
    [HttpPut("{id:int}/cancelar")]
    [Authorize(Roles = "Morador")]
    public async Task<IActionResult> Cancelar(int id)
    {
        await _service.CancelarAsync(id, User);

        return Ok(new
        {
            mensagem = "Reserva cancelada com sucesso."
        });
    }
}
