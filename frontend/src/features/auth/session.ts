import { redirect } from 'react-router';

import { getJson, postJson } from '../../lib/api';
import { loadProgress } from '../../lib/progress';

// Hand-written checks instead of zod: this file is part of the entry bundle.
function parseSession(data: unknown): { authenticated: boolean } {
    if (typeof data === 'object' && data !== null && 'authenticated' in data) {
        return { authenticated: data.authenticated === true };
    }
    throw new Error('Unexpected session response');
}

export function parseRetryAfter(data: unknown): number {
    if (typeof data === 'object' && data !== null && 'retryAfterSeconds' in data) {
        const seconds = data.retryAfterSeconds;
        if (typeof seconds === 'number' && seconds > 0) return seconds;
    }
    return 60;
}

/** Asks the backend whether the visitor is logged in. Also primes the CSRF cookie. */
export async function isLoggedIn(): Promise<boolean> {
    const { authenticated } = await getJson('/api/auth/session', parseSession);
    return authenticated;
}

export type LoginResult =
    | { ok: true }
    | { ok: false; reason: 'invalid' | 'network' | 'server' }
    | { ok: false; reason: 'rate_limited'; retryAfterSeconds: number };

/** Attempts a login and maps every outcome to something the UI can phrase kindly. */
export async function login(username: string, password: string): Promise<LoginResult> {
    let response: Response;
    try {
        response = await postJson('/api/auth/login', { username, password });
    } catch {
        return { ok: false, reason: 'network' };
    }

    if (response.ok) return { ok: true };
    if (response.status === 401 || response.status === 400) return { ok: false, reason: 'invalid' };
    if (response.status === 429) {
        return {
            ok: false,
            reason: 'rate_limited',
            retryAfterSeconds: parseRetryAfter(await response.json().catch(() => null)),
        };
    }
    return { ok: false, reason: 'server' };
}

/** Where a logged-in visitor should land: the intro once, then straight to the main space. */
export function homePath(): string {
    return loadProgress().seenIntro ? '/space' : '/hello';
}

/** Route loader for private routes: no session, back to the entry screen. */
export async function requireSession() {
    if (!(await isLoggedIn().catch(() => false))) {
        throw redirect('/');
    }
    return null;
}

/** Route loader for the entry screen: already in? Skip the checkpoint. */
export async function redirectIfLoggedIn() {
    if (await isLoggedIn().catch(() => false)) {
        throw redirect(homePath());
    }
    return null;
}
