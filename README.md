# PortariaFácil

## Arquitetura

- Frontend React + Vite: publicar na Vercel. O frontend continua acessando somente a API.
- API ASP.NET Core .NET 10 + Dapper: publicar no Render.
- Banco PostgreSQL: Supabase, usando o Session Pooler com TLS.
- `database/schema.sql` permanece como referência do MySQL original. O schema novo está em `database/schema.postgresql.sql`.

Esta alteração prepara o código e o schema PostgreSQL. Nenhum dado foi copiado do Railway e nenhum serviço externo foi alterado.

## Requisitos locais

- .NET SDK 10.
- Node.js/npm para o frontend.
- Um PostgreSQL de desenvolvimento ou projeto Supabase de teste.

## Configurar o PostgreSQL

No Supabase, abra o SQL Editor e execute `database/schema.postgresql.sql` no banco de destino vazio. O schema cria as tabelas `unidades`, `usuarios`, `avisos`, `espacos`, `encomendas`, `visitantes`, `reservas`, `reserva_convidados`, `auditoria` e `recuperacao_senha`, com chaves e índices.

Configure a API com `ConnectionStrings__DefaultConnection`. Exemplo de formato, sem credenciais reais:

```text
Host=SEU_HOST_SESSION_POOLER;Port=5432;Database=postgres;Username=SEU_USUARIO_POOLER;Password=SUA_SENHA;SSL Mode=Require
```

Use o hostname, usuário e porta mostrados na tela de conexão do Supabase para **Session Pooler**. O backend força TLS e fuso horário UTC mesmo que a string não especifique essas opções. Os campos de data e hora do schema PostgreSQL usam `TIMESTAMP WITH TIME ZONE` para manter os valores UTC produzidos pelo backend; datas de reserva continuam como `DATE`.

## Executar localmente

Na raiz:

```powershell
dotnet restore PortariaFacil.API/PortariaFacil.API.csproj
dotnet run --project PortariaFacil.API/PortariaFacil.API.csproj
```

Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

Configure `frontend/.env.local` com `VITE_API_URL` apontando para a origem da API, sem o sufixo `/api` (por exemplo, a origem local configurada pelo projeto).

## Variáveis de ambiente da API

Defina no ambiente local/Render, sem gravar valores secretos no Git:

- `ConnectionStrings__DefaultConnection`: string do Session Pooler Supabase.
- `Jwt__Key`: chave Base64 de pelo menos 32 bytes; mantenha a chave existente se tokens existentes ainda precisarem ser aceitos.
- `Jwt__Issuer` e `Jwt__Audience`: devem corresponder aos valores usados para emitir tokens.
- `Cors__AllowedOrigins__0`: origem publicada do frontend; adicione outras origens permitidas nos índices seguintes.
- `Setup__AdminBootstrapToken`: segredo aleatório usado pelo cadastro inicial do síndico.
- `DataProtection__KeysPath`: diretório persistente que contém as chaves ASP.NET Data Protection.
- `Email__FrontendUrl` e `Email__Smtp__Host`, `Port`, `Username`, `Password`, `From`, `FromName`, `EnableSsl`: configuração de e-mail para recuperação de senha.

`PortariaFacil.API/appsettings.example.json` contém apenas placeholders. Não coloque senhas, chaves JWT ou tokens reais nele.

## Render e Vercel

No Render, configure um Web Service para este repositório usando o `Dockerfile`. Cadastre as variáveis acima no painel de ambiente e monte um disco persistente em `DataProtection__KeysPath`. Na Vercel, configure `VITE_API_URL` para a origem da API Render e configure `Cors__AllowedOrigins__0` no Render com a origem Vercel. O endpoint `/api/health/database` retorna estado, nome do banco e versão do PostgreSQL; não retorna a connection string.

## Chaves de dados protegidos

O PIN de encomendas tem hash BCrypt e uma cópia protegida por ASP.NET Data Protection. A cópia protegida só pode ser descriptografada com as chaves originais e o mesmo propósito (`PortariaFacil.Encomendas.Pin.v1`). Antes de trocar o backend/armazenamento, preserve uma cópia segura das chaves atuais do Railway e configure o novo serviço para usar o key ring compatível. Se essas chaves não estiverem disponíveis, PINs antigos protegidos podem deixar de ser reveláveis; não há recuperação sem a chave. Não publique nem versiona o key ring.

## Plano para migração de dados (não executado)

1. Fazer backup consistente do MySQL Railway, sem modificar a origem, e validar a restauração em uma instância isolada.
2. Exportar as dez tabelas em ordem de dependência, preservando IDs, hashes BCrypt, tokens, datas em UTC e valores textuais dos estados.
3. Importar no Supabase de teste: `unidades`, `usuarios`, `espacos`, depois tabelas dependentes (`avisos`, `encomendas`, `visitantes`, `reservas`, `auditoria`, `recuperacao_senha`) e `reserva_convidados` após `reservas`.
4. Validar contagens, chaves estrangeiras, IDs, estados, datas, login BCrypt, autorização, recuperação de senha e leitura/descriptografia dos PINs com o key ring original.
5. Ajustar cada sequência identity para o maior ID importado (`setval`/`pg_get_serial_sequence`), validar todos os fluxos da API e ensaiar rollback antes de planejar a troca de tráfego.

Não execute a importação diretamente na produção antes de validar o ensaio e definir janela, backup e rollback. A migração dos registros é uma etapa separada.
