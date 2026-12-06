# Serenity · Lista de convidados

Sistema de lista de convidados da Serenity Cerimonial.

- **Cerimonialista** entra com e-mail e senha, cria os eventos, monta a lista (um por um ou colando a lista inteira) e passa o código do evento para os seguranças.
- **Segurança** entra só com o código de 6 letras do evento, busca o nome de quem chega, marca a chegada e adiciona quem não estava na lista.

```
serenity/
├── backend/     API REST em Spring Boot 4 (Java 21) + PostgreSQL, com Dockerfile
├── frontend/    Site em React + Tailwind (Vite)
└── render.yaml  Configuração para subir tudo no Render
```

## Rodar no computador

**Banco:** um PostgreSQL local com um banco chamado `serenity` (usuário e senha `postgres`), ou a URL do Neon.

**API** (pasta `backend`), com estas variáveis de ambiente:

| Variável | Exemplo |
| --- | --- |
| `ADMIN_EMAIL` | `contato@serenity.com` |
| `ADMIN_PASSWORD` | `uma-senha-forte` |
| `JWT_SECRET` | qualquer texto com 32 caracteres ou mais |
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/serenity` (padrão) |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | `postgres` / `postgres` (padrão) |

```bash
cd backend
mvn spring-boot:run   # ou abra a pasta backend no IntelliJ e rode SerenityApplication
```

As tabelas são criadas sozinhas pelo Flyway na primeira vez (`src/main/resources/db/migration`).

**Site** (pasta `frontend`):

```bash
cd frontend
npm install
npm run dev      # abre em http://localhost:5173
```

Por padrão o site chama a API em `http://localhost:8080`. Para mudar, crie `frontend/.env` com `VITE_API_URL=...`.

## Colocar no ar (Neon + Render, plano grátis)

### 1. Banco no Neon

1. Crie um projeto no [Neon](https://neon.tech), de preferência na região **AWS US East (N. Virginia)**, a mesma do Render abaixo.
2. Em **Connect**, copie os dados de conexão. A string vem assim:
   `postgresql://USUARIO:SENHA@HOST.neon.tech/BANCO?sslmode=require`
3. Separe em três partes para o Spring:
   - `DATABASE_URL` = `jdbc:postgresql://HOST.neon.tech/BANCO?sslmode=require`
   - `DATABASE_USERNAME` = `USUARIO`
   - `DATABASE_PASSWORD` = `SENHA`

### 2. API e site no Render

**Jeito mais rápido (Blueprint):** no Render, **New > Blueprint**, escolha este repositório. Ele lê o `render.yaml` e cria os dois serviços. Preencha as variáveis que ele pedir.

**Jeito manual:**

- **API:** New > Web Service > este repositório.
  - Language: **Docker**
  - Root Directory: `backend`
  - Dockerfile Path: `./Dockerfile` (padrão)
  - Health Check Path: `/api/health`
  - Variáveis: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`
- **Site:** New > Static Site > este repositório.
  - Root Directory: `frontend`
  - Build Command: `npm ci && npm run build`
  - Publish Directory: `dist`
  - Variável: `VITE_API_URL` = endereço da API (ex.: `https://serenity-api.onrender.com`)
  - Em **Redirects/Rewrites**, adicione: Source `/*`, Destination `/index.html`, Action **Rewrite**

### 3. Ligar um no outro

- Na API, `CORS_ORIGINS` = endereço do site (ex.: `https://serenity-frontend.onrender.com`). Para mais de um endereço, separe por vírgula.
- No site, `VITE_API_URL` = endereço da API. Depois de mudar essa variável, faça um novo deploy do site, porque ela é lida na hora do build.

No plano grátis a API "dorme" depois de 15 minutos sem uso. O primeiro acesso depois disso demora cerca de um minuto, e o site avisa isso na tela. No dia do evento, abra o site uns minutos antes.

## Como funciona a segurança

- O token da cerimonialista vale 7 dias. O do segurança vale 20 horas e só para o evento do código que ele digitou.
- **Gerar novo código** no evento tira na hora todos os seguranças que entraram com o código antigo.
- Depois de 10 tentativas erradas de código ou senha em 5 minutos, o acesso fica bloqueado por alguns minutos.
- O segurança vê a lista e marca chegadas, mas não vê o código, não edita nem apaga ninguém.

## Ajustes comuns

- **Cor da marca:** `frontend/src/index.css`, variável `--destaque` (modo claro e modo escuro).
- **Testes da API:** com a API rodando, `ADMIN_EMAIL=... ADMIN_PASSWORD=... ./backend/scripts/teste-api.sh`. Eles também rodam no GitHub Actions a cada push.
