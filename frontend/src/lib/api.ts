/** An HTTP failure, keeping the status so callers can react to e.g. 401 differently. */
export class ApiError extends Error {
    readonly status: number;
    readonly response: Response;

    constructor(response: Response, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = response.status;
        this.response = response;
    }
}

const CSRF_COOKIE = 'XSRF-TOKEN';
const CSRF_HEADER = 'X-XSRF-TOKEN';

function readCookie(name: string): string | undefined {
    const match = document.cookie
        .split('; ')
        .find((part) => part.startsWith(`${name}=`))
        ?.slice(name.length + 1);
    return match ? decodeURIComponent(match) : undefined;
}

/**
 * GET a JSON endpoint and validate the response with `parse` (which should throw on
 * bad data, e.g. a zod schema's `.parse`). Taking a function rather than a schema keeps
 * zod out of the entry bundle: only private, lazy-loaded code imports it.
 * The API is always same-origin, so cookies are sent automatically.
 */
export async function getJson<T>(
    path: string,
    parse: (data: unknown) => T,
    signal?: AbortSignal,
): Promise<T> {
    const response = await fetch(path, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        signal,
    });

    if (!response.ok) {
        throw new ApiError(response, `GET ${path} failed with ${response.status}`);
    }

    return parse(await response.json());
}

/**
 * POST JSON with the CSRF token the backend expects (cookie-to-header pattern).
 * If the token cookie is missing (first visit, cleared cookies), it is fetched
 * first via the session endpoint, which always issues one.
 *
 * Resolves with the raw `Response` for any HTTP status; rejects only on network errors.
 */
export async function postJson(path: string, body?: unknown): Promise<Response> {
    if (!readCookie(CSRF_COOKIE)) {
        await fetch('/api/auth/session', { credentials: 'same-origin' });
    }

    return fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            [CSRF_HEADER]: readCookie(CSRF_COOKIE) ?? '',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}
