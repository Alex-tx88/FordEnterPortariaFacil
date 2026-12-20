
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using PortariaFacil.API.DTOs;
using PortariaFacil.API.Repositories;

namespace PortariaFacil.API.Services;

public class EncomendaService
{
    private readonly EncomendaRepository _repository;
    private readonly IDataProtector _protector;
    private readonly AuditoriaService _auditoria;

    public EncomendaService(
        EncomendaRepository repository,
        IDataProtectionProvider protectionProvider,
        AuditoriaService auditoria)
    {
        _repository = repository;
        _auditoria = auditoria;

        _protector = protectionProvider.CreateProtector(
            "PortariaFacil.Encomendas.Pin.v1"
        );
    }

    public async Task<int> CriarAsync(
        CriarEncomendaRequest request,
        ClaimsPrincipal usuario)
    {
        if (!EhOperador(usuario))
            throw new UnauthorizedAccessException();

        var usuarioId = ObterUsuarioId(usuario);

        if (!await _repository.MoradorPertenceUnidadeAsync(
            request.DestinatarioId,
            request.UnidadeId))
        {
            throw new ArgumentException(
                "O destinatário não pertence à unidade informada."
            );
        }

        var pin = RandomNumberGenerator.GetInt32(1000, 10000)
            .ToString();

        var pinHash = BCrypt.Net.BCrypt.HashPassword(pin);
        var pinEncriptado = _protector.Protect(pin);

        var encomendaId = await _repository.CriarAsync(
            request.UnidadeId,
            request.DestinatarioId,
            usuarioId,
            request.Transportadora.Trim(),
            request.Tipo.Trim(),
            request.CodigoRastreio?.Trim(),
            request.Observacao?.Trim(),
            pinHash,
            pinEncriptado
        );

        await _auditoria.RegistrarAsync(
            usuarioId,
            "CADASTRO",
            "ENCOMENDAS",
            encomendaId,
            $"Encomenda cadastrada. Transportadora: {request.Transportadora.Trim()}. Destinatário: {request.DestinatarioId}. Unidade: {request.UnidadeId}."
        );

        return encomendaId;
    }

    public async Task<IEnumerable<EncomendaResumo>> ListarAsync(
        ClaimsPrincipal usuario)
    {
        if (EhOperador(usuario))
            return await _repository.ListarAsync(null, null);

        if (!usuario.IsInRole("Morador"))
            throw new UnauthorizedAccessException();

        var unidadeId = usuario.FindFirstValue("UnidadeId");
        var usuarioId = usuario.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(unidadeId, out var idUnidade) ||
            !int.TryParse(usuarioId, out var idUsuario))
        {
            throw new UnauthorizedAccessException();
        }

        return await _repository.ListarAsync(
            idUnidade,
            idUsuario
        );
    }

    public async Task<string?> ConsultarPinAsync(
        int encomendaId,
        ClaimsPrincipal usuario)
    {
        if (!usuario.IsInRole("Morador"))
            throw new UnauthorizedAccessException();

        var unidadeId = usuario.FindFirstValue("UnidadeId");
        var usuarioId = usuario.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(unidadeId, out var idUnidade) ||
            !int.TryParse(usuarioId, out var idUsuario))
        {
            throw new UnauthorizedAccessException();
        }

        var pinEncriptado =
            await _repository.BuscarPinEncriptadoAsync(
                encomendaId,
                idUnidade,
                idUsuario
            );

        if (pinEncriptado == null)
            return null;

        return _protector.Unprotect(pinEncriptado);
    }

    public async Task<bool> RetirarAsync(
        int encomendaId,
        RetirarEncomendaRequest request,
        ClaimsPrincipal usuario)
    {
        if (!EhOperador(usuario))
            throw new UnauthorizedAccessException();

        var funcionarioId = ObterUsuarioId(usuario);

        if (request.RetiradaSemPin)
        {
            if (request.Pin.HasValue)
            {
                throw new ArgumentException(
                    "Não informe PIN na retirada presencial sem PIN."
                );
            }

            if (string.IsNullOrWhiteSpace(
                request.MotivoRetiradaSemPin))
            {
                throw new ArgumentException(
                    "Informe o motivo da retirada sem PIN."
                );
            }
        }
        
else
{
    if (!string.IsNullOrWhiteSpace(
        request.MotivoRetiradaSemPin))
    {
        throw new ArgumentException(
            "O motivo especial só deve ser informado na retirada sem PIN."
        );
    }

    if (!request.Pin.HasValue)
    {
        throw new ArgumentException(
            "O PIN é obrigatório para confirmar a retirada."
        );
    }

    var estado = await _repository.ObterEstadoPinAsync(
        encomendaId
    );

    if (estado == null)
    {
        throw new ArgumentException(
            "Encomenda não encontrada ou indisponível."
        );
    }

    if (estado.Bloqueado)
    {
        throw new ArgumentException(
            "Validação bloqueada. Aguarde 15 minutos antes de tentar novamente."
        );
    }

    if (!BCrypt.Net.BCrypt.Verify(
        request.Pin.Value.ToString(),
        estado.PinHash))
    {
        var resultado =
            await _repository.RegistrarTentativaPinInvalidaAsync(
                encomendaId
            );

        if (resultado?.Bloqueado == true)
        {
            await _auditoria.RegistrarAsync(
                funcionarioId,
                "BLOQUEIO_PIN",
                "ENCOMENDAS",
                encomendaId,
                "Encomenda bloqueada após cinco tentativas incorretas de PIN."
            );

            throw new ArgumentException(
                "Limite de cinco tentativas atingido. Aguarde 15 minutos."
            );
        }

        var tentativas = resultado?.Tentativas ?? 0;
        var restantes = Math.Max(0, 5 - tentativas);

        throw new ArgumentException(
            $"PIN inválido. Tentativas restantes: {restantes}."
        );
    }
}


        var sucesso = await _repository.RegistrarRetiradaAsync(
            encomendaId,
            request.RetiradoPorNome.Trim(),
            request.RetiradoPorVinculo.Trim(),
            request.RetiradaSemPin
        );

        if (!sucesso)
            return false;

        var descricao = request.RetiradaSemPin
            ? $"Retirada sem PIN. Retirado por: {request.RetiradoPorNome.Trim()}. Vínculo: {request.RetiradoPorVinculo.Trim()}. Motivo: {request.MotivoRetiradaSemPin!.Trim()}."
            : $"Retirada confirmada com PIN. Retirado por: {request.RetiradoPorNome.Trim()}. Vínculo: {request.RetiradoPorVinculo.Trim()}.";

        await _auditoria.RegistrarAsync(
            funcionarioId,
            request.RetiradaSemPin
                ? "RETIRADA_SEM_PIN"
                : "RETIRADA_COM_PIN",
            "ENCOMENDAS",
            encomendaId,
            descricao
        );

        return true;
    }

    private static int ObterUsuarioId(ClaimsPrincipal usuario)
    {
        var valor = usuario.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(valor, out var usuarioId))
            throw new UnauthorizedAccessException(
                "Identificação do usuário inválida."
            );

        return usuarioId;
    }

    private static bool EhOperador(ClaimsPrincipal usuario)
    {
        return usuario.IsInRole("PortariaSindico") ||
               usuario.IsInRole("Portaria") ||
               usuario.IsInRole("Funcionario");
    }
}
