
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PortariaFacil.API.Services;

namespace PortariaFacil.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "PortariaSindico")]
public class AuditoriaController : ControllerBase
{
    private readonly AuditoriaService _service;

    public AuditoriaController(AuditoriaService service)
    {
        _service = service;
    }

    // Consulta o histórico de auditoria.
    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] int? usuarioId,
        [FromQuery] string? modulo,
        [FromQuery] int limite = 100)
    {
        var registros = await _service.ListarAsync(
            usuarioId,
            modulo,
            limite
        );

        return Ok(registros);
    }
}
