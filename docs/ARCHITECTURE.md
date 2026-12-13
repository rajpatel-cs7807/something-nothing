# Architecture

## Overview

```
Browser ──HTTPS──▶ Spring Boot (single process / container)
                    ├── serves the built React app           (production)
                    ├── /actuator/health                     public
                    ├── /api/content                         private copy (login required from Phase 02)
                    ├── /api/auth/*, /api/voice, /api/admin  added in later phases
                    └── private voice-note storage           (local folder or private bucket)
```

In development, Vite (`:5173`) proxies `/api` to the backend (`:8080`), so the browser
still sees a single origin, just like production.

## Frontend (`frontend/src/`)

| Path | What goes there |
|------|-----------------|
| `app/` | Routes, root layout, not-found page, Motion setup |
| `content/` | `schema.ts` (shape of the private content), `ContentProvider` (loads it), `public.ts` (pre-login copy) |
| `features/<name>/` | One folder per part of the journey: `start` (entry screen), `experience` (chapters), and later `intro`, `finale`, `admin` |
| `ui/` | Reusable building blocks: `Button`/`ButtonLink`, `Container`, `Eyebrow`, `Reveal`, `StatusMessage` |
| `lib/` | Small helpers: `api.ts` (fetch + validation), `cx.ts`, `format.ts` |
| `styles/index.css` | Tailwind import, design tokens, base styles, paper grain, reduced-motion rules |
| `test/` | Test setup and helpers |

Tests sit next to the code they cover (`*.test.ts(x)`).

## Backend (`backend/src/main/java/app/somethingnothing/`)

| Package | What goes there |
|---------|-----------------|
| (root) | `BackendApplication` |
| `content` | `ContentController`: serves `resources/content/site-content.json` (parsed at startup, `no-store`) |

New packages arrive with features: `auth`, `voice`, `admin`.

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

- Everything behind the entry screen is a lazy route chunk.
- Motion runs through `LazyMotion`, and its animation features load after first paint.
- Scroll-linked effects use Motion's `useScroll` (passive, frame-synced) or
  IntersectionObserver. There are no React re-renders on scroll.
- Animate only `transform` and `opacity`.
- 3D (two moments only) will be lazy-loaded, capped in pixel ratio, paused off-screen,
  and replaced by a 2D fallback when motion is reduced or the device is weak.

**Baseline (Phase 01 production build, gzip):**

| Chunk | Size |
|---|---|
| Entry | ~116 KB (mostly React + React Router) |
| Experience route | ~30 KB |
| Motion features | ~21 KB |
| CSS | ~9 KB |
