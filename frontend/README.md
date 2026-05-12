# Frontend — React + TypeScript

## Responsabilidade na Arquitetura

Interface web que consome os dois microsserviços:

- **Auth Service (C#)** — para registro e login; recebe e armazena o JWT
- **Reservations Service (Python)** — para todas as operações de reserva, enviando o JWT em cada requisição

## Tecnologias e Justificativas

| Tecnologia | Justificativa |
|---|---|
| **React 18 + TypeScript** | Obrigatório. Componentes reativos + tipagem estática reduzem bugs e melhoram DX |
| **Vite** | Bundler moderno com hot-reload instantâneo; substitui CRA com ganho de performance |
| **React Router v6** | Roteamento SPA declarativo com suporte a rotas protegidas |
| **Axios** | Cliente HTTP com interceptors e tipagem facilitada; mais ergonômico que `fetch` |
| **Tailwind CSS** | Utilitários CSS sem sair do JSX; consistência visual com baixo overhead |
| **Context API** | Gerenciamento de estado de autenticação simples, sem dependência extra (Redux) |

## Pré-requisitos

- Node.js 18+
- npm 9+

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `VITE_AUTH_API_URL` | URL base do Auth Service (C#) | `http://localhost:5001` |
| `VITE_RESERVATIONS_API_URL` | URL base do Reservations Service (Python) | `http://localhost:8000` |

## Como Rodar Localmente

```bash
# 1. Entrar na pasta do projeto
cd frontend

# 2. Instalar dependências
npm install

# 3. Copiar e ajustar variáveis de ambiente
cp .env.example .env
# Edite .env se os serviços rodarem em portas diferentes

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

A aplicação estará em `http://localhost:5173`.

## Build de Produção

```bash
npm run build
# Os arquivos estáticos serão gerados em /dist
```

## Estrutura de Pastas

```
src/
├── api/               # Clientes Axios para cada serviço
│   ├── authApi.ts
│   └── reservationsApi.ts
├── components/        # Componentes reutilizáveis
│   ├── ConfirmModal.tsx
│   ├── Navbar.tsx
│   └── ProtectedRoute.tsx
├── context/
│   └── AuthContext.tsx  # Gerenciamento de autenticação
├── pages/
│   ├── LoginPage.tsx          # Login / Cadastro
│   ├── ReservationsPage.tsx   # Listagem com exclusão em lote
│   └── ReservationFormPage.tsx # Criação e edição de reserva
├── types/
│   └── index.ts       # Tipos TypeScript compartilhados
├── App.tsx            # Roteamento principal
└── main.tsx           # Ponto de entrada
```

## Fluxo de Autenticação

```
1. Usuário preenche e-mail + senha → POST /api/auth/login  [Auth Service C#]
2. Recebe { accessToken, refreshToken, email, userId }
3. Token salvo no localStorage e configurado no Axios (reservationsApi)
4. Todas as chamadas ao Reservations Service enviam: Authorization: Bearer <token>
5. Ao sair (logout): localStorage limpo, token removido dos headers
```

## Funcionalidades Implementadas

- [x] Login e cadastro de usuário
- [x] Redirecionamento pós-login para listagem
- [x] Listagem de reservas com todos os campos (exceto café e qt. pessoas)
- [x] Criação de reserva com seleção de Local → Sala em cascata
- [x] Edição de reserva com pré-preenchimento do formulário
- [x] Exclusão individual com modal de confirmação
- [x] Validação de café + quantidade de pessoas
- [x] Exibição de erro de conflito de horário (retornado pelo servidor)
- [x] (Bônus) Checkbox por linha + exclusão em lote com confirmação
