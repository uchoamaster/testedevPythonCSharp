# Reservations Service — Python FastAPI

## Responsabilidade na Arquitetura

Este microsserviço gerencia **todas as operações de reserva de salas**:

- CRUD de **locais / filiais**
- CRUD de **salas** (vinculadas a um local)
- CRUD de **reservas** com validação de conflito de horário
- Exclusão em lote de reservas (bônus)

Não executa autenticação — apenas **valida o JWT** emitido pelo serviço C# a cada requisição.

## Tecnologias e Justificativas

| Tecnologia | Justificativa |
|---|---|
| **FastAPI** | Framework Python de alta performance para APIs REST; tipagem com Pydantic; documentação automática via OpenAPI/Swagger |
| **SQLAlchemy 2** | ORM maduro e flexível; suporte a múltiplos bancos sem alterar o código |
| **SQLite** | Banco relacional leve, sem servidor; ideal para desenvolvimento e avaliação |
| **python-jose** | Biblioteca para decodificação e validação de JWT compatível com HS256 |
| **python-dotenv** | Carregamento de variáveis de ambiente a partir de arquivo `.env` |
| **Pydantic v2** | Validação e serialização de dados; `@model_validator` para regras de negócio |

## Pré-requisitos

- Python 3.11+

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `JWT_SECRET` | Chave secreta compartilhada com o Auth Service C# | ver `.env.example` |
| `JWT_ALGORITHM` | Algoritmo de assinatura | `HS256` |
| `JWT_ISSUER` | Identificador do emissor | `banana-auth-service` |
| `JWT_AUDIENCE` | Audiência do token | `banana-reservations` |
| `DATABASE_URL` | URL de conexão SQLAlchemy | `sqlite:///./reservations.db` |

> ⚠️ O valor de `JWT_SECRET` **deve ser idêntico** ao `JWT__Secret` configurado no `auth-service`.

## Como Rodar Localmente

```bash
# 1. Entrar na pasta do projeto
cd reservations-service

# 2. Criar e ativar ambiente virtual
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# 3. Instalar dependências
pip install -r requirements.txt

# 4. Copiar e ajustar variáveis de ambiente
cp .env.example .env
# Edite .env e confirme que JWT_SECRET é igual ao do auth-service

# 5. Executar
uvicorn main:app --reload --port 8000
```

A API estará em `http://localhost:8000`.
Swagger UI em `http://localhost:8000/docs`.
ReDoc em `http://localhost:8000/redoc`.

> O banco SQLite (`reservations.db`) é criado automaticamente na primeira execução,
> junto com dados de demonstração (2 locais e 4 salas).

## Endpoints Principais

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/locations` | Lista locais |
| POST | `/api/locations` | Cria local |
| GET | `/api/rooms?location_id=` | Lista salas (filtro opcional) |
| POST | `/api/rooms` | Cria sala |
| GET | `/api/reservations` | Lista reservas |
| POST | `/api/reservations` | Cria reserva (valida conflito) |
| PUT | `/api/reservations/{id}` | Edita reserva (valida conflito) |
| DELETE | `/api/reservations/{id}` | Remove reserva |
| DELETE | `/api/reservations/bulk` | Remove reservas em lote (bônus) |

## Validação de Conflito de Horário

Ao criar ou editar uma reserva, o serviço verifica:

```
existing.start_time < new.end_time  AND  existing.end_time > new.start_time
```

Se houver sobreposição na mesma sala, retorna `409 Conflict` com detalhes da reserva conflitante.

## Integração JWT

O token JWT é validado localmente, sem chamada ao Auth Service:

```python
payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"], issuer=JWT_ISSUER, audience=JWT_AUDIENCE)
```

O `sub` (user ID) e `email` do payload são extraídos e usados nos endpoints que necessitam identificar o usuário.
