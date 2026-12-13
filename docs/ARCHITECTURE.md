# Architecture

## Overview

```
Browser ──HTTPS──▶ (host's TLS proxy) ──▶ frontend: nginx
                                           ├── the built React app        static, CSP + security headers
                                           ├── /actuator/health  ─┐
                                           └── /api/**  ──────────┴──▶ backend: Spring Boot (internal only)
                                                                        ├── /api/auth/*     visitor login (public)
                                                                        ├── /api/content    visitor only
                                                                        ├── /api/voice-notes visitor only
                                                                        ├── /api/admin/*    owner only
                                                                        └── voice-note storage: local folder or private ImageKit files
```

- **Docker Compose** runs the two containers (ADR-017). Only nginx is published.
- **Without Docker**, the backend can serve a built frontend from the same origin too
  (`web/FrontendConfig`: hashed assets cached for a year, the app shell revalidated,
  unknown extension-less paths fall back to `index.html`).
- **In development**, Vite (`:5173`) proxies `/api` to the backend (`:8080`), so the browser
  still sees a single origin.
- There is no database (ADR-018).
## Journey and routes

| Route | Screen | Guard |
|---|---|---|
| `/` | Entry checkpoint (`features/login`) | Logged in → `/hello` (first visit) or `/space` |
| `/hello` | Disclaimer (`features/intro`) | Session required |
| `/hello/welcome` | Welcome animation + 3D backdrop | Session required |
| `/space` | Main experience (`features/experience`) | Session required |
| `/finale` | Challenge → certificate → voice note → closing (`features/finale`) | Session required; opens once all six chapters are done |
| `/admin` | Owner's voice-note review (`features/admin`) | Its own owner login; outside the visitor guard |

- The guards are React Router loaders (`features/auth/session.ts`) that ask
  `/api/auth/session`. The backend enforces the same rules on every private API, so the
  frontend guard is only for user experience.
- `ProtectedLayout` loads the private content once for the whole private area.
- `RouteTransition` cross-fades between pages.

## Auth flow

1. `GET /api/auth/session` returns `{ authenticated }` and sets the `XSRF-TOKEN` cookie.
2. `POST /api/auth/login` sends `{ username, password }` with an `X-XSRF-TOKEN` header.
   - Both values are trimmed and lower-cased, then checked against the BCrypt hash.
   - On success the session ID is rotated, a new CSRF token is issued, and the server
     sets an `sn_session` cookie (HttpOnly, SameSite=Strict, Secure in production).
   - On failure: a generic 401, or a 429 with `Retry-After` once the rate limit is hit.
3. Any private API call without a session returns 401. The frontend then returns to `/`.

## API

Every endpoint, its role, request and responses: [API.md](API.md). Security measures,
deletion and known limitations: [SECURITY.md](SECURITY.md).

## Frontend (`frontend/src/`)

| Path | What goes there |
|------|-----------------|
| `app/` | Routes, layouts (`RootLayout`, `ProtectedLayout`), `ProgressProvider` (saved progress as React state), `RouteTransition`, not-found page, Motion setup |
| `content/` | `schema.ts` (shape of the private content), `ids.ts` (chapter / mood / activity / sticker ids, zod-free), `ContentProvider` (loads it), `public.ts` (pre-login copy) |
| `features/auth/` | Session check, login call, route guards |
| `features/login/` | Entry checkpoint |
| `features/intro/` | Disclaimer, welcome, `PaperScene` (three.js) + `WelcomeBackdrop` (2D fallback) |
| `features/experience/` | `ExperiencePage` (one scrolling page), `ExperienceHeader` (nav + progress), `ChapterSection` (locked / open / done shell) |
| `features/experience/chapters/` | One component per chapter body: Space, Happiness, Fun, Cinema, Surprise, Note |
| `features/experience/activities/` | The six Fun Zone games (`VibePicker`, `ThisOrThat`, `WouldYouRather`, `PersonalityQuiz`, `FortuneGenerator`, `ComplimentRoast`), registered in `FunChapter`'s `ACTIVITIES` map. Also `scoring.ts` (pure result logic) and `ChoiceButton` |
| `features/finale/` | `FinalePage` (steps and saved progress), `Challenge`, `CertificateStep` + `CertificatePreview` (HTML likeness), `certificate.ts` (shared model), `certificatePdf.ts` (pdf-lib, lazy), `Afterparty` + `useRecorder` (MediaRecorder), `voice.ts` |
| `features/admin/` | `AdminPage` (owner login, list with players, delete with confirmation), `adminApi.ts` (response parsing) |
| `features/experience/surprise/` | `art.ts` (canvas drawing for the downloadable card, wallpapers and stickers), `Sticker` (matching SVG preview), `MysteryGift` (CSS 3D box puzzle) |
| `ui/` | `Button`/`ButtonLink`, `Container`, `Eyebrow`, `Reveal`, `StatusMessage` |
| `lib/` | `api.ts` (fetch + CSRF), `progress.ts` (localStorage + unlock rules), `random.ts` (shuffles, no-repeat `Deck`), `useFocusOn.ts`, `scroll.ts`, `device.ts`, `text.ts`, `cx.ts`, `format.ts` |
| `styles/index.css` | Tailwind import, design tokens, keyframes, base styles, paper grain, reduced motion |
| `test/` | Setup, `renderRoute`, `mockApi` (an in-memory fake backend) |

Tests sit next to the code they cover (`*.test.ts(x)`).

## Backend (`backend/src/main/java/app/somethingnothing/`)

| Package | What goes there |
|---------|-----------------|
| (root) | `BackendApplication` |
| `config` | `SecurityConfig`: access rules per role, CSRF, CORS (closed by default), headers (CSP, HSTS, Permissions-Policy, noindex), the two login managers (`LoginManagers`) and rate limiters |
| `auth` | `AuthController` (visitor), `SessionLogin` (shared login steps: rate limit, check, session rotation, fresh CSRF token), `LoginAttemptLimiter`, `VisitorProperties` / `OwnerProperties` (validated at startup), `Credentials` (normalisation, quote handling), `HashPassword` (CLI tool, `--owner` for the exact-case owner password) |
| `admin` | `OwnerAuthController` (owner session + login), `AdminVoiceNoteController` (list, stream with Range support, delete) |
| `content` | `ContentController`: serves `resources/content/site-content.json` (parsed at startup, `no-store`) |
| `voice` | `VoiceNoteController` (config + upload), `VoiceNoteStore` with three implementations chosen by `VoiceNoteConfig`: `LocalVoiceNoteStore` (private folder, atomic writes), `ImageKitVoiceNoteStore` (private ImageKit files, details in tags) over `HttpImageKitApi` (upload, list, delete, signed downloads; no SDK), `DisabledVoiceNoteStore`. Also `AudioType` (content type + magic-byte check), `VoiceNoteRetention` (hourly purge), `UploadLimitAdvice` |
| `web` | `FrontendConfig`: serves a bundled frontend when there is one (not used in Docker, where nginx does it) |

## Deployment files

| File | What it does |
|---|---|
| `backend/Dockerfile` | Maven build → JRE image, non-root user (uid 10001) |
| `frontend/Dockerfile` | Node build → unprivileged nginx. Needs the `content` build context for the type check |
| `frontend/nginx/` | Server config (proxy, caching, SPA fallback) and the security headers |
| `docker-compose.yml` | Both services, health checks, read-only filesystems, a `voice-notes` volume |

## Experience and progress

- `/space` is one continuous page with six chapters, in `CHAPTER_IDS` order.
- A chapter is **locked** until the one before it is done. A locked chapter shows a short
  teaser and isn't linked from the nav.
- **Open** chapters show their body and a "Continue" button. Pressing it marks the chapter
  done and scrolls to the next one.
- **Done** chapters stay fully usable, so everything can be revisited.
- Progress (chapters done, mood, kept memos, whether the intro was seen) is stored in
  `localStorage` under `something-nothing:progress:v1`.
  - It is parsed field by field, so a corrupt or old value falls back to safe defaults.
  - `ProgressProvider` keeps it as React state.
- Nothing depends on animation: the cinema has Play/Pause and a transcript, and every
  control is a real button, link or radio.
- The Surprise Room's downloads are drawn on a `<canvas>` in the browser (ADR-010).
  No server or third-party service is involved.

### Fun Zone and mystery gift

- **The game shelf** follows the WAI-ARIA tabs pattern (the arrow keys, Home and End move
  between games).
  - Hidden games stay mounted, so switching tabs never loses a game in progress.
  - Game state is local React state and isn't saved; replaying is always one button away.
- **Randomness:**
  - Fortunes and compliments/roasts are dealt from a shuffled `Deck`: no repeats until
    every item has come up, and never the same one twice in a row.
  - Scoring lives in pure functions (`scoring.ts`) with unit tests. Quiz ties go to the
    most recent of the tied answers.
- **Focus:** when a game moves to a new screen (summary, result, next question), focus
  moves to its heading (`useFocusOn`). Choice buttons that stay in place keep focus.
- **The mystery gift** is a CSS 3D box (ADR-012).
  - It turns with the buttons, the arrow keys, or a drag or swipe.
  - Hints come one at a time, and after the last one an "open it anyway" button appears,
    so it can't dead-end.

## Design system

- **Palette** (tokens in `styles/index.css`): ivory, cream, blush, dusty rose, berry,
  burgundy ink, lavender.
  - Text colours are contrast-checked against WCAG AA.
  - `rose`, `blush` and `lavender` are decorative only and never used for text.
- **Type:** Fraunces (display, variable optical size) + Manrope (body). Both are self-hosted
  through Fontsource, so there are no third-party font requests.
- **Chapters:** each has one surface and one accent (`features/experience/chapterThemes.ts`).
  The cinema chapter goes dark.

## Performance principles

- Everything behind the entry screen is a lazy route chunk, including zod and the content
  schema.
- Motion runs through `LazyMotion`, and its animation features load after first paint.
- Scroll-linked effects use Motion's `useScroll` or IntersectionObserver. There are no
  React re-renders on scroll.
- Animate only `transform`, `opacity` and `filter`.
- **3D:**
  - written in plain three.js (ADR-008)
  - prefetched while the disclaimer is open
  - pixel ratio capped at 1.5
  - render loop pauses when the tab is hidden or the canvas is off-screen
  - skipped entirely for reduced motion, data saver, weak devices or no WebGL, with a
    2D SVG fallback in its place

**Sizes (Phase 06 production build, gzip):**

| Chunk | Size |
|---|---|
| Entry (includes the entry checkpoint) | ~122 KB |
| Content provider + zod | ~25 KB |
| Motion features | ~21 KB |
| Disclaimer / welcome pages | ~1 / ~2 KB |
| Experience page (all six chapters, six games, mystery gift) | ~17 KB |
| Finale page | ~6 KB |
| Admin page (owner only) | ~3 KB |
| Certificate PDF builder (pdf-lib; loaded only on Download) | ~177 KB |
| Welcome 3D scene (lazy, capable devices only) | ~132 KB |
| CSS | ~13 KB |
