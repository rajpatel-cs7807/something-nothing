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

/** The session endpoint always issues a CSRF cookie; ask it for one if there's none yet. */
async function ensureCsrfCookie() {
    if (!readCookie(CSRF_COOKIE)) {
        await fetch('/api/auth/session', { credentials: 'same-origin' });
    }
}

/**
 * POST JSON with the CSRF token the backend expects (cookie-to-header pattern).
 * If the token cookie is missing (first visit, cleared cookies), it is fetched
 * first via the session endpoint, which always issues one.
 *
 * Resolves with the raw `Response` for any HTTP status; rejects only on network errors.
 */
export function postJson(path: string, body?: unknown): Promise<Response> {
    return sendWithCsrf('POST', path, body);
}

/** PUT JSON with the CSRF header. Same contract as `postJson`. */
export function putJson(path: string, body: unknown): Promise<Response> {
    return sendWithCsrf('PUT', path, body);
}

/** DELETE with the CSRF header. Same contract as `postJson`. */
export function deleteRequest(path: string): Promise<Response> {
    return sendWithCsrf('DELETE', path);
}

/**
 * POST JSON that survives the page closing (`keepalive`), for small last-moment
 * reports. Same contract as `postJson`.
 */
export function postJsonKeepalive(path: string, body: unknown): Promise<Response> {
    return sendWithCsrf('POST', path, body, true);
}

async function sendWithCsrf(
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    keepalive = false,
) {
    await ensureCsrfCookie();

    return fetch(path, {
        method,
        keepalive,
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            [CSRF_HEADER]: readCookie(CSRF_COOKIE) ?? '',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

export interface UploadResult {
    status: number;
    /** The parsed JSON body, or null if there wasn't one. */
    body: unknown;
}

/**
 * POST a form (multipart) with the CSRF header, reporting upload progress as
 * a fraction from 0 to 1. Uses XMLHttpRequest because `fetch` can't report
 * upload progress.
 *
 * Resolves with the status for any HTTP response; rejects only on network errors.
 */
export async function postForm(
    path: string,
    form: FormData,
    onProgress?: (fraction: number) => void,
): Promise<UploadResult> {
    await ensureCsrfCookie();

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', path);
        xhr.withCredentials = true;
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.setRequestHeader(CSRF_HEADER, readCookie(CSRF_COOKIE) ?? '');
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) onProgress?.(event.loaded / event.total);
        };
        xhr.onload = () => {
            let body: unknown = null;
            try {
                body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
            } catch {
                // Not JSON (e.g. a proxy error page): the status is what matters.
            }
            resolve({ status: xhr.status, body });
        };
        xhr.onerror = () => reject(new Error(`POST ${path} failed: network error`));
        xhr.send(form);
    });
}
