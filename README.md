# Serenity · Lista de convidados

Sistema de lista de convidados da Serenity Cerimonial.

- **Cerimonialista** entra com e-mail e senha, cria os eventos, monta a lista (um por um ou colando a lista inteira) e passa o código do evento para os seguranças.
- **Segurança** entra só com o código de 6 letras do evento, busca o nome de quem chega, marca a chegada e adiciona quem não estava na lista.

```
serenity/
├── backend/     API REST em Spring Boot 4 (Java 21) + PostgreSQL, com Dockerfile
├── frontend/    Site em React + Tailwind (Vite)
├── netlify.toml Configuração do site no Netlify
└── render.yaml  Configuração da API no Render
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

## Colocar no ar (Neon + Render + Netlify, plano grátis)

- **Banco:** Neon (PostgreSQL)
- **API:** Render (Docker)
- **Site:** Netlify

### 1. Banco no Neon

1. Crie um projeto no [Neon](https://neon.tech).
2. Em **Connect**, copie os dados de conexão. A string vem assim:
   `postgresql://USUARIO:SENHA@HOST.neon.tech/BANCO?sslmode=require`
3. Separe em três partes para o Spring:
   - `DATABASE_URL` = `jdbc:postgresql://HOST.neon.tech/BANCO?sslmode=require`
   - `DATABASE_USERNAME` = `USUARIO`
   - `DATABASE_PASSWORD` = `SENHA`

### 2. API no Render

New > Web Service > este repositório (ou **New > Blueprint**, que lê o `render.yaml`).

- Language: **Docker**
- Root Directory: `backend`
- Dockerfile Path: `./Dockerfile` (padrão)
- Health Check Path: `/api/health`
- Variáveis: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET` e `CORS_ORIGINS`

`CORS_ORIGINS` é o endereço do site no Netlify (ex.: `https://serenity-cerimonial.netlify.app`). Para mais de um endereço, separe por vírgula.

No plano grátis a API "dorme" depois de 15 minutos sem uso. O primeiro acesso depois disso demora cerca de um minuto, e o site avisa isso na tela. No dia do evento, abra o site uns minutos antes.

### 3. Site no Netlify

O `netlify.toml` na raiz já diz ao Netlify para compilar a pasta `frontend` e publicar `frontend/dist`.

- Em **Project configuration > Environment variables**, defina `VITE_API_URL` com o endereço da API (ex.: `https://serenity-v6i6.onrender.com`).
- Ela é lida na hora do build: depois de mudar, faça um novo deploy.

## Gestos

- **Arrastar o nome para a direita:** marca que a pessoa chegou, ou desfaz a chegada se ela já estava marcada. Arrastando até o fim, a ação acontece direto; arrastando só um pouco, aparece o botão.
- **Arrastar para a esquerda (só a cerimonialista):** mostra **Editar** e **Apagar**. Arrastando até o fim, apaga (com confirmação).
- **Puxar a lista para baixo:** recarrega.
- **Arrastar a janela de baixo para baixo:** fecha, como no iPhone.

Os botões normais continuam funcionando para quem não usa os gestos.

## Como funciona a segurança

- O token da cerimonialista vale 7 dias. O do segurança vale 20 horas e só para o evento do código que ele digitou.
- **Gerar novo código** no evento tira na hora todos os seguranças que entraram com o código antigo.
- Depois de 10 tentativas erradas de código ou senha em 5 minutos, o acesso fica bloqueado por alguns minutos.
- O segurança vê a lista e marca chegadas, mas não vê o código, não edita nem apaga ninguém.

## Face ID (chave de acesso)

- Depois de entrar com e-mail e senha, a cerimonialista vê o cartão **Ativar Face ID** na tela de eventos. A partir daí, aquele aparelho mostra o botão **Entrar com Face ID** no login.
- A chave fica no aparelho (no iPhone, no Chaves do iCloud). O servidor guarda só a parte pública, nas tabelas `user_entities` e `user_credentials`.
- A chave vale para o endereço do site. Por padrão, o domínio é o do primeiro endereço em `CORS_ORIGINS` (ex.: `serenity-cerimonial.netlify.app`). Para usar outro, defina `WEBAUTHN_RP_ID`.
- Se o site mudar de endereço, ou se `ADMIN_EMAIL` mudar, as chaves antigas deixam de valer e é preciso ativar o Face ID de novo.
- O login com e-mail e senha continua funcionando como reserva.

## Ajustes comuns

- **Cor da marca:** `frontend/src/index.css`, variável `--destaque` (modo claro e modo escuro).
- **Testes da API:** com a API rodando, `ADMIN_EMAIL=... ADMIN_PASSWORD=... ./backend/scripts/teste-api.sh` e `ADMIN_EMAIL=... ADMIN_PASSWORD=... node backend/scripts/teste-chave.mjs` (este simula um aparelho com Face ID). Eles também rodam no GitHub Actions a cada push.
