# PRD: Something Nothing

> Status: **Delivered** (Phases 00 to 08). The rules that copy must follow are in
> [CONTEXT.md](CONTEXT.md#hard-rules-do-not-break).

## 1. Purpose

A polished, interactive website that makes one person feel appreciated, entertained and a
little special. It has to work through design, interaction and well-written general copy,
not fabricated personal history.

## 2. Audience

- **Visitor:** Aarti (19). Most likely opens it on her phone first, possibly on a laptop.
- **Owner:** the creator. Edits the copy and reviews voice notes.

## 3. Journey

| #   | Screen      | Route      | Summary                                                                                                                                                                             |
| --- | ----------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Login       | `/`        | Single-visitor entry. Clues sit on the page itself, a hint button gives bigger hints step by step, and wrong guesses get kind, witty replies. Real server-side check.               |
| 2   | The journey | `/journey` | One continuous scrolling page over a 3D world. The camera flies between stations as she scrolls; nothing is locked and a chapter rail (or "03 / 08" menu on phones) jumps anywhere. |
| —   | Admin       | `/admin`   | Owner only: voice notes (list, play, delete) and her journey (summary, reset).                                                                                                      |

Old addresses (`/hello`, `/hello/welcome`, `/space`, `/finale`) redirect to `/journey`.

**The sections:**

1. Arrival: "Hi, Aarti." while dust gathers into a glowing orb
2. The jar: one mixed jar of notes (sweet, funny, roasts, a little flirty), one per tap
3. A little something: she places stars, names the constellation, makes a wish, and
   saves it as an art print
4. A small gift: shake, untie and open a box; her name rises and a bouquet grows out
5. A note: a paper letter, signed "Sisis"
6. Certificate: achievements unlock while she holds a wax seal (no quiz); the server issues her certificate
   number, and an A4 PDF lists "official findings" from what she actually did
7. Your turn: optional voice note (opt-in, waveform, pause, preview, re-record, explicit
   send) and an optional written message
8. The end: a wide shot of what she made, and a "say hi" button the owner can count

Every 3D action also has a normal page control, and devices without WebGL (or with
reduced motion) get a flat version.

## 4. Non-goals

- Multi-user accounts or registration
- A CMS
- A database for static copy
- Chatbots or auto-generated copy
- CI/CD
- Autoplay audio
- Copyrighted media

## 5. Quality bar

- **Smooth on a mid-range phone:** respects `prefers-reduced-motion` and never takes over
  scrolling.
- **Accessible:**
    - full keyboard support and visible focus
    - WCAG AA contrast
    - accessible labels and announced errors
    - touch targets of at least 44px
- **Secure:**
    - backend-enforced gate
    - hashed password, protected cookies (HttpOnly, SameSite) and CSRF protection
    - login rate limiting
    - private voice storage with no public URLs and configurable retention
- **Honest UI:** no fake buttons. Placeholders are clearly marked in the content file.

## 6. Data

- **Her journey** (sections reached, theme, notes opened, constellation, gift opened, sealed)
  is saved to the server's database, with a copy in her browser so it works offline.
  The certificate number and issue date are created once, on the server.
- **Voice notes:** In a local folder, that's the audio plus a small
  JSON file (id, createdAt, expiresAt, contentType, sizeBytes, durationSec). In ImageKit, it's
  one private file per note, with the duration and expiry as tags.
