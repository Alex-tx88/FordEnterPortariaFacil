using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public sealed class FuncionarioService(FuncionarioRepository repository)
{
    public Task<IEnumerable<FuncionarioResumo>> ListarAsync() => repository.ListarAsync();

    public Task<bool> AtualizarAsync(int id, AtualizarFuncionarioRequest request)
    {
        ValidarNome(request.Nome);
        return repository.AtualizarAsync(id, request.Nome.Trim(), request.Email.Trim().ToLowerInvariant(),
            string.IsNullOrWhiteSpace(request.Telefone) ? null : request.Telefone.Trim());
    }

    public Task<bool> DefinirAtivoAsync(int id, bool ativo) => repository.DefinirAtivoAsync(id, ativo);

    private static void ValidarNome(string nome)
    {
        if (string.IsNullOrWhiteSpace(nome) || nome.Trim().Length < 3)
            throw new ArgumentException("Informe um nome com pelo menos 3 caracteres.");
    }
}
