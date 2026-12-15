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

- _Next.js_: SSR and routing aren't needed for a single static experience, and it adds complexity.
- _Plain Three.js_: more boilerplate, and harder to keep UI and 3D in sync.
- _Spline embeds_: quick to set up but heavy, less controllable and harder to tune for speed.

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
  Later revised: plain three.js for the welcome (ADR-008), and CSS 3D for the mystery
  gift (ADR-012).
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
- Voice notes are stored in a local folder in development and in private cloud storage in
  production (ImageKit, ADR-019).
- A minimal owner-only `/admin` page lets the owner listen to and delete voice notes.

---

## ADR-008: Plain three.js for the 3D moments (no React Three Fiber)

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-021

**Decision:** The welcome scene is written against plain three.js with named imports, inside
one React component that owns the renderer and its cleanup. React Three Fiber was tried
and removed.

**Why:**

- React Three Fiber pulls in all of three.js, so unused parts can't be stripped out of the
  bundle. Measured on the same scene: **243 KB gzip with React Three Fiber vs 132 KB with
  plain three.js**.
- For a handful of animated meshes, the plain code is short and easy to follow, and it
  needs no extra dependency.

---

## ADR-009: What the entry checkpoint does and doesn't protect

- **Date:** 2026-12-13
- **Status:** Accepted

**Decision:**

- One visitor credential pair is set through environment variables. Only a BCrypt hash of
  the password is stored.
- Input is normalised (trimmed and lower-cased) on both sides, so "Something " still counts.
- The password clue is visible on the public entry screen, as the brief asks: the
  highlighted letters spell it.

**What this means (stated honestly):**

- Anyone who has the link and solves the clue can get in. The gate keeps out crawlers,
  link previews and casual visitors, but not a determined stranger who has the URL.
- That's acceptable because the private content contains no sensitive personal facts, by
  design: no invented memories, no photos.
- Voice notes are the only truly private data. Playing and deleting them will sit behind a
  **separate owner login** (Phase 06), which is never hinted anywhere.
- Mitigations:
    - the login is rate-limited (20 failures per 15 minutes per client address, configurable)
    - the session cookie is HttpOnly and SameSite=Strict, and Secure in production
    - the login is CSRF-protected and the session ID is rotated at login
    - responses carry a strict CSP and `noindex`
- If the creator wants a stronger gate, they can change `secretWord` to a word sent
  privately alongside the link, and reword the clue copy. No code change is needed.

---

## ADR-010: Surprise Room gifts are drawn in the browser

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-021

**Decision:** The digital card, wallpapers (phone 1179×2556, desktop 2560×1440) and
stickers are drawn on a `<canvas>` in the browser (`features/experience/surprise/art.ts`)
and saved as PNG files.

**Why:**

- No image files to design, store or serve, and nothing leaves the browser.
- The text comes from the content file, so changing the copy changes the downloads.
- The page fonts are reused (after `document.fonts.ready`), so the downloads match the
  site.
- If the browser can't make the image, a friendly message appears and the rest of the
  page keeps working.

---

## ADR-011: Scope split for the Fun Zone and the Mini Cinema

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-021

**Decision:**

- **Fun Zone:** Phase 03 ships the activity framework (an `ACTIVITIES` registry keyed by
  `ACTIVITY_IDS`) and one activity, _Pick your vibe_. The other five games come in
  Phase 04.
- **Mini Cinema:** it uses only original animated-typography scenes. It plays only while
  on screen, can be paused, and has a transcript.

**Why:**

- Phase 04 is dedicated to games, and building them there keeps each phase reviewable.
- No video clips were supplied, and copyrighted media is off the table. Clips can be added
  later if the creator provides their own.

---

## ADR-012: The mystery gift is CSS 3D, not WebGL

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-021

**Context:** ADR-004 named the mystery gift as the second 3D moment, alongside the welcome
scene.

**Decision:** The gift is a box built from CSS 3D transforms (`preserve-3d`, four sides and
a lid), animated with Motion. three.js is still used only for the welcome scene.

**Why:**

- The puzzle depends on reading text printed on the box. CSS keeps that text sharp, and it
  can be selected and translated.
- No WebGL means no extra download (about 130 KB gzip for three.js), no fallback path and
  no GPU cost.
- Every action is a real button, so keyboard and screen-reader use is simple. The box
  itself is decorative and a live region reads out the side that is showing.
- Reduced motion is handled by the global `MotionConfig`.

---

## ADR-013: The certificate is a vector PDF made in the browser

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-021

**Decision:** The certificate PDF is drawn with **pdf-lib** in the browser, using the PDF
standard fonts (Times and Helvetica), on one A4 landscape page.

- pdf-lib is imported only when she presses "Download PDF" (about 177 KB gzip), so it
  never affects page load.
- The on-screen preview is an HTML likeness of the same layout. Both are built from one
  shared model (`certificate.ts`), so the wording can't drift between them.
- The certificate number and date are made once (with `crypto.getRandomValues`) and saved
  in her browser, so every download is identical.

**Why:**

- It's a real PDF: real text that can be selected and searched, sharp at any zoom, and
  correct when printed on A4. It isn't a screenshot.
- Standard fonts are built into every PDF viewer, so nothing is embedded. The file is
  about 5 KB and renders the same in desktop and mobile viewers.
- No server round trip and no personal data leaves the browser.

**Trade-off:** The PDF uses Times rather than the site's Fraunces. Embedding Fraunces
would need font subsetting (fontkit, about 200 KB more) for little gain on paper.

---

## ADR-014: Voice notes are stored in a private local folder

- **Date:** 2026-12-13
- **Status:** Accepted (extended by ADR-015 and ADR-016)

**Decision:**

- `POST /api/voice-notes` stores recordings in the folder named by `VOICE_NOTES_DIR`.
- If that's unset, the feature is off: she can still record and listen back on her
  device, and the page says sending isn't set up. Nothing pretends to upload.

**How it's kept safe:**

- **Access:** login and a CSRF token are required, and same-site cookies apply.
- **Validation:**
    - only WebM, Ogg or MP4 audio, with the declared type and the file's first bytes having
      to agree
    - size limit (`VOICE_NOTES_MAX_SIZE`, default 5 MB, under a hard 10 MB multipart limit)
    - duration limit (`VOICE_NOTES_MAX_SECONDS`, default 120). The recorder stops itself
      at that point. The server checks the reported length but doesn't decode the audio,
      so the size limit is the real cap.
- **Storage:**
    - file names are random UUIDs made by the server, never taken from the client
    - writes are atomic
    - there are no static or public URLs
    - at most `VOICE_NOTES_MAX_COUNT` (default 20) recordings are kept
- **Retention:** each note records an `expiresAt` (`VOICE_NOTES_RETENTION`, default 60
  days). Expired notes are deleted at startup and every hour.
- **Logging:** only the size and length are logged, never the content.
- **In the browser:**
    - the microphone is requested only after she presses Start, and released as soon as
      recording stops
    - recording stops if the tab is hidden
    - sending needs a second, explicit confirmation

**Deletion:** the owner deletes notes from `/admin` (ADR-015). See `SECURITY.md` for every
other way to delete them.

---

## ADR-015: The owner is a separate account with its own role

- **Date:** 2026-12-13
- **Status:** Accepted

**Decision:**

- The owner logs in at `/admin` with `OWNER_USERNAME` / `OWNER_PASSWORD_HASH`. It is a
  second account, not an upgraded visitor.
- Roles are kept apart: the visitor can use `/api/**` except `/api/admin/**`, and the owner
  can use only `/api/admin/**`.
- The owner login has its own authentication manager and a stricter, separate rate limit
  (5 failures per 15 minutes).
- The owner password is case-sensitive, at least 12 characters, and checked exactly as
  typed.
- The owner is optional: with neither variable set, `/admin` always refuses.
- The admin page can list, play and delete voice notes, and nothing else.

**Why:**

- The visitor password is deliberately guessable (ADR-009), so it must never unlock
  recordings.
- Separate managers mean a visitor credential can't be tried against the owner login, or
  the reverse.
- The page is the smallest thing that makes "the owner can review and delete" real.
  Content editing stays in the JSON file (ADR-006).

---

## ADR-016: Production voice notes go to a private S3-compatible bucket (superseded)

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-019 (the creator uses ImageKit)

**Decision:**

- `VOICE_NOTES_S3_*` stores recordings in an S3-compatible bucket: Cloudflare R2, AWS S3,
  or anything with the S3 API. Each note is two objects, `<prefix><id>.<ext>` and
  `<prefix><id>.json`.
- The local folder (`VOICE_NOTES_DIR`) stays for development and single-server hosting.
- Setting both is refused at startup, so it's never unclear where recordings went.
- The AWS SDK uses its small URL-connection HTTP client. The Apache and Netty clients are
  left out.

**Least privilege:**

- The bucket has no public access and no public domain.
- The app's key is scoped to that one bucket with object read and write only. It can't
  list other buckets or change settings.
- The app never hands out object URLs, signed or not. Audio is streamed through
  `/api/admin` to a logged-in owner.

**Why:** Container filesystems are temporary on most hosts. A bucket survives redeploys,
costs nothing at this size, and keeps recordings off the web server.

---

## ADR-017: Two containers: nginx for the frontend, Spring Boot for the API

- **Date:** 2026-12-13
- **Status:** Accepted (amends ADR-005's "the backend serves the frontend")

**Decision:**

- `frontend/Dockerfile` builds the app and serves it with unprivileged nginx. nginx also
  proxies `/api` and `/actuator/health` to the backend.
- `backend/Dockerfile` is the API alone, on a JRE.
- `docker-compose.yml` runs both. Only the frontend port is published.
- nginx sends the same security headers as the backend (CSP and the rest). It caches the
  hashed `/assets` for a year and revalidates the app shell on every visit.
- nginx overwrites `X-Forwarded-For` with the real client address, and the backend runs
  with `FORWARD_HEADERS_STRATEGY=framework`, so login rate limits see real addresses and
  can't be dodged with a forged header.
- The backend can still serve a built frontend itself (`FrontendConfig`). That covers a
  one-process deploy without Docker, if a host needs one.
- CORS stays closed: the proxy keeps everything same-origin.

**Why:**

- Each image does one job and stays small: there's no Node in the API image and no JVM in
  the web one.
- A frontend-only change rebuilds only the frontend.
- nginx is better at static files, compression and caching.
- One origin keeps SameSite=Strict cookies and CSRF simple.

---

## ADR-018: Still no database, and progress stays in the browser

- **Date:** 2026-12-13
- **Status:** Superseded by ADR-020

**Decision:**

- No PostgreSQL, Redis or any other database, in the code or in Docker Compose.
- There are no progress or certificate endpoints. Her progress, choices and certificate id
  stay in `localStorage`.

**Why:**

- Nothing needs one:
    - two fixed accounts, set in the environment
    - copy in a JSON file
    - recordings in files (with a small JSON file each) or private ImageKit files (with tags)
    - sessions in memory
- Cross-device progress would be the only reason to store progress, and the experience is
  made to be done in one sitting, on one device.
- A database would add a service to run, back up and secure, and it would hold personal
  data, all for nothing.

**Revisit if:** progress must follow her between devices, or the site runs on more than one
instance (then sessions and rate limits would need shared storage too).

---

## ADR-019: Production voice notes are private ImageKit files

- **Date:** 2026-12-13
- **Status:** Accepted (supersedes ADR-016)

**Decision:**

- With `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY` set, each recording is uploaded to ImageKit as a
  **private** file, `<id>.<ext>`, in `VOICE_NOTES_IMAGEKIT_FOLDER`.
- A note's other details are ImageKit tags: `sn-voice-note`, `ms-<duration>` and
  `exp-<expiry>`. ImageKit supplies the creation time and size. Custom metadata would
  have needed fields set up in the dashboard first; tags need nothing.
- The backend calls ImageKit's HTTP API directly (upload, list, delete) with the JDK's
  HTTP client. The AWS SDK is gone, and no ImageKit SDK is added.
- To play a note, the backend signs the file's URL for one minute (HMAC-SHA1, ImageKit's
  documented scheme), downloads the audio, and streams it to the owner. No URL ever
  reaches a browser.
- If a local folder is also set, ImageKit wins. Docker Compose always sets the folder to its
  volume, so adding the key is enough to switch.

**Trade-offs:**

- ImageKit's private key manages the whole account; it can't be narrowed to one folder.
  It lives only in the server's environment, and a separate ImageKit account just for this
  site keeps the blast radius small.
- Every admin action starts with one listing of the folder. With at most
  `VOICE_NOTES_MAX_COUNT` notes, that is a single cheap call.
- This was written from ImageKit's API documentation and tested against a fake of its API,
  not against a live account. Do a first real upload, play and delete after setting the
  key (see the README).

---

## ADR-020: Her journey is saved in a database (PostgreSQL in production)

- **Date:** 2026-12-14
- **Status:** Accepted (supersedes ADR-018)

**Decision:**

- One table, `journey`, with a single row: her journey as a small JSON document (sections
  reached, mood, jar counts, constellation, gift opened, sealed), plus the certificate
  number and issue date. Flyway creates it.
- `GET/PUT /api/journey` read and replace the state; `POST /api/journey/certificate`
  issues the number once (`SN-YYYY-XXXX-XXXX`) and returns the same one every time after.
- Production uses PostgreSQL (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`; Neon or Render
  Postgres both work). Locally, with nothing set, it is an H2 file in `backend/data/`;
  tests use an in-memory H2. Docker Compose runs a `postgres` container.
- Update (ADR-022): each visit now starts fresh in the browser, and `PUT` merges a visit
  into the saved state instead of replacing it.

**Why:** the certificate quotes what she actually did, so it should be the same on her
phone and her laptop, and its number should be real and stable rather than made up in the
browser. The state is tiny, strictly validated (`JourneyState`), and holds nothing
sensitive.

**Not added:** Redis, more tables, or per-user rows. Sessions and rate limits stay in
memory (one instance).

---

## ADR-021: One scrolling page over a React Three Fiber world

- **Date:** 2026-12-14
- **Status:** Accepted (supersedes ADR-008, ADR-010, ADR-011, ADR-012 and ADR-013)

**Decision:**

- The intro, the six chapters and the finale became one page, `/journey`, with a fixed
  full-screen canvas behind it. Native scrolling drives the camera between per-section
  shots (`world/layout.ts`); there is no scroll hijacking.
- The world uses React Three Fiber and drei. It is lazy-loaded (~280 KB gzip), only on
  devices that pass `canRender3D()`, with the pixel ratio capped and fewer particles on
  phones. Objects outside their section are hidden.
- The question games, the Mini Cinema, the stickers and the quiz before the certificate
  are gone. In their place: the compliment jar, a constellation she draws (exported as a
  wallpaper), the gift that spells her name in particles, and a seal she presses.
- The certificate is drawn on a canvas at 300 dpi with the site's own fonts and placed
  in an A4 PDF; the on-screen preview is the same drawing.
- Every 3D action has a page control. Without WebGL, with reduced motion, or if the scene
  fails, a still sky replaces the world and a flat pad replaces the sky board.

**Why:** the brief asked for a cinematic, genuinely 3D experience with a few strong
moments. With several interactive objects sharing state with the page, React Three
Fiber's components and context bridging are far simpler than hand-wiring plain three.js,
and the extra bundle size only lands on capable devices, after login.

**Trade-off:** the PDF text is an image, not selectable text, in exchange for the real
fonts and an exact match with the preview.

## ADR-022: Every visit starts fresh; sticker characters

- **Date:** 2026-12-14
- **Status:** Accepted

**Decision:**

- The journey and the theme live in `sessionStorage`. Opening the site again starts from
  the top: no opened gift, no old notes, Lavender Dream as the theme. The browser never
  loads the saved state.
- `PUT /api/journey` merges each visit into what is stored (sections and flags add up,
  counts keep the highest, the newest constellation and theme win), so the owner page and
  the certificate still see every visit.
- The say-hi button rests for 10 minutes, so each visit can say hi once.
- Login lasts one visit too: a successful login marks the tab in `sessionStorage`. A
  session cookie without that mark (left from an earlier visit) is logged out by the
  frontend, and she lands on the riddle again.
- The drawn cat gave way to sticker characters (Bubu, Dudu, Shinchan) saved as WebP files
  in `frontend/src/assets/characters`. The owner chose them for a private, one-person
  site. `characterArt(spot, mood)` picks a file by name (`jar-happy`, then `jar`, then the
  drawn cat); a `pose` picks one for a single moment (`gift-untie`, `voice-skipped`).
  Bubu (white) stands for her and Dudu (brown) for the sender, and each sticker is chosen
  for the feeling of its moment, not at random.

**Why:** the site is meant to be experienced, not resumed. Coming back should feel like
opening the gift again.

## ADR-023: An activity log for the owner

- **Date:** 2026-12-14
- **Status:** Accepted

**Decision:**

- When she solves the riddle, the browser starts a visit (an id in `sessionStorage`) and
  logs what she does with `track(kind, detail)`: device, pages, sections she settles on,
  jar notes, stars, the gift, the letter, keepsakes, recorder steps, hi, time away, leaving,
  and a ping every two minutes while the page is visible.
- Events are sent in batches of up to 30 to `POST /api/activity`, with `keepalive` so the
  last ones survive the tab closing. Each says how long ago it happened; the server's clock
  sets the time. Failures are dropped silently.
- The server logs wrong riddle answers itself (there is no visit yet), as a count only.
- Nothing she types is logged: no riddle guesses, no message text (only its length), no
  audio. Messages and voice notes keep their own, separate storage.
- The table is capped at 20,000 rows, oldest dropped first. The owner can clear it.

**Why:** the owner wants to know how the gift was received: what she opened, how long she
stayed, whether she came back. A log of actions answers that without reading anything she
didn't choose to send.
