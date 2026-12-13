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

| # | Screen | Route | Summary |
|---|---|---|---|
| 1 | Login | `/` | Single-visitor entry. Clues sit on the page itself, a hint button gives bigger hints step by step, and wrong guesses get kind, witty replies. Real server-side check. |
| 2 | Disclaimer | `/hello` | Self-aware note that lowers expectations, plus an "expectation level" slider. |
| 3 | Welcome | `/hello/welcome` | Cinematic type reveal over a light 3D scene (with a 2D fallback). Skip and Enter. No sound. |
| 4 | Main experience | `/space` | One scrolling page with six chapters. They unlock in turn but always stay revisitable, and progress is saved locally. |
| 5 | Final challenge | `/finale` | ~5 questions about things shown on the site. Hints and a skip option. |
| 6 | Certificate | `/finale` | Preview, then a real A4 PDF with her name, the date and an ID. Optionally signed "Sisis". |
| 7 | Afterparty | `/finale` | Optional voice note (opt-in, preview, delete, re-record, explicit send) or "Not now". Then a short closing line. |
| — | Admin | `/admin` | Owner only: list, play and delete voice notes. |

**The six chapters:**
1. A Little Space for You: welcome and a mood picker
2. The Happiness Department: flip cards, shuffle, favourites
3. The Fun Zone: This or That, Would You Rather, the personality quiz, the fortune
   generator, Compliment or Roast, Pick Your Vibe
4. The Mini Cinema: original animated-type scenes with captions
5. The Surprise Room: card, wallpaper, sticker pack, playlist placeholder, mystery gift
   (3D)
6. A Little Note: short, simple and editable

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

- **Saved in her browser:** completed chapters, mood, favourite notes, challenge done,
  certificate ID, whether the intro has been seen.
- **Stored by the server:** voice notes only. In a local folder, that's the audio plus a small
  JSON file (id, createdAt, expiresAt, contentType, sizeBytes, durationSec). In ImageKit, it's
  one private file per note, with the duration and expiry as tags.
