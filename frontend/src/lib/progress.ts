import { CHAPTER_IDS, MOOD_IDS, type ChapterId, type MoodId } from '../content/ids';

/**
 * Visitor progress, saved in localStorage on her device only. Nothing here
 * is sent to the server.
 * Versioned key, so a future shape change can simply start fresh.
 */
const STORAGE_KEY = 'something-nothing:progress:v1';

export interface Progress {
    seenIntro: boolean;
    /** Completed chapters, always kept in reading order. */
    completedChapters: ChapterId[];
    mood: MoodId | null;
    /** Ids of Happiness Department memos she chose to keep. */
    favouriteNotes: string[];
    /** The final challenge was finished (or skipped). */
    challengeDone: boolean;
    /** Issued once, so the date and number stay the same on every download. */
    certificate: Certificate | null;
    /** She reached the closing screen (after sending a voice note or skipping). */
    finaleDone: boolean;
}

export interface Certificate {
    /** e.g. `SN-2026-7KQ4-M9XD`. Unique enough for one friendship. */
    id: string;
    /** ISO date-time of issue. */
    issuedAt: string;
}

export const EMPTY_PROGRESS: Progress = {
    seenIntro: false,
    completedChapters: [],
    mood: null,
    favouriteNotes: [],
    challengeDone: false,
    certificate: null,
    finaleDone: false,
};

const CERTIFICATE_ID = /^SN-\d{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

function parseCertificate(value: unknown): Certificate | null {
    if (typeof value !== 'object' || value === null) return null;
    const { id, issuedAt } = value as Record<string, unknown>;
    if (typeof id !== 'string' || !CERTIFICATE_ID.test(id)) return null;
    if (typeof issuedAt !== 'string' || Number.isNaN(Date.parse(issuedAt))) return null;
    return { id, issuedAt };
}

/** No 0/O or 1/I, so the number can be read aloud or copied by hand. */
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A fresh certificate dated `now`, with a random number from the browser's crypto. */
export function issueCertificate(now = new Date()): Certificate {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const chars = Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
    return {
        id: `SN-${now.getFullYear()}-${chars.slice(0, 4)}-${chars.slice(4)}`,
        issuedAt: now.toISOString(),
    };
}

const isOneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
    typeof value === 'string' && (options as readonly string[]).includes(value);

/** Validates stored data field by field, so a partly broken entry keeps what it can. */
function parse(data: unknown): Progress {
    if (typeof data !== 'object' || data === null) return EMPTY_PROGRESS;
    const stored = data as Record<string, unknown>;
    const list = (value: unknown) => (Array.isArray(value) ? value : []);

    return {
        seenIntro: stored.seenIntro === true,
        completedChapters: CHAPTER_IDS.filter((id) => list(stored.completedChapters).includes(id)),
        mood: isOneOf(MOOD_IDS, stored.mood) ? stored.mood : null,
        favouriteNotes: [
            ...new Set(
                list(stored.favouriteNotes).filter((v): v is string => typeof v === 'string'),
            ),
        ],
        challengeDone: stored.challengeDone === true,
        certificate: parseCertificate(stored.certificate),
        finaleDone: stored.finaleDone === true,
    };
}

export function loadProgress(): Progress {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? parse(JSON.parse(raw)) : EMPTY_PROGRESS;
    } catch {
        // Private browsing / storage disabled / corrupted JSON: behave like a first visit.
        return EMPTY_PROGRESS;
    }
}

export function saveProgress(update: Partial<Progress>): Progress {
    const next = parse({ ...loadProgress(), ...update });
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Storage unavailable: progress just won't survive a refresh.
    }
    return next;
}

/**
 * A chapter is open if it is the first one or the one before it is done.
 * Completed chapters stay open, so everything can be revisited.
 */
export function isChapterUnlocked(progress: Progress, id: ChapterId): boolean {
    const index = CHAPTER_IDS.indexOf(id);
    return index <= 0 || progress.completedChapters.includes(CHAPTER_IDS[index - 1]!);
}

/** The first chapter not yet done, or null when all are. */
export function nextChapter(progress: Progress): ChapterId | null {
    return CHAPTER_IDS.find((id) => !progress.completedChapters.includes(id)) ?? null;
}
