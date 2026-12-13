# Decision Log

A short record of each decision: what was decided, and why. Add new entries at the bottom.
Don't rewrite old ones. If a decision changes, add a new entry that supersedes the old one.

---

## ADR-001: Frontend stack

- **Date:** 2026-12-13
- **Status:** Accepted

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
- **Status:** Accepted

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
