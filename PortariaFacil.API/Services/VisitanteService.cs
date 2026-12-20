
using System.Security.Claims;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class VisitanteService
{
    private readonly VisitanteRepository _repository;
    private readonly AuditoriaService _auditoria;

    public VisitanteService(
        VisitanteRepository repository,
        AuditoriaService auditoria)
    {
        _repository = repository;
        _auditoria = auditoria;
    }

    public async Task<int> CriarAsync(
        CriarVisitanteRequest request,
        ClaimsPrincipal usuario)
    {
        var cadastradoPor = ObterUsuarioId(usuario);

        int unidadeId;

        if (EhOperador(usuario))
        {
            if (!request.UnidadeId.HasValue ||
                request.UnidadeId.Value <= 0)
            {
                throw new ArgumentException(
                    "Informe uma unidade válida."
                );
            }

            unidadeId = request.UnidadeId.Value;
        }
        else
        {
            throw new UnauthorizedAccessException();
        }

        if (!await _repository.UnidadeExisteAsync(unidadeId))
        {
            throw new ArgumentException(
                "A unidade informada não existe."
            );
        }

        var visitanteId = await _repository.CriarAsync(
            unidadeId,
            cadastradoPor,
            request.Nome.Trim(),
            request.Documento?.Trim(),
            request.Tipo,
            request.Observacao?.Trim()
        );

        await _auditoria.RegistrarAsync(
            cadastradoPor,
            "CADASTRO",
            "VISITANTES",
            visitanteId,
            $"Visitante: {request.Nome.Trim()} | Unidade: {unidadeId} | Tipo: {request.Tipo}"
        );

        return visitanteId;
    }

    public async Task<IEnumerable<VisitanteResumo>> ListarAsync(
        ClaimsPrincipal usuario)
    {
        if (EhOperador(usuario))
            return await _repository.ListarAsync(null);

        if (usuario.IsInRole("Morador"))
        {
            var unidadeClaim = usuario.FindFirstValue("UnidadeId");
            if (!int.TryParse(unidadeClaim, out var unidadeId))
                throw new UnauthorizedAccessException();

            return await _repository.ListarAsync(unidadeId);
        }

        throw new UnauthorizedAccessException();
    }

    public async Task<bool> CancelarAsync(
        int visitanteId,
        ClaimsPrincipal usuario)
    {
        if (!usuario.IsInRole("Morador"))
            throw new UnauthorizedAccessException();

        var usuarioId = ObterUsuarioId(usuario);

        var sucesso = await _repository.CancelarAsync(
            visitanteId,
            usuarioId
        );

        if (!sucesso)
            return false;

        await _auditoria.RegistrarAsync(
            usuarioId,
            "CANCELAMENTO",
            "VISITANTES",
            visitanteId,
            "Cadastro de visitante cancelado pela equipe do condomínio."
        );

        return true;
    }

    public async Task<bool> RegistrarEntradaAsync(
        int visitanteId,
        ClaimsPrincipal usuario)
    {
        if (!EhOperador(usuario))
            throw new UnauthorizedAccessException();

        var usuarioId = ObterUsuarioId(usuario);

        var sucesso = await _repository.RegistrarEntradaAsync(
            visitanteId
        );

        if (!sucesso)
            return false;

        await _auditoria.RegistrarAsync(
            usuarioId,
            "ENTRADA",
            "VISITANTES",
            visitanteId,
            "Entrada de visitante registrada pela portaria."
        );

        return true;
    }

    public async Task<bool> RegistrarSaidaAsync(
        int visitanteId,
        ClaimsPrincipal usuario)
    {
        if (!EhOperador(usuario))
            throw new UnauthorizedAccessException();

        var usuarioId = ObterUsuarioId(usuario);

        var sucesso = await _repository.RegistrarSaidaAsync(
            visitanteId
        );

        if (!sucesso)
            return false;

        await _auditoria.RegistrarAsync(
            usuarioId,
            "SAIDA",
            "VISITANTES",
            visitanteId,
            "Saída de visitante registrada pela portaria."
        );

        return true;
    }

    private static int ObterUsuarioId(ClaimsPrincipal usuario)
    {
        var usuarioId = usuario.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(usuarioId, out var id))
            throw new UnauthorizedAccessException();

        return id;
    }

    private static bool EhOperador(ClaimsPrincipal usuario)
    {
        return usuario.IsInRole("PortariaSindico") ||
               usuario.IsInRole("Portaria") ||
               usuario.IsInRole("Funcionario");
    }
}
