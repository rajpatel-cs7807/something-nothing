import { redirect } from 'react-router';

import { describeDevice, startVisit, track } from '../../lib/activity';
import { getJson, postJson } from '../../lib/api';
import { storedTheme } from '../../theme/themes';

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

/**
 * Marks this tab as unlocked. It lives in sessionStorage, so it is gone once the
 * site is closed: opening it again means solving the riddle again, even though
 * the browser may still hold a session cookie.
 */
const UNLOCKED_KEY = 'sn.unlocked';

function unlockedHere(): boolean {
    try {
        return sessionStorage.getItem(UNLOCKED_KEY) === '1';
    } catch {
        return false;
    }
}

function markUnlocked() {
    try {
        sessionStorage.setItem(UNLOCKED_KEY, '1');
    } catch {
        // Storage blocked: the cookie alone keeps her in for this page load.
    }
}

/**
 * Asks the backend whether the visitor is logged in. Also primes the CSRF cookie.
 * A session left over from an earlier visit (no mark in this tab) is ended
 * here, so every visit starts at the checkpoint.
 */
export async function isLoggedIn(): Promise<boolean> {
    const { authenticated } = await getJson('/api/auth/session', parseSession);
    if (authenticated && !unlockedHere()) {
        await postJson('/api/auth/logout', {}).catch(() => undefined);
        return false;
    }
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

    if (response.ok) {
        markUnlocked();
        startVisit();
        track('visit-start', describeDevice());
        return { ok: true };
    }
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

/** Where a logged-in visitor lands: the welcome screens first, until she has picked a look. */
export function homePath(): string {
    return storedTheme() ? '/journey' : '/welcome';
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
