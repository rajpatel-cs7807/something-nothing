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
    /** Voice-note config response; defaults to "enabled, 120 s, 5 MB, 60 days". */
    voiceConfig?: () => Response | Promise<Response>;
}

export const VOICE_CONFIG = {
    enabled: true,
    maxSeconds: 120,
    maxBytes: 5_242_880,
    retentionDays: 365,
};

export const EMPTY_JOURNEY = {
    visited: [],
    theme: '',
    notes: 0,
    sky: null,
    giftOpened: false,
    sealed: false,
};

export const CERTIFICATE = { id: 'SN-2026-ABCD-EFGH', issuedAt: '2026-12-14T10:00:00Z' };

/**
 * A tiny in-memory stand-in for the backend, installed as `fetch`.
 * Behaves like the real API: session state, login, protected content.
 */
export function mockApi(options: MockApiOptions = {}) {
    let loggedIn = options.loggedIn ?? false;
    // A logged-in test starts as a tab that already solved the riddle.
    if (loggedIn) sessionStorage.setItem('sn.unlocked', '1');

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';
        const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

        if (url === '/api/auth/session') return jsonResponse({ authenticated: loggedIn });

        if (url === '/api/auth/logout' && method === 'POST') {
            loggedIn = false;
            return new Response(null, { status: 204 });
        }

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

        if (url === '/api/voice-notes/config') {
            if (!loggedIn) return jsonResponse({}, 401);
            return options.voiceConfig ? options.voiceConfig() : jsonResponse(VOICE_CONFIG);
        }

        if (url === '/api/journey') {
            if (!loggedIn) return jsonResponse({}, 401);
            if (method === 'PUT') return new Response(null, { status: 204 });
            return jsonResponse({ state: EMPTY_JOURNEY, certificate: null });
        }

        if (url === '/api/journey/certificate' && method === 'POST') {
            if (!loggedIn) return jsonResponse({}, 401);
            return jsonResponse(CERTIFICATE);
        }

        if (url === '/api/messages' && method === 'POST') {
            if (!loggedIn) return jsonResponse({}, 401);
            return jsonResponse({ id: 1 }, 201);
        }

        if (url === '/api/hello' && method === 'POST') {
            if (!loggedIn) return jsonResponse({}, 401);
            return jsonResponse({ counted: true });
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
