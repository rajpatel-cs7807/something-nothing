# Something Nothing

A small, interactive website made as a gift for one person. It's mostly "nothing",
except it's actually something.

> Work in progress. This README describes what exists today and grows with each phase.

## Repository layout

```
something-nothing/
├── backend/     Spring Boot 4.2 (Java 25): serves private content, later login + voice notes
├── frontend/    React 19 + TypeScript + Vite + Tailwind v4 + Motion
├── docs/        Context, PRD, decisions, architecture
└── .env.example Environment variables (placeholders only)
```

## Prerequisites

- **Node.js 22+** (developed on 24)
- **Java 25+** (no Maven install needed: use the bundled `mvnw` wrapper)

## Run locally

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

Optional: copy `.env.example` to `.env` to change the ports or the proxy target.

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
