# Project Context

This is the working memory for the project. Read it before making changes, and update it
when something important changes.

## What this is

**Something Nothing** is a personal gift website for the creator's best friend, Aarti
(19, a university student). It should feel like a carefully art-directed little experience:
warm, witty, playful and polished.

## Hard rules (do not break)

1. **Her name** ("Aarti"): use it naturally but sparingly. Otherwise use second-person wording.
   No invented nicknames.
2. **Creator's name**: the creator's real name never appears anywhere: not in copy, metadata,
   the certificate or the code. If a signature is genuinely needed, use **"Sisis"**, rarely.
   A test checks the content file for this.
3. **No invented facts**: no made-up memories, traits, preferences, promises or feelings.
   There are no photos.
4. **Tone**: mature, warm, witty, playful.
   - Gentle teasing is fine, but never insulting or pressuring.
   - At most one or two lightly flirty lines in the whole site.
   - No baby-talk, mascots, heart overload or sugary filler.
5. **Bigg Boss**: at most one tiny, harmless wink. Never mock her for watching it.
6. **No tool or vendor credits** in the code, comments, commits or site copy.

## Workflow

- Work directly on `main`. Small, frequent commits with clear messages.
- No CI pipeline.
- Never commit `tmp/` (it's git-ignored).
- Keep the docs in this folder up to date.
- Write clear comments in code: explain *why*, not just *what*.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 00 | Plan | ✅ Approved |
| 01 | Foundation + design system | ✅ Done |
| 02 | Real login (backend), disclaimer, welcome | ✅ Done |
| 03 | Six chapters + progress | ✅ Done |
| 04 | Five more Fun Zone games + mystery gift | ✅ Done |
| 05 | Final challenge, certificate PDF, voice-note afterparty | ✅ Done |
| 06 | Cloud voice storage, owner admin, security hardening, Docker | ✅ Done |
| 07 | Polish, performance, accessibility, QA | ✅ Done |
| 08 | Final review + README | ⏳ Next |

## Open items

- Hosting: two containers via `docker-compose.yml` (ADR-017), behind an HTTPS proxy, with
  voice notes in a private S3-compatible bucket (ADR-016). Which host and bucket are used
  is still the creator's choice. Behind any proxy other than the bundled nginx, check that
  client addresses reach the backend correctly (`docs/SECURITY.md`).
- The playlist link in the Surprise Room is a placeholder until the creator supplies one.
  Set `surprise.playlist.url` (HTTPS only) in `site-content.json`.
- The Mini Cinema has no video clips: none were supplied, so it uses original
  animated-typography scenes only (ADR-011). Real clips can be added later if provided.
- Voice notes are off until `VOICE_NOTES_DIR` or `VOICE_NOTES_S3_BUCKET` is set, and `/admin`
  stays shut until `OWNER_USERNAME` / `OWNER_PASSWORD_HASH` are set. Both are the creator's to
  fill in.
- Visitor login: `VISITOR_USERNAME` / `VISITOR_PASSWORD_HASH` live in `.env` (not committed). The
  password must equal `login.secretWord` in `frontend/src/content/public.ts`. Default plan:
  username = her first name, password = "something". See ADR-009 for what the gate protects.
