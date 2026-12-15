# Cultura em Rede — Vitrine & Rede de Artesãos de São Luís

**Cultura em Rede** é uma plataforma e rede social voltada para divulgar, valorizar e dar visibilidade às obras desenvolvidas por artesãos e mestres da cultura popular de **São Luís do Maranhão** (azulejaria tradicional, fibra de buriti, bordados do Bumba Meu Boi, cerâmica, renda de bilro e xilogravura).

Este repositório está estruturado como um **monorepo** com frontend SPA (`apps/web`), backend REST API em Node.js/Express (`apps/api`) e banco de dados, autenticação e storage no **Supabase** (`supabase/`).

---

## 📁 Estrutura do Monorepo

```text
Cultura-em-Rede/
├── apps/
│   ├── api/                  # Backend Express + Supabase (@cultura-em-rede/api)
│   │   ├── src/
│   │   │   ├── lib/          # Cliente Supabase e formatadores
│   │   │   ├── middleware/   # Autenticação JWT via Supabase Auth
│   │   │   ├── routes/       # Rotas /api/auth, /api/profiles, /api/posts, /api/upload
│   │   │   ├── scripts/      # Seed inicial (seed.js)
│   │   │   ├── app.js        # App Express (API + serve apps/web)
│   │   │   └── server.js     # Entrypoint HTTP
│   │   └── tests/            # Testes automatizados (node --test)
│   └── web/                  # Frontend SPA (@cultura-em-rede/web)
│       ├── index.html
│       ├── css/style.css
│       └── js/
│           ├── api.js        # Cliente HTTP para /api/*
│           └── app.js        # Roteamento SPA, feed Pinterest, busca e modais
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # Tabelas, índices, RLS e bucket 'media'
├── .env.example
└── package.json              # npm workspaces
```

---

## 🚀 Como Rodar Localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar o Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor** do painel do Supabase, execute o conteúdo de `supabase/migrations/001_initial_schema.sql`.
3. Copie `.env.example` para `.env` na raiz do projeto e preencha:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (necessária para o script de seed e cadastro sem confirmação de e-mail)

### 3. Popular dados iniciais (opcional)

```bash
npm run seed
```

Isso cria os 5 artesãos de demonstração (`maria@culturaemrede.com`, `raimundo@culturaemrede.com`, `tereza@culturaemrede.com`, `ana@culturaemrede.com`, `jose@culturaemrede.com`, senha `123456`) e as 8 obras iniciais de São Luís.

### 4. Iniciar o servidor (Backend + Frontend)

```bash
npm run dev
```

Acesse: `http://localhost:3001`

---

## 🧪 Testes

```bash
npm test
```
