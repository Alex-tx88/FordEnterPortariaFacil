
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class AuditoriaService
{
    private readonly AuditoriaRepository _repository;

    public AuditoriaService(AuditoriaRepository repository)
    {
        _repository = repository;
    }

    public async Task RegistrarAsync(
        int? usuarioId,
        string acao,
        string modulo,
        int? registroId,
        string? descricao)
    {
        if (string.IsNullOrWhiteSpace(acao))
            throw new ArgumentException("A ação é obrigatória.");

        if (string.IsNullOrWhiteSpace(modulo))
            throw new ArgumentException("O módulo é obrigatório.");

        await _repository.RegistrarAsync(
            usuarioId,
            acao.Trim().ToUpperInvariant(),
            modulo.Trim().ToUpperInvariant(),
            registroId,
            descricao?.Trim()
        );
    }

    public async Task<IEnumerable<AuditoriaResumo>> ListarAsync(
        int? usuarioId = null,
        string? modulo = null,
        int limite = 100)
    {
        if (usuarioId.HasValue && usuarioId.Value <= 0)
            throw new ArgumentException("Usuário inválido.");

        if (modulo is { Length: > 60 })
            throw new ArgumentException("Nome do módulo muito longo.");

        return await _repository.ListarAsync(
            usuarioId,
            string.IsNullOrWhiteSpace(modulo)
                ? null
                : modulo.Trim().ToUpperInvariant(),
            limite
        );
    }
}
