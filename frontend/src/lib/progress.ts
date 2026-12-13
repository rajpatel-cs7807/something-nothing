/**
 * Visitor progress, saved in localStorage on her device only.
 * Versioned key, so a future shape change can simply start fresh.
 */
const STORAGE_KEY = 'something-nothing:progress:v1';

export interface Progress {
    seenIntro: boolean;
}

const EMPTY: Progress = { seenIntro: false };

export function loadProgress(): Progress {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return EMPTY;
        const data: unknown = JSON.parse(raw);
        if (typeof data !== 'object' || data === null) return EMPTY;
        // Field by field, so a partially valid entry keeps what it can.
        const stored = data as Record<string, unknown>;
        return { seenIntro: stored.seenIntro === true };
    } catch {
        // Private browsing / storage disabled / corrupted JSON: behave like a first visit.
        return EMPTY;
    }
}

export function saveProgress(update: Partial<Progress>): Progress {
    const next = { ...loadProgress(), ...update };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Storage unavailable: progress just won't survive a refresh.
    }
    return next;
}
