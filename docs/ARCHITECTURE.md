# Architecture

## Overview

```
Browser ──HTTPS──▶ Spring Boot (single process / container)
                    ├── serves the built React app           (production, later phase)
                    ├── /actuator/health                     public
                    ├── /api/auth/session · login · logout   public (CSRF-protected POSTs)
                    ├── /api/content                         private copy (session required)
                    ├── /api/voice, /api/admin               added in later phases
                    └── private voice-note storage           (local folder or private bucket)
```

In development, Vite (`:5173`) proxies `/api` to the backend (`:8080`), so the browser
still sees a single origin, just like production.

## Journey and routes

| Route | Screen | Guard |
|---|---|---|
| `/` | Entry checkpoint (`features/login`) | Logged in → `/hello` (first visit) or `/space` |
| `/hello` | Disclaimer (`features/intro`) | Session required |
| `/hello/welcome` | Welcome animation + 3D backdrop | Session required |
| `/space` | Main experience (`features/experience`) | Session required |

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

## Frontend (`frontend/src/`)

| Path | What goes there |
|------|-----------------|
| `app/` | Routes, layouts (`RootLayout`, `ProtectedLayout`), `RouteTransition`, not-found page, Motion setup |
| `content/` | `schema.ts` (shape of the private content), `ContentProvider` (loads it), `public.ts` (pre-login copy) |
| `features/auth/` | Session check, login call, route guards |
| `features/login/` | Entry checkpoint |
| `features/intro/` | Disclaimer, welcome, `PaperScene` (three.js) + `WelcomeBackdrop` (2D fallback) |
| `features/experience/` | Chapters, header |
| `ui/` | `Button`/`ButtonLink`, `Container`, `Eyebrow`, `Reveal`, `StatusMessage` |
| `lib/` | `api.ts` (fetch + CSRF), `progress.ts` (localStorage), `device.ts`, `text.ts`, `cx.ts`, `format.ts` |
| `styles/index.css` | Tailwind import, design tokens, keyframes, base styles, paper grain, reduced motion |
| `test/` | Setup, `renderRoute`, `mockApi` (an in-memory fake backend) |

Tests sit next to the code they cover (`*.test.ts(x)`).

## Backend (`backend/src/main/java/app/somethingnothing/`)

| Package | What goes there |
|---------|-----------------|
| (root) | `BackendApplication` |
| `config` | `SecurityConfig`: access rules, CSRF, headers (CSP, Permissions-Policy…), session strategy, visitor user |
| `auth` | `AuthController`, `LoginAttemptLimiter`, `VisitorProperties` (validated at startup), `Credentials` (normalisation), `HashPassword` (CLI tool) |
| `content` | `ContentController`: serves `resources/content/site-content.json` (parsed at startup, `no-store`) |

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

**Sizes (Phase 02 production build, gzip):**

| Chunk | Size |
|---|---|
| Entry (includes the entry checkpoint) | ~121 KB |
| Content provider + zod | ~25 KB |
| Motion features | ~21 KB |
| Disclaimer / welcome / experience pages | ~1 / ~2 / ~5 KB |
| Welcome 3D scene (lazy, capable devices only) | ~132 KB |
| CSS | ~10 KB |
