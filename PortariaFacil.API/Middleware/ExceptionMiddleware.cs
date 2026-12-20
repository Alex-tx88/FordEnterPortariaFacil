
using Microsoft.AspNetCore.Mvc;

namespace PortariaFacil.API.Middleware;

public sealed class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;

    public ExceptionMiddleware(
        RequestDelegate next,
        ILogger<ExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Erro inesperado ao processar a requisição."
            );

            if (context.Response.HasStarted)
                throw;

            context.Response.Clear();

            var (status, titulo, detalhe) = ex switch
            {
                ArgumentException =>
                    (400, "Requisição inválida", ex.Message),

                UnauthorizedAccessException =>
                    (403, "Acesso negado",
                        "Você não tem permissão para realizar esta operação."),

                KeyNotFoundException =>
                    (404, "Não encontrado", ex.Message),

                InvalidOperationException =>
                    (409, "Conflito", ex.Message),

                _ =>
                    (500, "Erro interno",
                        "Ocorreu um erro inesperado no servidor.")
            };

            context.Response.StatusCode = status;

            await context.Response.WriteAsJsonAsync(
                new ProblemDetails
                {
                    Status = status,
                    Title = titulo,
                    Detail = detalhe,
                    Instance = context.Request.Path
                }
            );
        }
    }
}
