# Project Context

This is the working memory for the project. Read it before making changes, and update it
when something important changes.

## What this is

**Something Nothing** is a personal gift website for the creator's best friend, Aarti
(19, a university student). Since the creative overhaul it is one
continuous, cinematic 3D journey: a dark "midnight and marigold" world behind a single
scrolling page (ADR-021). Warm, witty, slightly flirty, polished.

## Hard rules (do not break)

1. **Her name** ("Aarti"): use it naturally but sparingly. Otherwise use second-person wording.
   No invented nicknames.
2. **Creator's name**: the creator's real name never appears anywhere: not in copy, metadata,
   the certificate or the code. If a signature is genuinely needed, use **"Sisis"**, rarely.
   A test checks the content file for this.
3. **No invented facts**: no made-up memories, traits, preferences, promises or feelings.
   There are no photos.
4. **Tone and language**: easy everyday English (no fancy words she would have to look
   up). Light Hinglish is welcome only in the jar notes, the letter, the disclaimer and
   small asides; headings and buttons stay English. Warm, a little funny, quietly humble:
   no ego and no attitude towards her, a bit soft and shy, but never needy or desperate.
   Every line should leave her feeling special.
    - Light flirting is welcome, but not in every line, and never pressuring.
    - Teasing is fine; insults and body jokes are not. Roasts are "general-issue".
    - No Bollywood dialogue, cringe pickup lines, baby-talk or heart overload.
    - All copy lives in `site-content.json` (private) and `public.ts` (entry screen).
5. **Bigg Boss**: at most one tiny, harmless wink. Never mock her for watching it.
6. **No tool or vendor credits** in the code, comments, commits or site copy.

## Workflow

- Work directly on `main`. Small, frequent commits with clear messages.
- No CI pipeline.
- Never commit `tmp/` (it's git-ignored).
- Keep the docs in this folder up to date.
- Write clear comments in code: explain _why_, not just _what_.

## Phases

| Phase | Scope                                                                                | Status      |
| ----- | ------------------------------------------------------------------------------------ | ----------- |
| 00    | Plan                                                                                 | ✅ Approved |
| 01    | Foundation + design system                                                           | ✅ Done     |
| 02    | Real login (backend), disclaimer, welcome                                            | ✅ Done     |
| 03    | Six chapters + progress                                                              | ✅ Done     |
| 04    | Five more Fun Zone games + mystery gift                                              | ✅ Done     |
| 05    | Final challenge, certificate PDF, voice-note afterparty                              | ✅ Done     |
| 06    | Cloud voice storage, owner admin, security hardening, Docker                         | ✅ Done     |
| 07    | Polish, performance, accessibility, QA                                               | ✅ Done     |
| 08    | Final review + README                                                                | ✅ Done     |
| —     | Creative overhaul: single-page 3D journey, English copy, journey saved in a database | ✅ Done     |

## Open items

- Hosting: two containers via `docker-compose.yml` (ADR-017), behind an HTTPS proxy, with
  voice notes as private ImageKit files (ADR-019). Which host is used
  is still the creator's choice. Behind any proxy other than the bundled nginx, check that
  client addresses reach the backend correctly (`docs/SECURITY.md`).
- Production needs a PostgreSQL database for her journey (`DB_URL`, `DB_USERNAME`,
  `DB_PASSWORD`; ADR-020). Locally the backend uses a file database in `backend/data/`.
- Voice notes are off until `VOICE_NOTES_DIR` or `VOICE_NOTES_IMAGEKIT_PRIVATE_KEY` is set, and `/admin`
  stays shut until `OWNER_USERNAME` / `OWNER_PASSWORD_HASH` are set. Both are the creator's to
  fill in.
- Visitor login: `VISITOR_USERNAME` / `VISITOR_PASSWORD_HASH` live in `.env` (not committed). The
  password must equal `login.secretWord` in `frontend/src/content/public.ts`. Default plan:
  username = her first name, password = "something". See ADR-009 for what the gate protects.
