
using System.Security.Claims;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class AvisoService
{
    private readonly AvisoRepository _repository;

    public AvisoService(AvisoRepository repository)
    {
        _repository = repository;
    }

    public Task<IEnumerable<Aviso>> ListarAtivosAsync()
    {
        return _repository.ListarAtivosAsync();
    }

    public async Task<int> CriarAsync(
        CriarAvisoRequest request,
        ClaimsPrincipal usuario)
    {
        if (!usuario.IsInRole("PortariaSindico") &&
            !usuario.IsInRole("Portaria") &&
            !usuario.IsInRole("Funcionario"))
        {
            throw new UnauthorizedAccessException();
        }

        var usuarioId = usuario.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(usuarioId, out var id))
            throw new UnauthorizedAccessException(
                "Não foi possível identificar o usuário."
            );

        return await _repository.CriarAsync(
            request.Titulo.Trim(),
            request.Mensagem.Trim(),
            id
        );
    }

    public async Task<bool> AtualizarAsync(
        int id,
        AtualizarAvisoRequest request)
    {
        var aviso = await _repository.BuscarPorIdAsync(id);

        if (aviso == null)
            return false;

        return await _repository.AtualizarAsync(
            id,
            request.Titulo.Trim(),
            request.Mensagem.Trim(),
            request.Ativo
        );
    }

    public async Task<bool> DesativarAsync(int id)
    {
        var aviso = await _repository.BuscarPorIdAsync(id);

        if (aviso == null || !aviso.Ativo)
            return false;

        return await _repository.DesativarAsync(id);
    }
}
