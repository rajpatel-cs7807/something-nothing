# Security

What protects the site, how to delete things, and what isn't protected. The site has one
visitor and one owner, so the aim is "proportionate and honest", not bank-grade.

## What is in place

**Secrets**

- Every secret comes from the environment (`.env` locally, never committed). Nothing is
  hard-coded, and `.env.example` documents each variable.
- Only BCrypt hashes (cost 12) of the two passwords are stored. The backend refuses to
  start if the visitor hash is missing or malformed, or if only half of the owner pair
  is set.
- Configuration objects hide hashes and storage keys from `toString()`, so they can't leak
  into logs.

**Sessions and logins**

- Server-side sessions. The cookie is HttpOnly, SameSite=Strict and Secure (unless
  `COOKIE_SECURE=false` for plain-http development). The session id rotates on login, and
  sessions expire after `SESSION_TIMEOUT` (default 24 h) of inactivity.
- CSRF: cookie-to-header tokens on every state-changing request, logins included.
- Logins fail with one generic message. They are rate-limited per client address:
    - visitor: 20 failures per 15 minutes, generous because the entry screen is a puzzle
    - owner: 5 per 15 minutes
- Two separate roles (see [API.md](API.md)). The visitor can't reach `/api/admin/**`, and
  the owner account can't read the site's private copy.

**Uploads**

- Voice notes must be WebM, Ogg or MP4 audio. The declared type and the file's first bytes
  must agree.
- Size limit (5 MB by default, under a hard 10 MB request limit), a duration limit, and a
  cap on how many are stored.
- File names are server-made UUIDs. Nothing from the client ends up in a path.

**Storage**

- Recordings are never publicly reachable. There is no static or signed URL: the owner
  plays them through `/api/admin/...` with a session.
- In production, recordings are **private** ImageKit files (ADR-019). Their URLs don't work
  without a signature; the backend signs one for a single minute, downloads the audio itself,
  and never sends a URL to anyone.
- Recordings expire after `VOICE_NOTES_RETENTION` (default 365 days). They are purged at
  startup and every hour.

**Her journey**

- `PUT /api/journey` accepts only the bounded shape in `JourneyState` (ids and theme by
  pattern, counts 0–9999, at most 12 stars in the unit square, a 40-character name with no
  control characters or `<>`); anything else is a `400`. It is visitor-only and needs CSRF.
- The certificate number is made on the server with `SecureRandom`, once; the browser
  can't choose or change it.
- The database is only reachable by the backend (internal network in Compose,
  `sslmode=require` for hosted PostgreSQL) and its password comes from the environment.

**HTTP**

- A strict same-origin Content Security Policy, with no inline scripts or styles and no
  third-party hosts. Also `frame-ancestors 'none'`, nosniff, a same-origin referrer,
  a Permissions-Policy (microphone for this site only), HSTS, and `X-Robots-Tag: noindex`.
  nginx sends the same set for the files it serves.
- CORS is closed by default.
- Only `/actuator/health` is exposed, without details. Error responses never include
  stack traces or messages.

**Logging**

- Logins, failures and uploads are logged without usernames, passwords, cookies or tokens.
  Recordings are logged by size and length only.

**Containers**

- Both run as non-root users, with a read-only root filesystem, all Linux capabilities
  dropped, and `no-new-privileges`.
- Only the frontend port is published. The backend is on the internal network only.

## Deleting data

| What                               | How                                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| One voice note                     | `/admin` → **Delete** (or `DELETE /api/admin/voice-notes/{id}`)                                                            |
| All voice notes, local folder      | Stop the app, then delete the files in `VOICE_NOTES_DIR`                                                                   |
| All voice notes, Docker volume     | `docker compose down -v` (this removes the `voice-notes` volume)                                                           |
| All voice notes, ImageKit          | Delete the `VOICE_NOTES_IMAGEKIT_FOLDER` folder in the ImageKit media library                                              |
| Her journey and certificate number | `/admin` → **Reset her journey** (or `DELETE /api/admin/journey`); her browser keeps a copy until its site data is cleared |
| Sessions                           | Restarting the backend ends every session                                                                                  |

Deleting through `/admin` removes both the recording and its details file at once.
Expired notes go on their own, so nothing stays past the retention period even if
nobody acts.

## Known limitations

- **The visitor gate is a puzzle, not a vault.** The clue to the password is on the entry
  screen by design, and the input isn't case-sensitive (ADR-009). It keeps out strangers
  with a link, not someone determined who knows her. Nothing secret sits behind it: only
  the site's copy and the upload form.
- **One browser can hold both roles.** Signing in at `/admin` in a browser that is already
  on the site keeps the visitor role in that session (and the other way round), so the
  owner can test the site and the admin page side by side. Only a session that passed
  both logins gets both; "Sign out" ends both.
- **Restarts reset some state.** Sessions and rate-limit counters live in memory. A restart
  logs everyone out and also clears failed-login counts. There's one instance, so that's
  accepted (ADR-005, ADR-020).
- **Rate limits are per address.** Visitors behind one shared network share a limit, and an
  attacker with many addresses gets many attempts. The owner password's length (at least
  12 characters, case-sensitive) is the real defence there.
- **Client addresses depend on the proxy.** With `FORWARD_HEADERS_STRATEGY=framework`, the
  backend trusts `X-Forwarded-For`. That is safe only when a proxy you control sets it,
  as the bundled nginx does. Never expose the backend port directly with that setting on.
- **The recording length is self-reported.** The server doesn't decode audio, so a crafted
  upload could claim the wrong duration. The size limit is the real cap.
- **The audio isn't scanned.** Uploads are checked by type and magic bytes only. They are
  only ever played back in the owner's browser, never processed on the server.
- **Retention isn't a hard guarantee.** Purges run hourly, so a note can outlive its expiry
  by up to an hour. ImageKit notes that deleting a file doesn't purge its CDN cache. A private file is only served with a valid signature, and the ones made here expire after a minute.
- **No audit log or two-factor login** for the owner. With one owner and a short-lived
  site, that's a deliberate trade-off.
- **HTTPS is the host's job.** The containers speak plain HTTP. In production a
  TLS-terminating proxy must sit in front, and `COOKIE_SECURE` must stay `true`.
