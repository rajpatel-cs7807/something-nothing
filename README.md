# Something Nothing

A small, private, interactive website made as a gift for one person. It's mostly
"nothing", except it's actually something: a cinematic, scroll-driven 3D journey
with a few things to play with, keepsakes to download, a certificate she earns, and an
optional voice note at the end. The copy is in plain, easy English.

There is one visitor (the person it's made for) and one owner (the person who made it).

## Contents

1. [The experience](#the-experience)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [Tech stack and architecture](#tech-stack-and-architecture)
5. [Repository structure](#repository-structure)
6. [Prerequisites](#prerequisites)
7. [Local setup](#local-setup)
8. [Environment variables](#environment-variables)
9. [Running with Docker Compose](#running-with-docker-compose)
10. [Database](#database)
11. [Checks: tests, lint, types, build](#checks-tests-lint-types-build)
12. [Deployment](#deployment)
13. [Security notes](#security-notes)
14. [Voice notes: privacy, storage and deletion](#voice-notes-privacy-storage-and-deletion)
15. [Troubleshooting](#troubleshooting)
16. [Known limitations and future ideas](#known-limitations-and-future-ideas)
17. [Docs](#docs)

## The experience

```
Entry checkpoint  →  The journey (one scrolling page over a 3D world)
      /                 /journey
```

1. **Entry checkpoint** (`/`). A small riddle: three clue cards, letter tiles and
   hints. The answer is checked only on the server.
2. **Welcome** (`/welcome`). A short, funny disclaimer, then she picks a theme
   (Lavender Dream by default, Midnight Marigold, Golden Hour or Strawberry Milk). The
   theme recolours the whole site and the 3D world and can be changed later.
3. **The journey** (`/journey`). One continuous page; as she scrolls, the camera flies
   through a 3D world between eight sections. A ribbon of sparkles follows her the whole
   way and reshapes itself for each section (a ring, a spiral, a frame, a heart, sound
   waves); it swirls when she scrolls fast, and sparkles trail the mouse. Sticker
   characters in `frontend/src/assets/characters` react along the way (Bubu, the white
   bear, is her; Dudu, the brown bear, is the sender).
   - **Arrival:** her name letter by letter, while dust gathers into a glowing orb and
     puffy charms (hearts, stars, a moon, a planet, a cloud) float around it
   - **The jar:** one mixed jar; each tap pulls a note (sweet, funny, a roast) that
     unfolds like paper
   - **A little something:** shooting stars fly past; each one she catches says
     something about her. Then she asks what the stars say: they gather into a heart in
     3D and a card opens with a reading, a rank, a secret line and a treat coupon she can
     save. She can also name the constellation, make a wish and save it as an art print
   - **A small gift:** shake, untie and open a box; her name rises and flowers grow out
   - **A note:** a paper letter that comes out of an envelope, signed "Sisis"
   - **Certificate:** no quiz; achievements unlock while she holds a wax seal, then the
     server issues her certificate number and a cute A4 PDF (badges, funny stats, an
     "approved" stamp, stickers)
   - **Your turn:** an optional voice note and an optional written message, beside a 3D
     microphone that reacts to her voice
   - **The end:** a recap of the visit, a "say hi" button and a short P.S.

Every visit starts fresh: progress lives in the browser tab only (sessionStorage) and is
gone when she closes the site. Closing the site also locks it: opening it again means
solving the riddle again, even if the browser kept its session cookie. Each visit is also sent to the server, which merges it into
what earlier visits saved, so the owner page and the certificate number keep the history. The old addresses (`/hello`, `/space`, …)
redirect to `/journey`.

The owner reviews voice notes, written messages, the say-hi count and her activity log at
**`/admin`**, with a separate login.

## Features

- **A real login gate.** The password is checked on the server against a BCrypt hash.
  Sessions use HttpOnly, SameSite=Strict cookies with CSRF protection and rate limiting.
- **Private copy.** Everything after the entry screen comes from `GET /api/content`, served
  only after login. None of it is in the public JavaScript bundle.
- **Real 3D:** React Three Fiber, lazy-loaded only on capable devices. Every 3D action
  also has a normal button, and there is a flat version for no WebGL or reduced motion.
- **Keepsakes drawn in the browser:** a constellation art print (PNG) and the
  certificate (A4 PDF at 300 dpi, using the site's fonts).
- **Copy in plain English:** all of it in `site-content.json`, validated by a schema.
- **Voice note:** record, listen back, re-record, then send after a second confirmation.
  The microphone is requested only when she presses Start and released when recording
  stops. Sending is optional, and so is the whole step.
- **Owner page** (`/admin`): list, play and delete voice notes; follow her activity
  visit by visit (online now or last seen, device, sections, notes read, stars, gift,
  letter, keepsakes, each recorder step, time away, when she left); see or reset her
  journey. The activity log never includes what she types: wrong riddle answers are
  counted, and messages show only their length.
- **Accessibility:**
  - semantic headings, landmarks and a skip link
  - full keyboard support and visible focus
  - announced status messages
  - reduced motion respected throughout
- **Performance:**
  - every page after the entry screen is a lazy chunk
  - 3D is loaded only on capable devices
  - the PDF library loads only when the certificate is downloaded
  - fonts are self-hosted
  - no third-party requests at all

## Screenshots

> Screenshots aren't in the repository yet. Placeholders:

| Screen | Image |
|---|---|
| Entry checkpoint | _screenshot to come_ (`docs/screenshots/login.png`) |
| Journey | _screenshot to come_ (`docs/screenshots/journey.png`) |
| Certificate | _screenshot to come_ (`docs/screenshots/certificate.png`) |
| Afterparty | _screenshot to come_ (`docs/screenshots/afterparty.png`) |

## Tech stack and architecture

| Part | Stack |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Motion, React Router, zod, three.js with React Three Fiber and drei (the 3D world), pdf-lib (certificate) |
| Backend | Java 25, Spring Boot 4.2, Spring Security. Built with the Maven wrapper |
| Serving | nginx (unprivileged) for the frontend, proxying `/api` to the backend |
| Voice-note storage | A local folder (development) or private files in ImageKit (production) |
| Database | PostgreSQL in production, an H2 file locally (see [Database](#database)) |

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| P[Your HTTPS proxy / host]
    P --> N["frontend container<br/>nginx: app + security headers"]
    N -->|/api, /actuator/health| S["backend container<br/>Spring Boot API"]
    S --> C[(site-content.json<br/>private copy)]
    S --> V{voice-note storage}
    V --> F[(local folder / Docker volume)]
    V --> I[(ImageKit<br/>private files)]
    S --> D[(PostgreSQL<br/>her journey)]
    B -. this visit .-> L[(browser sessionStorage)]
```

- The browser only ever talks to one origin. So there's no CORS, and cookies stay
  SameSite=Strict.
- Roles: the **visitor** can use `/api/**`. The **owner** can use only `/api/admin/**`.
- In development, Vite proxies `/api` to the backend, so it's the same single origin.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Every endpoint:
[docs/API.md](docs/API.md).

## Repository structure

```
something-nothing/
├── backend/                    Spring Boot API
│   ├── src/main/java/app/somethingnothing/
│   │   ├── auth/               visitor login, rate limiting, hash tool
│   │   ├── admin/              owner login and voice-note review API
│   │   ├── config/             security: roles, CSRF, CORS, headers
│   │   ├── content/            serves the private copy
│   │   ├── voice/              voice-note upload, storage (local / ImageKit), retention
│   │   └── web/                optional: serve a built frontend from the jar
│   ├── src/main/resources/
│   │   ├── application.yml     settings; every secret comes from the environment
│   │   └── content/site-content.json   ← all private copy lives here
│   └── Dockerfile
├── frontend/                   React app
│   ├── src/
│   │   ├── app/                routes and layouts
│   │   ├── content/            content schema, public copy (public.ts), admin copy
│   │   ├── features/           login, journey (page, sections, 3D world, keepsakes, voice), admin
│   │   ├── ui/ lib/ styles/    shared components, helpers, design tokens
│   │   └── test/               test setup and an in-memory fake API
│   ├── nginx/                  server config and security headers for the container
│   └── Dockerfile
├── docs/                       context, PRD, decisions (ADRs), architecture, API, security
├── docker-compose.yml          both containers, production-like
└── .env.example                every setting, with placeholders only
```

## Prerequisites

| For | You need |
|---|---|
| Local development | **Node.js 22+** and **Java 25+**. No Maven install needed: use the bundled `mvnw` |
| Containers | **Docker** with Compose v2 |
| Production voice notes (optional) | An **ImageKit** account and its private API key |

## Local setup

From a clean clone:

### 1. Create `.env`

```bash
cp .env.example .env
```

The backend reads `.env` from the repo root (or from `backend/`). Real environment
variables always win.

### 2. Create the visitor password hash

The visitor's password must be the clue word on the entry screen (`login.secretWord` in
`frontend/src/content/public.ts`, currently `something`). It isn't case-sensitive.

```bash
cd backend
./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword
# Windows PowerShell:
# .\mvnw.cmd -q compile exec:java "-Dexec.mainClass=app.somethingnothing.auth.HashPassword"
```

Type the password when asked, then put the printed hash in `.env` **in single quotes**,
and set the username. The entry screen asks for her first name, and capitals don't
matter.

```dotenv
VISITOR_USERNAME=her-first-name
VISITOR_PASSWORD_HASH='$2a$12$...'
COOKIE_SECURE=false        # plain-http local development only
```

### 3. Optional: the owner login and voice notes

```bash
cd backend
./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword -Dexec.args=--owner
# PowerShell: add "-Dexec.args=--owner" in quotes too
```

The owner password is case-sensitive and must be at least 12 characters. Typing is
visible on purpose, so a typo can't slip into the hash. To test a password against a
hash you already have, run the same command with `--check` instead of `--owner`. The
backend logs "Owner login (/admin) is on" at startup once both variables are picked up. Add it to `.env`,
along with a folder for recordings:

```dotenv
OWNER_USERNAME=owner
OWNER_PASSWORD_HASH='$2a$12$...'
VOICE_NOTES_DIR=../data/voice-notes   # data/ is git-ignored
```

### 4. Run both apps

Use two terminals:

```bash
# Backend: http://localhost:8080
cd backend
./mvnw spring-boot:run            # Windows: .\mvnw.cmd spring-boot:run

# Frontend: http://localhost:5173 (proxies /api to the backend)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The owner page is http://localhost:5173/admin.

To reset her journey while testing, use "Reset her journey" at `/admin` and clear the
site's data in the browser (the local copy is under `something-nothing:journey`).

## Environment variables

Every variable is also explained in [.env.example](.env.example).

**Visitor login (required)**

| Variable | Default | Meaning |
|---|---|---|
| `VISITOR_USERNAME` | (none) | The visitor's username. Case-insensitive. The backend won't start without it |
| `VISITOR_PASSWORD_HASH` | (none) | BCrypt hash of the visitor password. Single-quote it |
| `LOGIN_MAX_FAILURES` | `20` | Failed visitor logins allowed per client address within the window |
| `LOGIN_FAILURE_WINDOW` | `15m` | That window |

**Owner login (optional)**

| Variable | Default | Meaning |
|---|---|---|
| `OWNER_USERNAME` | empty | The owner's username. Leave it and the hash empty to turn `/admin` off |
| `OWNER_PASSWORD_HASH` | empty | BCrypt hash from the tool with `--owner`. Single-quote it |
| `OWNER_LOGIN_MAX_FAILURES` | `5` | Failed owner logins allowed per address within the window |
| `OWNER_LOGIN_FAILURE_WINDOW` | `15m` | That window |

**Sessions**

| Variable | Default | Meaning |
|---|---|---|
| `SESSION_TIMEOUT` | `24h` | A session ends after this long unused |
| `COOKIE_SECURE` | `true` | Secure cookies. Keep `true` over HTTPS. `false` only for plain-http development |

**Voice notes (optional)**

| Variable | Default | Meaning |
|---|---|---|
| `VOICE_NOTES_DIR` | empty | A private local folder for recordings |
| `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY` | empty | ImageKit private API key. When set, recordings go to ImageKit (it wins over the folder) |
| `VOICE_NOTES_IMAGEKIT_FOLDER` | `/something-nothing/voice-notes` | ImageKit media-library folder for recordings |
| `VOICE_NOTES_RETENTION` | `365d` | Recordings are deleted automatically after this long |
| `VOICE_NOTES_MAX_SIZE` | `5MB` | Largest recording accepted (hard request ceiling: 10 MB) |
| `VOICE_NOTES_MAX_SECONDS` | `120` | Longest recording. The recorder stops itself there |
| `VOICE_NOTES_MAX_COUNT` | `20` | Most recordings kept at once |

**Database**

| Variable | Default | Meaning |
|---|---|---|
| `DB_URL` | an H2 file in `backend/data/` | JDBC URL, e.g. `jdbc:postgresql://HOST:5432/DB?sslmode=require`. Leave unset (not empty) locally |
| `DB_USERNAME` | `sa` | Database user |
| `DB_PASSWORD` | empty | Database password. Required by Docker Compose for its PostgreSQL |

**Server and networking**

| Variable | Default | Meaning |
|---|---|---|
| `CORS_ALLOWED_ORIGINS` | empty | Extra origins allowed to call the API. Leave empty |
| `PORT` | `8080` | Backend port (fixed to 8080 inside Docker Compose) |
| `FORWARD_HEADERS_STRATEGY` | `none` | `framework` behind a proxy you control (Compose sets it) |
| `HTTP_PORT` | `8080` | Host port for the site in Docker Compose |

**Frontend development**

| Variable | Default | Meaning |
|---|---|---|
| `VITE_DEV_API_TARGET` | `http://localhost:8080` | Where `npm run dev` proxies `/api`. Read from `frontend/.env` |

> **Why single quotes around the hashes?** BCrypt hashes contain `$`, which Docker
> Compose would otherwise treat as a variable. The backend accepts the value quoted or not.

## Running with Docker Compose

Two images run together:
- **`frontend`:** nginx serving the built app and proxying `/api`. It's the only
  container with a published port.
- **`backend`:** the API, reachable only on the internal network.

```bash
cp .env.example .env              # fill in the hashes (single-quoted), as above
docker compose up --build -d
# open http://localhost:8080      (change the port with HTTP_PORT)

docker compose ps                 # both should say "healthy"
docker compose logs -f backend
docker compose down               # stop; add -v to also delete the voice-notes volume
```

- Voice notes go to the `voice-notes` volume, unless `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY` is
  set in `.env`, in which case they go to ImageKit.
- Chrome and Firefox accept Secure cookies on `http://localhost`, so `COOKIE_SECURE=true`
  works there. Use `false` for Safari, or to reach the site over plain HTTP from another
  device.
- Both containers run as non-root users, with read-only filesystems and no extra Linux
  capabilities.

Images can also be built on their own:

```bash
docker build -t something-nothing-backend backend
docker build -t something-nothing-frontend \
    --build-context content=backend/src/main/resources/content frontend
```

## Database

One small table holds her journey: a JSON state (sections reached, theme, notes opened,
constellation, gift, sealed) plus the certificate number and issue date. Flyway creates it
on start-up; there is nothing to run by hand.

- **Locally:** leave `DB_*` unset. The backend uses an H2 file in `backend/data/`
  (git-ignored). Delete that folder to start over.
- **Docker Compose:** a `db` container runs PostgreSQL 17 with a `db-data` volume. Set
  `DB_PASSWORD` in `.env`; Compose sets `DB_URL` and `DB_USERNAME`.
- **Production:** any PostgreSQL works. A free Neon or Render Postgres database is plenty:
  set `DB_URL` (with `sslmode=require`), `DB_USERNAME` and `DB_PASSWORD` on the backend.

Sessions and login rate limits still live in memory, and the copy is still a JSON file.
[ADR-020](docs/DECISIONS.md) explains the choice.

## Checks: tests, lint, types, build

```bash
# Frontend
cd frontend
npm run lint            # ESLint, including accessibility rules
npm run typecheck       # TypeScript
npm test                # Vitest + Testing Library
npm run build           # production build → frontend/dist
npm run format:check    # Prettier (npm run format to fix)
npm run check           # lint + typecheck + test + build

# Backend
cd backend
./mvnw test             # unit and integration tests (Windows: .\mvnw.cmd test)
```

The frontend tests also check that `site-content.json` matches its schema. So after editing
the copy, run `npm test` in `frontend/`.

## Deployment

The simplest path is the Compose setup on any machine or VM with Docker:

1. Copy the repo and a filled-in `.env` to the server. **Never commit `.env`.**
2. In `.env`, set:
   - `COOKIE_SECURE=true`
   - the visitor hash, and the owner hash if you want `/admin`
   - `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY`, if voice notes should go to ImageKit
3. Run `docker compose up --build -d`.
4. Put an **HTTPS** proxy in front of the published port (Caddy, nginx, a Cloudflare
   Tunnel, or the platform's load balancer). The containers speak plain HTTP, and Secure
   cookies need HTTPS.
5. If that proxy sets `X-Forwarded-For`, make the bundled nginx trust it (`set_real_ip_from`
   in `frontend/nginx/default.conf.template`). Otherwise every visitor shares one
   rate-limit bucket.
6. If voice notes go to ImageKit, do one real check after deploying. Record and send a
   note, play it at `/admin`, then delete it.

**Without Docker:**
1. Build the frontend (`npm run build`).
2. Copy `frontend/dist/*` to `backend/src/main/resources/static/`.
3. Run `./mvnw package`.
4. Run the jar with the same environment variables.

The backend then serves the app itself from the same origin.

## Security notes

The single-visitor login is a **puzzle, not a vault**. The clue is on the entry screen by
design, and the input is case-insensitive. It keeps out strangers who stumble on the link,
and that's all it is for. Behind it is only the site's copy and the voice-note form.

What protects the site:
- Passwords are stored only as BCrypt hashes.
- Server-side sessions use HttpOnly, SameSite=Strict, Secure cookies, and the session id
  changes on login.
- CSRF tokens are required on every state-changing request.
- Login failures get a generic message and are rate-limited per address.
- The owner is a separate account with a stricter limit and a case-sensitive password
  of at least 12 characters.
- A strict Content Security Policy and other security headers, `noindex`, and CORS
  closed by default.
- No secrets are hard-coded or logged.

The full list, and the honest limitations, are in [docs/SECURITY.md](docs/SECURITY.md).

## Voice notes: privacy, storage and deletion

**Consent**
- Nothing is recorded until she presses **Start recording**.
- The microphone is released when recording stops, and recording also stops if the tab
  is hidden.
- Nothing is sent until she presses **Send** and then confirms it.
- She can skip the whole step.

**Checks on every upload**
- Login and a CSRF token are required.
- Only WebM, Ogg or MP4 audio is accepted, and the file's first bytes must match its type.
- There are size and duration limits, and a cap on how many recordings are kept.

**Storage**
- **Local folder:** files named by random server-made ids, outside anything web-served.
- **ImageKit:**
  - each recording is a **private** file in one folder
  - its details (duration, expiry) are tags
  - the backend downloads audio through a one-minute signed URL and streams it only to
    the logged-in owner
  - no URL is ever given to a browser
- The ImageKit private key can manage the whole ImageKit account. Keep it only in the
  server's environment, and ideally use an ImageKit account just for this site.

**Deletion**
- Each recording is deleted automatically after `VOICE_NOTES_RETENTION` (default 365 days).
  A purge runs at startup and every hour.
- The owner can delete one at any time from `/admin`.
- To delete everything:
  - local: delete the folder's files
  - Docker: `docker compose down -v`
  - ImageKit: delete the folder in the media library
- Nothing about recordings is logged except their size and length.

## Troubleshooting

| Problem | Fix |
|---|---|
| Backend won't start: "VISITOR_PASSWORD_HASH must be set" or "must be a BCrypt hash" | Set both visitor variables in `.env`. The hash must come from the hash tool, whole, in single quotes |
| Docker Compose warns "The `xyz` variable is not set" | A hash in `.env` isn't single-quoted, so Compose is reading its `$` parts as variables |
| Login always fails with the right password | The visitor password must be the clue word (`something` by default), and the hash must be of that word |
| Login says "Something went wrong on our side", or you land back on the entry screen | Secure cookies over plain HTTP: the browser drops the CSRF and session cookies. Set `COOKIE_SECURE=false` locally, or use HTTPS |
| "That is a lot of tries in a row" | The login rate limit. Wait for the window (15 minutes by default) or restart the backend |
| Frontend dev server shows "Could not reach the door" | The backend isn't running, or `VITE_DEV_API_TARGET` points to the wrong place |
| Afterparty says "Sending is not set up" | Set `VOICE_NOTES_DIR` or `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY` and restart the backend |
| "The microphone is blocked" | Allow the microphone for the site in the browser. Recording needs HTTPS or `localhost` |
| Voice notes fail with ImageKit | Check the backend log for `ImageKit upload failed with HTTP <code>`. 401 means a wrong key; 403 means the plan's storage or upload limit |
| `/admin` login always fails | `OWNER_USERNAME` and `OWNER_PASSWORD_HASH` must both be set. The password is case-sensitive |
| Port 8080 already in use | Set `HTTP_PORT` (Compose) or `PORT` (backend run locally) |
| Hash tool command fails in PowerShell | Quote the `-D` arguments: `"-Dexec.mainClass=..."` |

## Known limitations and future ideas

**Limitations**
- Sessions and rate-limit counters are in memory: a restart logs everyone out. Fine for
  one instance. More than one would need shared session storage.
- Progress is per browser and per device, on purpose.
- The recording length is reported by the browser, not decoded on the server. The size
  limit is the real cap.
- The ImageKit storage was built from ImageKit's API documentation and tested against a
  fake of its API, not a live account. Do the one-time real check above.
- The certificate PDF is a 300 dpi image of the drawing, so its text isn't selectable.
- There are no screenshots in the repo yet.

**Future ideas** (only if needed)
- Add screenshots.
- Two-factor login for the owner.
- An email or push notification to the owner when a voice note arrives.

## Docs

- [docs/CONTEXT.md](docs/CONTEXT.md): rules and current status
- [docs/PRD.md](docs/PRD.md): what was built, and why
- [docs/DECISIONS.md](docs/DECISIONS.md): architecture decision records
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is organised
- [docs/API.md](docs/API.md): every endpoint
- [docs/SECURITY.md](docs/SECURITY.md): protections, deleting data, known limitations
