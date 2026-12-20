using System.Net;
using System.Net.Mail;

namespace PortariaFacil.API.Services;

public class EmailService
{
    private readonly IConfiguration _configuration;
    public EmailService(IConfiguration configuration) => _configuration = configuration;
    public async Task EnviarRecuperacaoAsync(string destino, string nome, string link)
    {
        var host = _configuration["Email:Smtp:Host"];
        var usuario = _configuration["Email:Smtp:Username"];
        var senha = _configuration["Email:Smtp:Password"];
        var remetente = _configuration["Email:Smtp:From"] ?? usuario;
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(usuario) || string.IsNullOrWhiteSpace(senha) || string.IsNullOrWhiteSpace(remetente))
            throw new InvalidOperationException("O serviço de e-mail não está configurado no servidor.");
        using var mensagem = new MailMessage();
        mensagem.From = new MailAddress(remetente, _configuration["Email:Smtp:FromName"] ?? "PortariaFácil");
        mensagem.To.Add(destino);
        mensagem.Subject = "Redefinição de senha - PortariaFácil";
        mensagem.IsBodyHtml = true;
        mensagem.Body = $"<p>Olá, {WebUtility.HtmlEncode(nome)}.</p><p>Recebemos uma solicitação para redefinir sua senha.</p><p><a href=\"{WebUtility.HtmlEncode(link)}\">Clique aqui para criar uma nova senha</a>.</p><p>O link expira em 30 minutos e só pode ser usado uma vez. Se não solicitou, ignore esta mensagem.</p>";
        using var cliente = new SmtpClient(host, int.TryParse(_configuration["Email:Smtp:Port"], out var port) ? port : 587)
        { EnableSsl = !bool.TryParse(_configuration["Email:Smtp:EnableSsl"], out var ssl) || ssl, Credentials = new NetworkCredential(usuario, senha), DeliveryMethod = SmtpDeliveryMethod.Network };
        await cliente.SendMailAsync(mensagem);
    }
}
