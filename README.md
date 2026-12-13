# Something Nothing

A small, interactive website made as a gift for one person. It's mostly "nothing",
except it's actually something.

> Work in progress. This README describes what exists today and grows with each phase.

## Repository layout

```
something-nothing/
├── backend/     Spring Boot 4.2 (Java 25): visitor login, private content (voice notes later)
├── frontend/    React 19 + TypeScript + Vite + Tailwind v4 + Motion
├── docs/        Context, PRD, decisions, architecture
└── .env.example Environment variables (placeholders only)
```

## Prerequisites

- **Node.js 22+** (developed on 24)
- **Java 25+** (no Maven install needed: use the bundled `mvnw` wrapper)

## Run locally

### 1. Set the visitor login (once)

```bash
cp .env.example .env
cd backend
./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword
# type the password (it must match login.secretWord in frontend/src/content/public.ts)
```

Put the printed hash in `.env` as `VISITOR_PASSWORD_HASH`, set `VISITOR_USERNAME`, and keep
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

### 3. Voice notes (optional)

Set `VOICE_NOTES_DIR` in `.env` to a private folder (for example `../data/voice-notes`;
`data/` is git-ignored) to let the afterparty send voice notes. Leave it empty and the
page lets her record and listen back, but says that sending isn't set up.

- Recordings are deleted automatically after `VOICE_NOTES_RETENTION` (default 60 days).
- To delete one sooner, remove its `<id>.*` files from that folder.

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
