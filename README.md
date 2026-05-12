# Banana Ltda. — Sistema de Reservas de Salas

Sistema full-stack com arquitetura de microsserviços para gerenciamento de reservas de salas de reunião.

## Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                        Front-end                            │
│              React + TypeScript  (porta 5173)               │
│                                                             │
│   POST /api/auth/login          GET/POST/PUT/DELETE         │
│   POST /api/auth/register       /api/reservations           │
│   POST /api/auth/refresh        /api/rooms                  │
│            │                    /api/locations              │
│            │                           │                    │
└────────────┼───────────────────────────┼────────────────────┘
             │                           │
             ▼                           ▼
┌────────────────────┐       ┌─────────────────────────┐
│  Auth Service      │       │  Reservations Service   │
│  C# ASP.NET Core   │       │  Python FastAPI          │
│  porta 5001        │       │  porta 8000              │
│                    │       │                          │
│  • /register       │       │  • CRUD reservas         │
│  • /login  → JWT   │       │  • CRUD salas            │
│  • /refresh        │       │  • CRUD locais           │
│                    │       │  • Valida JWT             │
│  BD: auth.db       │       │  BD: reservations.db     │
│  (SQLite)          │       │  (SQLite)                │
└────────────────────┘       └─────────────────────────┘
             │                           │
             └───────── JWT_SECRET ───────┘
                     (variável de ambiente
                      compartilhada)
```

## Repositórios

| Serviço | Pasta | Tecnologia |
|---|---|---|
| Auth Service | `auth-service/` | C# ASP.NET Core 8 + EF Core + SQLite |
| Reservations Service | `reservations-service/` | Python FastAPI + SQLAlchemy + SQLite |
| Front-end | `frontend/` | React 18 + TypeScript + Vite + Tailwind CSS |

## Configuração da Chave JWT Compartilhada

> ⚠️ Esta é a peça central da integração entre os dois microsserviços.

O Auth Service **assina** o JWT com a chave secreta.
O Reservations Service **valida** o JWT com a mesma chave — sem nenhuma comunicação em tempo real entre os serviços.

### Como configurar

**Auth Service (C#)** — `auth-service/appsettings.json` ou variável de ambiente:
```
JWT__Secret=banana-ltda-super-secret-jwt-key-must-be-at-least-32-chars!!
JWT__Issuer=banana-auth-service
JWT__Audience=banana-reservations
```

**Reservations Service (Python)** — `reservations-service/.env`:
```
JWT_SECRET=banana-ltda-super-secret-jwt-key-must-be-at-least-32-chars!!
JWT_ISSUER=banana-auth-service
JWT_AUDIENCE=banana-reservations
```

Os valores de `JWT_SECRET` / `JWT__Secret`, `JWT_ISSUER` / `JWT__Issuer` e `JWT_AUDIENCE` / `JWT__Audience` **devem ser idênticos** nos dois serviços.

## Como Rodar o Projeto Completo

### 1. Auth Service (C#)

```bash
cd auth-service
dotnet restore
dotnet run
# Disponível em http://localhost:5001
# Swagger em    http://localhost:5001/swagger
```

### 2. Reservations Service (Python)

```bash
cd reservations-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # edite se necessário
uvicorn main:app --reload --port 8000
# Disponível em http://localhost:8000
# Swagger em    http://localhost:8000/docs
```

### 3. Front-end

```bash
cd frontend
npm install
cp .env.example .env   # ajuste as URLs se necessário
npm run dev
# Disponível em http://localhost:5173
```

## Fluxo de Integração (JWT)

```
1. Usuário preenche credenciais no front-end
2. Front-end → POST /api/auth/login → Auth Service C#
3. Auth Service verifica senha (BCrypt) e assina JWT (HS256)
4. Front-end recebe { accessToken, refreshToken, email, userId }
5. Front-end armazena os tokens e configura o header:
      Authorization: Bearer <accessToken>
6. Front-end → qualquer rota → Reservations Service Python
7. Python decodifica o JWT localmente com o mesmo JWT_SECRET
8. Se válido: processa a requisição
9. Se inválido/expirado: retorna 401 Unauthorized
```

## Funcionalidades Implementadas

### Obrigatórias
- [x] Cadastro de usuários (e-mail + senha)
- [x] Login com retorno de JWT
- [x] JWT com `sub` (userId) e `email`
- [x] Validação do JWT no Reservations Service em todas as rotas protegidas
- [x] Listagem, criação, edição e exclusão de reservas
- [x] Validação de conflito de horário na mesma sala (retorna 409 com detalhes)
- [x] Formulário com local, sala (cascata), responsável, data/hora, café, descrição
- [x] Modal de confirmação antes de excluir

### Bônus
- [x] Refresh Token com rotação (POST /api/auth/refresh)
- [x] Exclusão em lote via checkboxes (DELETE /api/reservations/bulk)

## Dados de Demonstração

O Reservations Service cria automaticamente na primeira execução:

| Local | Salas |
|---|---|
| Sede Principal (Rua Banana, 123) | Sala Banana (10 pessoas), Sala Laranja (6 pessoas) |
| Filial Norte (Av. das Palmeiras, 456) | Sala Conferência (20 pessoas), Sala Executiva (4 pessoas) |
