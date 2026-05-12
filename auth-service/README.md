# Auth Service — C# ASP.NET Core

## Responsabilidade na Arquitetura

Este microsserviço é responsável **exclusivamente** pela autenticação de usuários:

- Cadastro de usuários (e-mail + senha com hash BCrypt)
- Login e emissão de **tokens JWT** assinados com HS256
- Renovação de tokens via **Refresh Token** com rotação (cada token só pode ser usado uma vez)

O token JWT gerado aqui é validado pelo **serviço Python** (reservations-service) a cada requisição protegida. Os dois serviços compartilham o mesmo `JWT_SECRET`.

## Tecnologias e Justificativas

| Tecnologia | Justificativa |
|---|---|
| **ASP.NET Core 8 Web API** | Framework robusto para APIs REST no ecossistema .NET; suporte nativo a JWT |
| **Entity Framework Core 8** | ORM maduro, code-first, migrations automáticas; reduz boilerplate SQL |
| **SQLite** | Banco relacional leve, sem necessidade de servidor separado; ideal para desenvolvimento |
| **BCrypt.Net-Next** | Algoritmo de hash adaptativo — resistente a ataques de força bruta |
| **Swashbuckle (Swagger)** | Documentação interativa da API gerada automaticamente |
| **Refresh Token com rotação** | Estratégia segura: o refresh token é descartado após um único uso |

## Pré-requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `JWT__Secret` | Chave secreta compartilhada para assinar/validar JWT | ver `appsettings.json` |
| `JWT__Issuer` | Identificador do emissor | `banana-auth-service` |
| `JWT__Audience` | Audiência do token | `banana-reservations` |
| `ConnectionStrings__DefaultConnection` | String de conexão SQLite | `Data Source=auth.db` |

> ⚠️ Em .NET, variáveis de ambiente usam `__` (duplo underline) para separar níveis de hierarquia JSON. Exemplo: `JWT__Secret` corresponde a `JWT:Secret` no `appsettings.json`.

> ⚠️ O valor de `JWT__Secret` **deve ser idêntico** ao `JWT_SECRET` configurado no `reservations-service`.

## Como Rodar Localmente

```bash
# 1. Entrar na pasta do projeto
cd auth-service

# 2. Restaurar dependências
dotnet restore

# 3. (Opcional) Ajustar appsettings.json ou exportar variáveis de ambiente
#    O banco SQLite (auth.db) é criado automaticamente na primeira execução.

# 4. Executar
dotnet run
```

A API estará disponível em `http://localhost:5001`.
Swagger UI em `http://localhost:5001/swagger`.

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cria novo usuário |
| POST | `/api/auth/login` | Autentica e retorna tokens |
| POST | `/api/auth/refresh` | Renova o access token com refresh token |

### Exemplo: Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "usuario@banana.com",
  "password": "minhasenha"
}
```

**Resposta:**
```json
{
  "accessToken": "eyJhbGci...",
  "refreshToken": "K3Fj...",
  "email": "usuario@banana.com",
  "userId": 1
}
```

## Integração JWT com o Serviço Python

```
[Front-end]  →  POST /api/auth/login  →  [Auth Service C#]
                                                  ↓
                                         Retorna JWT assinado
                                                  ↓
[Front-end]  →  Authorization: Bearer <JWT>  →  [Reservations Service Python]
                                                  ↓
                                         Valida JWT localmente com o mesmo secret
```

A chave de assinatura (`JWT_SECRET`) é **compartilhada via variável de ambiente** e nunca precisa de comunicação em tempo real entre os serviços.
