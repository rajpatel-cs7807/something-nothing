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
                                                                        ├── /api/journey    visitor only ──▶ PostgreSQL (H2 file locally)
                                                                        ├── /api/admin/*    owner only
                                                                        └── voice-note storage: local folder or private ImageKit files
```

- **Docker Compose** runs nginx, the backend and PostgreSQL (ADR-017, ADR-020). Only nginx
  is published.
- **Without Docker**, the backend can serve a built frontend from the same origin too
  (`web/FrontendConfig`: hashed assets cached for a year, the app shell revalidated,
  unknown extension-less paths fall back to `index.html`).
- **In development**, Vite (`:5173`) proxies `/api` to the backend (`:8080`), so the browser
  still sees a single origin.
- Her journey is stored in one database row (ADR-020).

## Journey and routes

| Route                                           | Screen                                                         | Guard                                          |
| ----------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------- |
| `/`                                             | Entry checkpoint (`features/login`)                            | Logged in → `/journey`                         |
| `/journey`                                      | The whole experience (`features/journey`)                      | Session required                               |
| `/hello`, `/hello/welcome`, `/space`, `/finale` | Old addresses; redirect to `/journey`                          |                                                |
| `/admin`                                        | Owner's review: voice notes and her journey (`features/admin`) | Its own owner login; outside the visitor guard |

- The guards are React Router loaders (`features/auth/session.ts`) that ask
  `/api/auth/session`. The backend enforces the same rules on every private API, so the
  frontend guard is only for user experience.
- `ProtectedLayout` loads the private content once for the whole private area.
- `RouteTransition` cross-fades between top-level areas.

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

| Path                          | What goes there                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/`                        | Routes, layouts (`RootLayout`, `ProtectedLayout`), `RouteTransition`, not-found page, Motion setup                                                                                                                                                                                                                                                                                                                                                           |
| `content/`                    | `schema.ts` (shape of the private content), `ids.ts` (section, theme and note-kind ids, zod-free), `ContentProvider` (loads it), `public.ts` (pre-login copy), `admin.ts` (owner page copy)                                                                                                                                                                                                                                                                  |
| `features/auth/`              | Session check, login call, route guards                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `features/login/`             | Entry checkpoint                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `features/journey/`           | `JourneyPage` (the page), `JourneyProvider` + `journeyState.ts` (this visit's state in sessionStorage, sent to the server), `stage.tsx` (moment-to-moment state shared by page and 3D: jar, gift, seal press), `scrollProgress.ts` (scroll → section position for the camera), `ChapterRail`, `Backdrop` (3D or still sky), `sky.ts` (constellation helpers)                                                                                                 |
| `features/journey/sections/`  | One component per section, plus `Section` (stage / flow layouts, titles), `HoldToSeal`, `CertificateView`                                                                                                                                                                                                                                                                                                                                                    |
| `features/journey/world/`     | The React Three Fiber scene (lazy): `World`, `CameraRig`, `layout.ts` (station positions and camera shots), `Station` (grows each object in and out), `Thread` (the sparkle ribbon that reshapes per section), `Orb`, `Jar`, `SkyBoard` (shooting stars, see `comets.ts`; `StarHeart` gathers them into a heart), `Charms` (floating toys on the home screen), `Gift`, `Seal`, `Microphone` (reacts to `voice/voiceLevel.ts`), `TextSprite`, `textPoints.ts` |
| `features/journey/keepsakes/` | Canvas drawings: `creation.ts` (the art print), `achievements.ts`, `certificateArt.ts` + `certificateModel.ts`, `certificatePdf.ts` (pdf-lib, lazy), `coupon.ts` (the sky game's treat coupon), `canvasText.ts` (wrapping and fitting so nothing clips)                                                                                                                                                                                                      |
| `features/journey/voice/`     | `Afterparty`, `useRecorder` (MediaRecorder), `voice.ts`                                                                                                                                                                                                                                                                                                                                                                                                      |
| `features/admin/`             | `AdminPage` (owner login, voice notes), `ActivityPanel` + `activityLog.ts` (her visits as timelines, online status), `MessagesPanel`, `JourneyPanel` (her progress, reset), `adminApi.ts`                                                                                                                                                                                                                                                                    |
| `ui/`                         | `Button`/`ButtonLink`, `Container`, `StatusMessage`                                                                                                                                                                                                                                                                                                                                                                                                          |
| `lib/`                        | `api.ts` (fetch + CSRF), `activity.ts` (the activity log's browser side: visit id, `track`, batching), `random.ts` (no-repeat `Deck`), `useFocusOn.ts`, `scroll.ts`, `device.ts`, `text.ts`, `download.ts`, `cx.ts`                                                                                                                                                                                                                                          |
| `styles/index.css`            | Tailwind import, design tokens, keyframes, base styles, film grain, reduced motion                                                                                                                                                                                                                                                                                                                                                                           |
| `test/`                       | Setup, `renderRoute`, `mockApi` (an in-memory fake backend)                                                                                                                                                                                                                                                                                                                                                                                                  |

Tests sit next to the code they cover (`*.test.ts(x)`).

## Backend (`backend/src/main/java/app/somethingnothing/`)

| Package    | What goes there                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (root)     | `BackendApplication`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `config`   | `SecurityConfig`: access rules per role, CSRF, CORS (closed by default), headers (CSP, HSTS, Permissions-Policy, noindex), the two login managers (`LoginManagers`) and rate limiters                                                                                                                                                                                                                                                                       |
| `auth`     | `AuthController` (visitor), `SessionLogin` (shared login steps: rate limit, check, session rotation, fresh CSRF token), `LoginAttemptLimiter`, `VisitorProperties` / `OwnerProperties` (validated at startup), `Credentials` (normalisation, quote handling), `HashPassword` (CLI tool, `--owner` for the exact-case owner password)                                                                                                                        |
| `admin`    | `OwnerAuthController` (owner session + login), `AdminVoiceNoteController` (list, stream with Range support, delete), `AdminJourneyController` (view, reset), `AdminActivityController` (read, clear)                                                                                                                                                                                                                                                        |
| `activity` | `ActivityController` (`POST /api/activity`: validated batches, timed by the server), `ActivityRepository` (JDBC, capped at 20,000 rows)                                                                                                                                                                                                                                                                                                                     |
| `journey`  | `JourneyController` (`GET`/`PUT /api/journey`, certificate number), `JourneyRepository` (JDBC, one row), `JourneyState` (validated shape); Flyway migration in `resources/db/migration`                                                                                                                                                                                                                                                                     |
| `content`  | `ContentController`: serves `resources/content/site-content.json` (parsed at startup, `no-store`)                                                                                                                                                                                                                                                                                                                                                           |
| `voice`    | `VoiceNoteController` (config + upload), `VoiceNoteStore` with three implementations chosen by `VoiceNoteConfig`: `LocalVoiceNoteStore` (private folder, atomic writes), `ImageKitVoiceNoteStore` (private ImageKit files, details in tags) over `HttpImageKitApi` (upload, list, delete, signed downloads; no SDK), `DisabledVoiceNoteStore`. Also `AudioType` (content type + magic-byte check), `VoiceNoteRetention` (hourly purge), `UploadLimitAdvice` |
| `web`      | `FrontendConfig`: serves a bundled frontend when there is one (not used in Docker, where nginx does it)                                                                                                                                                                                                                                                                                                                                                     |

## Deployment files

| File                  | What it does                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `backend/Dockerfile`  | Maven build → JRE image, non-root user (uid 10001)                                                          |
| `frontend/Dockerfile` | Node build → unprivileged nginx. Needs the `content` build context for the type check                       |
| `frontend/nginx/`     | Server config (proxy, caching, SPA fallback) and the security headers                                       |
| `docker-compose.yml`  | frontend, backend and PostgreSQL, health checks, read-only filesystems, `voice-notes` and `db-data` volumes |

## The journey

- `/journey` is one page of eight sections (`SECTION_IDS`). Nothing is locked; the chapter
  rail (desktop) or the "03 / 08" menu (phones) jumps to any section.
- **The 3D world** is a fixed canvas behind the page (ADR-021).
    - `scrollProgress` turns the native scroll position into "section index + fraction"; the
      camera holds each section's shot, then eases to the next. No scroll hijacking.
    - The canvas listens for clicks on the whole page (`eventSource`), so objects behind
      the text can be tapped; `meantForPage` ignores clicks on real page controls.
    - Per-frame values (camera, seal press, particle uniforms) live in refs, never in state.
- **Shared state:** `JourneyProvider` holds the saved journey (debounced `PUT`, local
  copy, merge on load); `StageProvider` holds what is only live while she's here. Both
  are React context, which R3F bridges into the canvas.
- **Accessibility:** every 3D action has a button; the seal can be held with Space or
  Enter; the flat fallback (`worldMode`) replaces the sky board with an SVG pad.
- **Keepsakes:** the art print (2400×3000 PNG) and the certificate (A4 at 300 dpi, then a
  PDF) are drawn on a canvas in the browser after the fonts load; text wraps and shrinks
  to fit, so nothing clips. The certificate's findings come from her saved journey.
- **The letter and the ending** are plain DOM, not 3D: the letter comes out of a CSS 3D
  envelope (two-sided flap, `preserve-3d`), and on wide screens the ending pins a board of
  polaroids (`ending.memories`) near the top, clear of the 3D heart, each linking back to
  its section.

## Design system

- **Palette** ("midnight and marigold", tokens in `styles/index.css`): night, dusk and
  plum surfaces; cream and mist text; marigold accent; ember and rose for warmth. Text
  colours are contrast-checked against night.
- **Type:** Bricolage Grotesque (display, very large), Fraunces italic (accents, the note),
  Manrope (body). Self-hosted through Fontsource.
- Few cards and no glass: type, light and the 3D objects carry the design. Primary
  buttons are marigold pills; secondary actions are underlined text.

## Performance principles

- Everything behind the entry screen is a lazy route chunk, including zod and the content
  schema. The 3D world, pdf-lib and the keepsake code are separate lazy chunks.
- Motion runs through `LazyMotion`, and its animation features load after first paint.
- No React re-renders on scroll: scroll position is read by the render loop.
- **3D:**
    - React Three Fiber + drei (ADR-021), lazy-loaded only where `canRender3D()` passes
    - pixel ratio capped (1.75 desktop, 1.5 phones; drops to 1 if frame rate falls)
    - fewer particles and no antialiasing on phones
    - objects outside their section are hidden
    - reflections come from a one-time local environment (no image downloads)
    - skipped for reduced motion, data saver, weak devices or no WebGL; a still SVG sky
      replaces it, and a scene error falls back the same way
