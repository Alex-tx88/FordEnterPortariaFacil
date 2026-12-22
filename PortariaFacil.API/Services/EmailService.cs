using System.Net;
using System.Net.Mail;

namespace PortariaFacil.API.Services;

public class EmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task EnviarRecuperacaoAsync(
        string destino,
        string nome,
        string link,
        CancellationToken cancellationToken = default)
    {
        var host = _configuration["Email:Smtp:Host"];
        var usuario = _configuration["Email:Smtp:Username"];
        var senha = _configuration["Email:Smtp:Password"];
        var remetente = _configuration["Email:Smtp:From"] ?? usuario;

        if (string.IsNullOrWhiteSpace(host) ||
            string.IsNullOrWhiteSpace(usuario) ||
            string.IsNullOrWhiteSpace(senha) ||
            string.IsNullOrWhiteSpace(remetente))
        {
            throw new InvalidOperationException("O serviço de e-mail não está configurado no servidor.");
        }

        var timeoutSegundos = int.TryParse(_configuration["Email:Smtp:TimeoutSeconds"], out var configuredTimeout)
            ? Math.Clamp(configuredTimeout, 5, 60)
            : 15;

        var port = int.TryParse(_configuration["Email:Smtp:Port"], out var configuredPort)
            ? configuredPort
            : 587;

        using var mensagem = new MailMessage();
        mensagem.From = new MailAddress(remetente, _configuration["Email:Smtp:FromName"] ?? "PortariaFácil");
        mensagem.To.Add(destino);
        mensagem.Subject = "Redefinição de senha - PortariaFácil";
        mensagem.IsBodyHtml = true;
        mensagem.Body =
            $"<p>Olá, {WebUtility.HtmlEncode(nome)}.</p>" +
            "<p>Recebemos uma solicitação para redefinir sua senha.</p>" +
            $"<p><a href=\"{WebUtility.HtmlEncode(link)}\">Clique aqui para criar uma nova senha</a>.</p>" +
            "<p>O link expira em 30 minutos e só pode ser usado uma vez. Se não solicitou, ignore esta mensagem.</p>";

        using var cliente = new SmtpClient(host, port)
        {
            EnableSsl = !bool.TryParse(_configuration["Email:Smtp:EnableSsl"], out var ssl) || ssl,
            Credentials = new NetworkCredential(usuario, senha),
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = timeoutSegundos * 1000,
        };

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(timeoutSegundos));

        try
        {
            await cliente.SendMailAsync(mensagem, timeoutCts.Token);
        }
        catch (OperationCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "Tempo esgotado ({TimeoutSegundos}s) ao conectar ao servidor SMTP ({Host}:{Port}).", timeoutSegundos, host, port);
            throw new TimeoutException(
                "O serviço de e-mail demorou demais para responder. Tente novamente em alguns instantes.",
                ex);
        }
        catch (SmtpException ex)
        {
            _logger.LogError(ex, "Falha SMTP ({StatusCode}) ao enviar e-mail de recuperação via {Host}:{Port}.", ex.StatusCode, host, port);
            throw new InvalidOperationException(
                "Não foi possível enviar o e-mail de recuperação no momento. Tente novamente em alguns instantes.",
                ex);
        }
    }
}
