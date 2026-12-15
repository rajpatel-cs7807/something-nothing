# API

The backend's HTTP API. The site itself is its only client: everything is same-origin,
and cross-origin requests are refused unless `CORS_ALLOWED_ORIGINS` says otherwise
(it shouldn't).

## Conventions

- **Sessions.** A successful login sets the `sn_session` cookie (HttpOnly,
  SameSite=Strict, Secure unless `COOKIE_SECURE=false`). It expires after
  `SESSION_TIMEOUT` (default 24 h) without use. Sessions live in the backend's memory.
- **CSRF.** Every `POST` and `DELETE`, logins included, needs the `X-XSRF-TOKEN` header,
  holding the value of the `XSRF-TOKEN` cookie. Any `GET .../session` call issues that
  cookie. A missing or wrong token gets `403`.
- **Roles.** There are two separate accounts:

    | Role    | Logs in at         | Can use                           |
    | ------- | ------------------ | --------------------------------- |
    | Visitor | `/api/auth/login`  | `/api/**`, except `/api/admin/**` |
    | Owner   | `/api/admin/login` | `/api/admin/**` only              |

    No session gets `401`. A session with the wrong role gets `403`.

- **Errors** are small JSON bodies, `{ "error": "<code>" }`, never stack traces.
- **Caching.** Every `/api` response is `Cache-Control: no-store`.

## Public endpoints

| Method and path          | Request                       | Responses                                                                     |
| ------------------------ | ----------------------------- | ----------------------------------------------------------------------------- |
| `GET /actuator/health`   |                               | `200 {"status":"UP"}`                                                         |
| `GET /api/auth/session`  |                               | `200 { authenticated }` (true for a visitor session)                          |
| `POST /api/auth/login`   | JSON `{ username, password }` | `204`; `400` if malformed; `401 invalid_credentials`; `429 too_many_attempts` |
| `POST /api/auth/logout`  |                               | `204` (ends any session)                                                      |
| `GET /api/admin/session` |                               | `200 { authenticated }` (true for an owner session)                           |
| `POST /api/admin/login`  | JSON `{ username, password }` | `204`; `400`; `401 invalid_credentials`; `429 too_many_attempts`              |

**Login details:**

- On success the session id is rotated and a fresh CSRF token is issued, so read the
  `XSRF-TOKEN` cookie again before the next `POST`.
- The visitor's username and password are both trimmed and lower-cased. The owner's
  username is too, but the owner's password is checked exactly as typed.
- A failure never says which half was wrong.
- `429` carries a `Retry-After` header and `retryAfterSeconds` in the body.
    - Visitor: 20 failures per client address per 15 minutes (`LOGIN_*`).
    - Owner: 5 per 15 minutes (`OWNER_LOGIN_*`). The two are counted separately.
- With no owner configured, `/api/admin/login` always answers `401`.

## Visitor endpoints

| Method and path                 | Request                                               | Responses                                                             |
| ------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------- |
| `GET /api/content`              |                                                       | `200` the private site copy                                           |
| `GET /api/voice-notes/config`   |                                                       | `200 { enabled, maxSeconds, maxBytes, retentionDays }`                |
| `POST /api/voice-notes`         | Multipart: `audio` (file), `durationSeconds` (number) | `201 { id }` or an error below                                        |
| `GET /api/journey`              |                                                       | `200 { state, certificate }` (`certificate` is `null` until issued)   |
| `PUT /api/journey`              | `state` (below)                                       | `204`, or `400` if it breaks a limit                                  |
| `POST /api/journey/certificate` |                                                       | `200 { id, issuedAt }`: issued on the first call, the same afterwards |
| `POST /api/messages`            | `{ text }`, 1 to 2000 characters                      | `201 { id }`; `400` if empty or too long; `507` once 100 are stored   |
| `POST /api/hello`               |                                                       | `200 { counted }`: `false` within 10 minutes of the last counted hi   |
| `POST /api/activity`            | `{ visit, events: [{ kind, detail, ago }] }`          | `204`; `400` if it breaks a limit                                     |

The journey `state` is `{ visited, theme, notes, sky, giftOpened, sealed }`:

- `visited`: up to 16 section ids (`^[a-z]{2,16}$`); `theme`: `^[a-z]{0,16}$`
- `notes`: jar notes opened, 0 to 9999
- `sky`: `null` or `{ name, stars }`, a name of up to 40 characters without control
  characters or `<>`, and up to 12 stars `{ x, y }` with both between 0 and 1

An activity batch: `visit` matches `^[a-z0-9-]{8,36}$`; 1 to 30 events, each with a `kind`
(`^[a-z][a-z-]{1,31}$`), a `detail` of up to 300 characters (control characters are
removed) and `ago`, milliseconds since it happened (clamped to 30 minutes). Wrong answers at
the riddle are added by the server as `riddle-wrong` / `riddle-locked` with no visit and no
detail.

Voice-note upload errors:

| Status | Code                | Meaning                                                                    |
| ------ | ------------------- | -------------------------------------------------------------------------- |
| 400    | `invalid_recording` | Missing or empty file, or a duration out of range                          |
| 413    | `too_large`         | Over `VOICE_NOTES_MAX_SIZE` (or the hard 10 MB limit)                      |
| 415    | `unsupported_type`  | Not WebM, Ogg or MP4 audio, or the file's first bytes don't match its type |
| 503    | `not_configured`    | No storage is set up                                                       |
| 507    | `storage_full`      | `VOICE_NOTES_MAX_COUNT` recordings are already stored                      |

## Owner endpoints

| Method and path                         | Responses                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `GET /api/admin/voice-notes`            | `200 { storage, retentionDays, notes: [...] }`, newest first                               |
| `GET /api/admin/voice-notes/{id}/audio` | `200` the recording, or `404`                                                              |
| `DELETE /api/admin/voice-notes/{id}`    | `204`, or `404`                                                                            |
| `GET /api/admin/journey`                | `200 { state, certificate }`                                                               |
| `DELETE /api/admin/journey`             | `204`: clears her journey, certificate number and say-hi count                             |
| `GET /api/admin/messages`               | `200 { messages: [{ id, text, createdAt }], hellos: { count, lastAt } }`, newest first     |
| `DELETE /api/admin/messages/{id}`       | `204`, or `404`                                                                            |
| `GET /api/admin/activity?limit=2000`    | `200 { total, events: [{ id, visit, kind, detail, at }] }`, newest first (limit 1 to 5000) |
| `DELETE /api/admin/activity`            | `204`: clears the activity log                                                             |

- `storage` is `none`, `local` or `imagekit`.
- Each note has `{ id, createdAt, expiresAt, contentType, sizeBytes, durationSec }`.
  Times are ISO-8601 UTC.
- `durationSec` is what the browser reported. It isn't verified by decoding.
- Audio is sent inline with `no-store`, and supports `Range` requests so the player can
  seek.
- Ids are server-made UUIDs. Anything else is a `404`; encoded path tricks get a `400`
  from the request firewall before reaching the controller.

## Example: a visitor session with curl

```sh
jar=$(mktemp)
# 1. Get the CSRF cookie.
curl -s -c "$jar" http://localhost:8080/api/auth/session
token=$(awk '$6 == "XSRF-TOKEN" { print $7 }' "$jar")
# 2. Log in. The session id and CSRF token both change.
curl -s -b "$jar" -c "$jar" -H "X-XSRF-TOKEN: $token" -H 'Content-Type: application/json' \
    -d '{"username":"...","password":"..."}' http://localhost:8080/api/auth/login
# 3. Use the session.
curl -s -b "$jar" http://localhost:8080/api/content
```

(With `COOKIE_SECURE=true`, curl only sends the cookies over HTTPS.)
