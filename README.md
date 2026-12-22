# PortariaFácil

Sistema web de apoio à administração de pequenos condomínios, com recursos para gestão de unidades, moradores, avisos, encomendas, visitantes, reservas de espaços e auditoria.

O projeto foi desenvolvido com uma API REST em ASP.NET Core e uma interface web em React. A API centraliza as regras de negócio, autentica os usuários por JWT e persiste os dados em PostgreSQL.

## 1. Descrição do projeto

O **PortariaFácil** tem como objetivo organizar rotinas comuns de uma portaria e da administração condominial em uma única aplicação. O sistema permite que os perfis de administração/síndico, funcionário e morador acessem funcionalidades de acordo com suas permissões.

Entre os recursos disponíveis estão o gerenciamento de unidades e moradores, publicação de avisos, controle de encomendas, registro de visitantes, reservas de espaços e consulta de registros de auditoria.

A aplicação foi estruturada para atender a uma instalação de pequeno condomínio, sem depender de uma arquitetura SaaS multi-tenant.

## 2. Tecnologias utilizadas

### Backend
- **Linguagem:** C#
- **Framework:** ASP.NET Core Web API (.NET 10)
- **Acesso a dados:** Dapper
- **Driver PostgreSQL:** Npgsql
- **Banco de dados:** PostgreSQL
- **Autenticação:** JWT (JSON Web Token)
- **Proteção de dados:** ASP.NET Core Data Protection
- **Documentação e testes da API:** Swagger / OpenAPI

### Frontend
- **Biblioteca:** React
- **Ferramenta de build e desenvolvimento:** Vite
- **Linguagem:** JavaScript
- **Estilização:** CSS

### Hospedagem da versão de migração
- **API:** Render
- **Banco de dados:** Supabase PostgreSQL
- **Frontend:** Vercel

> A hospedagem pode variar conforme o ambiente. As credenciais e strings de conexão não devem ser versionadas no repositório.

## 3. Estrutura do projeto

A estrutura principal é organizada da seguinte forma:

```text
PortariaFacil/
├── PortariaFacil.API/       # API ASP.NET Core
│   ├── Controllers/         # Endpoints HTTP
│   ├── Services/            # Regras e operações da aplicação
│   ├── Repositories/        # Acesso a dados
│   ├── Models/              # Modelos utilizados pela aplicação
│   └── Program.cs           # Configuração e inicialização da API
├── frontend/                # Aplicação React/Vite
│   ├── src/
│   │   ├── components/
│   │   └── ...
│   └── package.json
└── database/
    └── schema.postgresql.sql # Estrutura do banco PostgreSQL
```

A disposição exata de arquivos pode evoluir durante o desenvolvimento.

## 4. Instruções de execução

### 4.1 Pré-requisitos

- .NET SDK 10
- Node.js e npm
- PostgreSQL
- Git

### 4.2 Clonar o repositório

```bash
git clone https://github.com/Alex-tx88/FordEnterPortariaFacil.git
cd FordEnterPortariaFacil
```

Para trabalhar na branch de desenvolvimento utilizada na migração:

```bash
git checkout fordenter-inicial
```

### 4.3 Configurar o banco de dados

Crie um banco PostgreSQL e execute o script de estrutura disponibilizado em `database/schema.postgresql.sql` utilizando uma ferramenta compatível, como o pgAdmin ou o SQL Editor do Supabase.

Configure a conexão do banco no ambiente da API. A aplicação utiliza a configuração:

```text
ConnectionStrings__DefaultConnection
```

O valor deve conter a connection string PostgreSQL adequada ao ambiente, com SSL configurado quando exigido pelo provedor.

### 4.4 Configurar variáveis do backend

Configure no ambiente de execução, sem publicar os valores no Git:

- `ConnectionStrings__DefaultConnection`: conexão PostgreSQL.
- `Jwt__Key`: chave secreta utilizada para assinar os tokens JWT.
- `Jwt__Issuer`: emissor esperado do token.
- `Jwt__Audience`: público esperado do token.
- `Cors__AllowedOrigins__0`: origem autorizada do frontend.
- `DataProtection__LegacyKeyXmlBase64`: configuração opcional utilizada no processo de migração para importar uma chave legada do Data Protection, quando necessária.

Não coloque senhas, tokens ou chaves reais em arquivos versionados ou neste README.

### 4.5 Executar a API

No diretório que contém o projeto da API:

```bash
dotnet restore
dotnet build
dotnet run
```

A URL local depende da configuração de execução do ASP.NET Core. Consulte a saída do terminal para identificar o endereço e a porta disponibilizados.

Quando habilitado no ambiente, acesse a interface Swagger pelo endereço da API acrescido de `/swagger`.

### 4.6 Executar o frontend

Em outro terminal:

```bash
cd frontend
npm install
```

Configure a URL base da API no arquivo de ambiente do Vite:

```text
VITE_API_URL=http://localhost:PORTA_DA_API
```

Substitua `PORTA_DA_API` pela porta exibida ao iniciar a API. Em seguida, execute:

```bash
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```

## 5. Módulos e principais rotas da API

A API organiza seus recursos por controladores. As rotas abaixo representam os principais grupos funcionais; os métodos HTTP e parâmetros exatos devem ser conferidos no Swagger/OpenAPI da versão em execução.

| Recurso | Rota-base | Finalidade |
|---|---|---|
| Autenticação | `/api/auth` | Login e operações de acesso |
| Unidades | `/api/unidades` | Cadastro e consulta de unidades |
| Avisos | `/api/avisos` | Publicação e consulta de comunicados |
| Encomendas | `/api/encomendas` | Registro, consulta e retirada de encomendas |
| Visitantes | `/api/visitantes` | Registro e acompanhamento de visitantes |
| Reservas | `/api/reservas` | Gestão de reservas de espaços |
| Auditoria | `/api/auditoria` | Consulta de eventos registrados |
| Saúde da API | `/api/health/database` | Verificação da conexão com o banco |

Exemplo de autenticação:

```http
POST /api/auth/login
Content-Type: application/json
```

O endpoint recebe as credenciais do usuário e, quando válidas, retorna os dados de autenticação utilizados pelo frontend. As rotas protegidas exigem o envio do token JWT no cabeçalho:

```http
Authorization: Bearer SEU_TOKEN
```

Consulte o Swagger para visualizar os contratos de requisição e resposta, códigos HTTP e permissões de cada endpoint.

## 6. Perfis de acesso

O sistema contempla perfis com responsabilidades distintas:

- **Síndico/Administrador:** administra informações do condomínio e acessa os recursos administrativos autorizados.
- **Funcionário:** executa atividades operacionais da portaria conforme as permissões atribuídas.
- **Morador:** consulta informações relacionadas à sua unidade e utiliza os serviços disponibilizados ao morador.

A autorização é aplicada pela API. A interface apresenta as opções correspondentes ao perfil autenticado, mas a segurança não depende apenas da ocultação de elementos no frontend.

## 7. Segurança e boas práticas

- As rotas protegidas utilizam autenticação baseada em JWT.
- As permissões devem ser validadas no backend.
- Senhas são armazenadas utilizando hash, e não em texto puro.
- Dados sensíveis de configuração devem permanecer em variáveis de ambiente ou em gerenciadores de segredos.
- A proteção e recuperação de dados criptografados dependem da preservação adequada das chaves de Data Protection.
- Não compartilhe arquivos de backup, strings de conexão, tokens ou chaves privadas.

## 8. Observações

Este documento descreve a arquitetura e os módulos principais do PortariaFácil. Para conhecer os contratos atualizados dos endpoints, utilize o Swagger da API em execução. A configuração de produção pode ser diferente da configuração local.

## 9. Repositório

- GitHub: https://github.com/Alex-tx88/FordEnterPortariaFacil
- Branch de desenvolvimento: `fordenter-inicial`