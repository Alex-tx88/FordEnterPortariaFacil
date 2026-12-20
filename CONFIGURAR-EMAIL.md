# Configurar envio de recuperação de senha

A recuperação usa SMTP. As credenciais devem ficar no User Secrets (não coloque senha no appsettings nem no Git).

## 1. Criar a tabela

No MySQL Workbench, abra e execute `database/recuperacao-senha.sql`.

## 2. Configurar Gmail SMTP (exemplo)

Na conta Gmail remetente, ative a verificação em duas etapas e gere uma **senha de app**. Use essa senha de app, não a senha normal do Gmail.

No PowerShell, dentro de `PortariaFacil.API`, execute (substitua pelos dados reais):

```powershell
dotnet user-secrets set "Email:Smtp:Host" "smtp.gmail.com"
dotnet user-secrets set "Email:Smtp:Port" "587"
dotnet user-secrets set "Email:Smtp:Username" "seuemail@gmail.com"
dotnet user-secrets set "Email:Smtp:Password" "SENHA_DE_APP"
dotnet user-secrets set "Email:Smtp:From" "seuemail@gmail.com"
dotnet user-secrets set "Email:Smtp:FromName" "PortariaFácil"
dotnet user-secrets set "Email:Smtp:EnableSsl" "true"
dotnet user-secrets set "Email:FrontendUrl" "http://localhost:5173"
```

Não envie sua senha de app no chat e não a coloque no código. Para produção, altere `Email:FrontendUrl` para o endereço HTTPS público do frontend. O link expira em 30 minutos e só pode ser usado uma vez.

## 3. Compilar e iniciar

```powershell
cd .\PortariaFacil.API
dotnet build
dotnet run --no-launch-profile
```

O frontend chama `POST /api/auth/esqueci-senha` e `POST /api/auth/redefinir-senha`. Se o SMTP não estiver configurado, o backend retorna indisponibilidade do serviço e não finge que o e-mail foi enviado.
