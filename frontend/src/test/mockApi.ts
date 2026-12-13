import { vi } from 'vitest';

import realContent from '../../../backend/src/main/resources/content/site-content.json';

export const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });

type Handler = (body: unknown) => Response | Promise<Response>;

interface MockApiOptions {
    loggedIn?: boolean;
    /** Login response; defaults to 401. A 2xx response logs the visitor in. */
    login?: Handler;
    /** Content response; defaults to the real content file (401 if logged out). */
    content?: () => Response | Promise<Response>;
}

/**
 * A tiny in-memory stand-in for the backend, installed as `fetch`.
 * Behaves like the real API: session state, login, protected content.
 */
export function mockApi(options: MockApiOptions = {}) {
    let loggedIn = options.loggedIn ?? false;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';
        const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

        if (url === '/api/auth/session') return jsonResponse({ authenticated: loggedIn });

        if (url === '/api/auth/login' && method === 'POST') {
            const response = await (options.login?.(body) ??
                jsonResponse({ error: 'invalid_credentials' }, 401));
            if (response.ok) loggedIn = true;
            return response;
        }

        if (url === '/api/content') {
            if (!loggedIn) return jsonResponse({}, 401);
            return options.content ? options.content() : jsonResponse(realContent);
        }

        return jsonResponse({ error: 'not_found' }, 404);
    });

    vi.stubGlobal('fetch', fetchMock);

    return {
        fetchMock,
        setLoggedIn: (value: boolean) => (loggedIn = value),
        /** Bodies sent to a given endpoint, in order. */
        bodiesFor: (path: string) =>
            fetchMock.mock.calls
                .filter(([input]) => input.toString() === path)
                .map(([, init]) =>
                    typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
                ),
    };
}

export { realContent };
