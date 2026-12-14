import { postJsonKeepalive } from './api';

/**
 * The owner's activity log, from the browser's side: what she does on the site,
 * sent to the server in small batches.
 *
 * - A visit is one browser tab, from solving the riddle until the tab closes. Its
 *   id lives in sessionStorage, so a reload stays the same visit.
 * - Nothing is recorded before she is in (no visit id), and nothing she types is
 *   sent here: messages and voice notes go through their own endpoints.
 * - Best effort only. If a batch can't be sent it is dropped; the site never waits
 *   on this and never shows an error for it.
 */

const VISIT_KEY = 'sn.visit';
const STARTED_KEY = 'sn.visit-started';
const SEND_DELAY_MS = 4000;
const MAX_BATCH = 30;
const MAX_QUEUE = 120;

interface Pending {
    kind: string;
    detail: string;
    at: number;
}

let queue: Pending[] = [];
let timer: number | undefined;

function read(key: string): string | null {
    try {
        return sessionStorage.getItem(key);
    } catch {
        return null;
    }
}

function newId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
    return `v${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Starts a new visit (called once she gets past the riddle). */
export function startVisit() {
    try {
        sessionStorage.setItem(VISIT_KEY, newId());
        sessionStorage.setItem(STARTED_KEY, String(Date.now()));
    } catch {
        // Storage blocked: this visit simply isn't logged.
    }
}

/** Milliseconds since this visit started, or 0 if there is none. */
export function visitLength(): number {
    const started = Number(read(STARTED_KEY));
    return started > 0 ? Date.now() - started : 0;
}

/** "4m 05s", "1h 02m": for details like how long she stayed. */
export function formatSpan(ms: number): string {
    const seconds = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
    return `${s}s`;
}

/**
 * Records that something happened. `kind` is a short lowercase slug like
 * `jar-note`; `detail` is a human-readable line for the owner (cut to 300 characters).
 */
export function track(kind: string, detail = '') {
    if (!read(VISIT_KEY)) return;
    queue.push({ kind, detail: detail.slice(0, 300), at: Date.now() });
    if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
    if (queue.length >= MAX_BATCH) {
        flush();
    } else {
        window.clearTimeout(timer);
        timer = window.setTimeout(flush, SEND_DELAY_MS);
    }
}

/** Sends what is waiting now. Safe to call while the page is closing. */
export function flush() {
    window.clearTimeout(timer);
    const visit = read(VISIT_KEY);
    if (!visit || queue.length === 0) return;
    const now = Date.now();
    while (queue.length > 0) {
        const batch = queue.splice(0, MAX_BATCH);
        void postJsonKeepalive('/api/activity', {
            visit,
            events: batch.map(({ kind, detail, at }) => ({ kind, detail, ago: now - at })),
        }).catch(() => undefined);
    }
}

/** "Phone · Android · Chrome · 390×844": enough for the owner to tell her devices apart. */
export function describeDevice(): string {
    const ua = navigator.userAgent;
    const os = /android/i.test(ua)
        ? 'Android'
        : /iphone|ipad|ipod/i.test(ua)
          ? 'iOS'
          : /windows/i.test(ua)
            ? 'Windows'
            : /mac os/i.test(ua)
              ? 'Mac'
              : /linux/i.test(ua)
                ? 'Linux'
                : 'Unknown system';
    const browser = /edg\//i.test(ua)
        ? 'Edge'
        : /opr\/|opera/i.test(ua)
          ? 'Opera'
          : /samsungbrowser/i.test(ua)
            ? 'Samsung Internet'
            : /firefox|fxios/i.test(ua)
              ? 'Firefox'
              : /chrome|crios/i.test(ua)
                ? 'Chrome'
                : /safari/i.test(ua)
                  ? 'Safari'
                  : 'a browser';
    const kind = /ipad|tablet/i.test(ua)
        ? 'Tablet'
        : /mobi|iphone|android/i.test(ua)
          ? 'Phone'
          : 'Computer';
    return `${kind} · ${os} · ${browser} · ${window.screen.width}×${window.screen.height}`;
}
