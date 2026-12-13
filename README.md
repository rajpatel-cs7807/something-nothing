# Something Nothing

A small, interactive website made as a gift for one person. It's mostly "nothing",
except it's actually something.

> Work in progress. This README describes what exists today and grows with each phase.

## Repository layout

```
something-nothing/
├── backend/            Spring Boot 4.2 (Java 25): logins, private content, voice notes, admin API
├── frontend/           React 19 + TypeScript + Vite + Tailwind v4 + Motion (nginx config in nginx/)
├── docs/               Context, PRD, decisions, architecture, API, security
├── docker-compose.yml  Both containers, production-like
└── .env.example        Environment variables (placeholders only)
```

## Prerequisites

- **Node.js 22+** (developed on 24)
- **Java 25+** (no Maven install needed: use the bundled `mvnw` wrapper)
- **Docker** with Compose v2, only for the container setup

## Run locally

### 1. Set the visitor login (once)

```bash
cp .env.example .env
cd backend
./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword
# type the password (it must match login.secretWord in frontend/src/content/public.ts)
```

Put the printed hash in `.env` as `VISITOR_PASSWORD_HASH`, in single quotes (`'$2a$12$...'`),
set `VISITOR_USERNAME`, and keep
`COOKIE_SECURE=false` for plain-http local development. The backend refuses to start
without these.

### 2. Start both apps

Use two terminals.

```bash
# 1. Backend: http://localhost:8080
cd backend
./mvnw spring-boot:run          # Windows (cmd/PowerShell): .\mvnw.cmd spring-boot:run

# 2. Frontend: http://localhost:5173 (proxies /api to the backend)
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. Every variable is explained in [.env.example](.env.example).

### 3. Voice notes and the owner page (optional)

Set `VOICE_NOTES_DIR` in `.env` to a private folder (for example `../data/voice-notes`;
`data/` is git-ignored) to let the afterparty send voice notes. Leave it empty and the
page lets her record and listen back, but says that sending isn't set up. In production,
use a private bucket instead (`VOICE_NOTES_S3_*`, see `.env.example` and ADR-016).

To review them, set up the owner login:

```bash
cd backend
./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword -Dexec.args=--owner
# type a case-sensitive password of at least 12 characters
```

Put `OWNER_USERNAME` and the hash (`OWNER_PASSWORD_HASH`, single-quoted) in `.env`, restart
the backend, and open `/admin`. It lists, plays and deletes the recordings.

- Recordings are deleted automatically after `VOICE_NOTES_RETENTION` (default 60 days).
- Every other way to delete data is listed in [docs/SECURITY.md](docs/SECURITY.md).

## Run with Docker

Two images, run together by Compose: `frontend/` is nginx serving the built app and
proxying `/api` to `backend/`, the Spring Boot API, which isn't published. There is no
database.

```bash
cp .env.example .env        # fill in the hashes as above (single-quoted)
docker compose up --build -d
# open http://localhost:8080   (HTTP_PORT in .env changes the port)
docker compose logs -f backend
docker compose down         # add -v to also delete the voice-notes volume
```

- Voice notes go to the `voice-notes` volume. To use a bucket, follow the comment in
  `docker-compose.yml`.
- Chrome and Firefox accept Secure cookies on plain `http://localhost`, so
  `COOKIE_SECURE=true` works there. Set it to `false` for Safari, or to reach the site over
  plain HTTP from another device.
- On a server, put an HTTPS proxy in front of the published port and keep
  `COOKIE_SECURE=true`.
- Images can also be built on their own:

  ```bash
  docker build -t something-nothing-backend backend
  docker build -t something-nothing-frontend \
      --build-context content=backend/src/main/resources/content frontend
  ```
## Checks

```bash
# Frontend
cd frontend
npm run lint          # ESLint (incl. accessibility rules)
npm run typecheck     # TypeScript
npm test              # Vitest + Testing Library
npm run build         # production build to frontend/dist
npm run format        # Prettier (format:check to verify only)
npm run check         # lint + typecheck + test + build

# Backend
cd backend
./mvnw test
```

## Editing the copy

- **Private copy** (everything after the entry screen):
  `backend/src/main/resources/content/site-content.json`. Its shape is defined in
  `frontend/src/content/schema.ts`. Run `npm test` in `frontend/` after editing: a test
  validates the file.
- **Public copy** (entry screen, generic labels): `frontend/src/content/public.ts`.

## Docs

- [docs/CONTEXT.md](docs/CONTEXT.md): rules and current status
- [docs/PRD.md](docs/PRD.md): what we're building
- [docs/DECISIONS.md](docs/DECISIONS.md): why things are the way they are
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is organised
- [docs/API.md](docs/API.md): every endpoint
- [docs/SECURITY.md](docs/SECURITY.md): protections, deleting data, known limitations
