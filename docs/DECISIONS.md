# Decision Log

A short record of each decision: what was decided, and why. Add new entries at the bottom.
Don't rewrite old ones. If a decision changes, add a new entry that supersedes the old one.

---

## ADR-001: Frontend stack

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-004

**Decision:** Vite + React + TypeScript, with 3D built using **Three.js** through
**React Three Fiber** (`@react-three/fiber`) and **drei** (`@react-three/drei`).
Animation uses **GSAP** (timelines and scroll-driven animation) and **Lenis** (smooth scrolling).
Post-processing, if needed, uses `@react-three/postprocessing`.

**Why:**
- React Three Fiber is the most productive way to build interactive 3D in React. Scenes are
  components, and events like clicks and hover just work on meshes.
- drei ships ready-made helpers (text, environment maps, scroll controls, loaders), so we
  don't have to build them ourselves.
- Vite gives near-instant dev reloads and a small, optimized static build.
- GSAP and Lenis are the standard pair for buttery scroll animation.
- TypeScript catches mistakes early, which matters when tuning lots of animation and 3D parameters.

**Alternatives considered:**
- *Next.js*: SSR and routing aren't needed for a single static experience, and it adds complexity.
- *Plain Three.js*: more boilerplate, and harder to keep UI and 3D in sync.
- *Spline embeds*: quick to set up but heavy, less controllable and harder to tune for speed.

---

## ADR-002: No backend (for now)

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-005

**Decision:** Ship as a static frontend only. No `backend/` folder until there's a real need.

**Why:** Everything planned so far (3D, animation, games, messages) runs fully in the
browser. A backend would add hosting cost and upkeep for no benefit.

**Revisit if:** we want features like her sending replies back, a shared guestbook, or
content that updates remotely. Then add `backend/`, or use a hosted service.

---

## ADR-003: Work on `main`, no CI

- **Date:** 2026-12-13
- **Status:** Accepted

**Decision:** All work is committed directly to `main` in small, frequent commits. No CI pipeline.

**Why:** It's a single-developer personal project. Branches and CI would be overhead with no payoff.

---

## ADR-004: Frontend stack, revised

- **Date:** 2026-12-13
- **Status:** Accepted (supersedes ADR-001)

**Decision:**
- React 19 + TypeScript + Vite.
- **Tailwind CSS v4** for styling, with design tokens in `src/styles/index.css`.
- **Motion for React** for animation, used through `LazyMotion` + `m.*` with lazily loaded features.
- **React Router** for routes.
- **zod** for validating the content file.
- React Three Fiber is used only for two moments (the welcome and the mystery gift).
  Each one is lazy-loaded and has a 2D fallback.
- No GSAP and no Lenis.

**Why:**
- The product brief asks for restrained, purposeful motion and no scroll-jacking. Lenis
  replaces native scrolling, so it was dropped.
- Motion handles reveals, transitions and reduced-motion support with one dependency.
- Most of the site is typography, layout and 2D motion. Full-time 3D would cost load time
  and battery for little gain.

**Tooling notes:**
- TypeScript is pinned to 6.0 because `typescript-eslint` does not support TS 7 yet.
- ESLint is on 9 because `eslint-plugin-jsx-a11y` does not support ESLint 10 yet.

---

## ADR-005: Small Spring Boot backend, no database

- **Date:** 2026-12-13
- **Status:** Accepted (supersedes ADR-002)

**Decision:**
- Java 25 + Spring Boot 4.2, built with the Maven wrapper.
- In production the backend serves the built frontend from the same origin.
- No PostgreSQL and no Redis.
- Sessions live in memory.
- Login rate limiting is an in-memory counter.
- Voice-note details are stored as a JSON file next to each recording.

**Why:**
- A real login gate needs a server. A frontend-only password check protects nothing.
- Private copy must not sit in the public JavaScript bundle, so it is served by
  `GET /api/content` and readable only after login.
- Voice notes need private storage that the owner can review and delete.
- There is exactly one visitor and one owner, so a database would be pure overhead.
  Revisit only if a real need appears.
- Serving everything from one origin means no CORS setup and simpler cookies.

---

## ADR-006: Where content lives

- **Date:** 2026-12-13
- **Status:** Accepted

**Decision:** There are two content files:
- `backend/src/main/resources/content/site-content.json` holds the private copy: everything
  shown after login. Its shape is defined once, in `frontend/src/content/schema.ts`.
- `frontend/src/content/public.ts` holds the public copy (the entry screen and generic UI
  labels). This ships in the bundle, so it never contains anything personal.

**Why:** It's still one easy file to edit, but private copy is only served after login.
A frontend test validates the real JSON against the schema, so an editing mistake fails
`npm test` before it can reach the site.

---

## ADR-007: Phase order and hosting defaults

- **Date:** 2026-12-13
- **Status:** Accepted

**Decision:**
- The minimal real login (login, session check, protected content) is built in Phase 02,
  not Phase 06, so there is never a fake gate.
- Voice notes are stored in a local folder in development and in a private S3-compatible
  bucket (e.g. Cloudflare R2) in production.
- A minimal owner-only `/admin` page lets the owner listen to and delete voice notes.
