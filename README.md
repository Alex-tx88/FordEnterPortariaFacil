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
- `DataProtection__LegacyKeyXmlBase64`: Base64 do XML da chave antiga do Railway. Configure somente como segredo no ambiente do Render. Depois de confirmar a importacao na tabela `data_protection_keys`, a variavel pode ser removida do ambiente.
- `Email__FrontendUrl` e `Email__Smtp__Host`, `Port`, `Username`, `Password`, `From`, `FromName`, `EnableSsl`: configuração de e-mail para recuperação de senha.

`PortariaFacil.API/appsettings.example.json` contém apenas placeholders. Não coloque senhas, chaves JWT ou tokens reais nele.

## Render e Vercel

No Render, configure o Web Service com `ConnectionStrings__DefaultConnection` apontando para o Supabase e defina `DataProtection__LegacyKeyXmlBase64` com o XML antigo em Base64. O key ring fica em `public.data_protection_keys`, portanto nao depende de disco persistente. A tabela precisa existir antes de iniciar a API; aplique a definicao incluida em `database/schema.postgresql.sql`. Restrinja a tabela a role da API e nao registre nem compartilhe o conteudo das chaves.

## Chaves de dados protegidos

O PIN de encomendas tem hash BCrypt para validacao e uma copia protegida por ASP.NET Data Protection para consulta pelo morador. O key ring e persistido em `public.data_protection_keys` no PostgreSQL. A chave antiga do Railway e adicionada de forma idempotente a partir de `DataProtection__LegacyKeyXmlBase64`; mantenha o mesmo ApplicationName (`PortariaFacil`) e purpose (`PortariaFacil.Encomendas.Pin.v1`). A tabela contem material criptografico sensivel e deve ter acesso restrito a API. Sem a chave antiga, PINs existentes nao podem ser revelados, embora o hash continue permitindo validar o PIN informado na portaria.

## Plano para migração de dados (não executado)

1. Fazer backup consistente do MySQL Railway, sem modificar a origem, e validar a restauração em uma instância isolada.
2. Exportar as dez tabelas em ordem de dependência, preservando IDs, hashes BCrypt, tokens, datas em UTC e valores textuais dos estados.
3. Importar no Supabase de teste: `unidades`, `usuarios`, `espacos`, depois tabelas dependentes (`avisos`, `encomendas`, `visitantes`, `reservas`, `auditoria`, `recuperacao_senha`) e `reserva_convidados` após `reservas`.
4. Validar contagens, chaves estrangeiras, IDs, estados, datas, login BCrypt, autorização, recuperação de senha e leitura/descriptografia dos PINs com o key ring original.
5. Ajustar cada sequência identity para o maior ID importado (`setval`/`pg_get_serial_sequence`), validar todos os fluxos da API e ensaiar rollback antes de planejar a troca de tráfego.

Não execute a importação diretamente na produção antes de validar o ensaio e definir janela, backup e rollback. A migração dos registros é uma etapa separada.
