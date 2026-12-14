import { z } from 'zod';

import { SECTION_IDS, THEME_IDS } from '../../content/ids';
import { postJson, putJson } from '../../lib/api';

/**
 * What the site remembers about her visit. Mirrors `JourneyState.java`.
 *
 * Every visit starts fresh: the page keeps its copy in sessionStorage (so a
 * refresh keeps her place, and closing the tab forgets it) and never loads an
 * older visit back. Each change is still sent to the server, which folds it
 * into everything she has done before, for the owner page.
 */

export const MIN_STARS = 3;
export const MAX_STARS = 12;
export const MAX_SKY_NAME = 40;

const starSchema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

const stateSchema = z.object({
    visited: z.array(z.enum(SECTION_IDS)).catch([]),
    theme: z.union([z.enum(THEME_IDS), z.literal('')]).catch(''),
    notes: z.number().int().min(0).max(9999).catch(0),
    sky: z
        .object({ name: z.string().max(MAX_SKY_NAME), stars: z.array(starSchema).max(MAX_STARS) })
        .nullable()
        .catch(null),
    giftOpened: z.boolean().catch(false),
    sealed: z.boolean().catch(false),
});

export type JourneyState = z.infer<typeof stateSchema>;
export type Star = z.infer<typeof starSchema>;
export type Sky = NonNullable<JourneyState['sky']>;

export interface Certificate {
    id: string;
    issuedAt: Date;
}

export const EMPTY_STATE: JourneyState = {
    visited: [],
    theme: '',
    notes: 0,
    sky: null,
    giftOpened: false,
    sealed: false,
};

const certificateSchema = z.object({ id: z.string().min(1).max(32), issuedAt: z.coerce.date() });

/** Characters the server refuses in a constellation name. */
// eslint-disable-next-line no-control-regex
const UNSAFE_NAME = /[\u0000-\u001f\u007f<>]/g;

export const cleanSkyName = (name: string) => name.replace(UNSAFE_NAME, '').slice(0, MAX_SKY_NAME);

/* ---------------------------------------------------------------- server */

/** Resolves true when the server accepted the state. Never rejects. */
export async function saveJourney(state: JourneyState): Promise<boolean> {
    try {
        const response = await putJson('/api/journey', state);
        return response.ok;
    } catch {
        return false;
    }
}

/** Asks the server for her certificate number (the same one every time). */
export async function requestCertificate(): Promise<Certificate> {
    const response = await postJson('/api/journey/certificate');
    if (!response.ok) throw new Error(`Certificate request failed: ${response.status}`);
    return certificateSchema.parse(await response.json());
}

/* ---------------------------------------------------------- local mirror */

const STORAGE_KEY = 'something-nothing:journey';

export function loadLocal(): JourneyState | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        return raw ? stateSchema.parse(JSON.parse(raw)) : null;
    } catch {
        return null;
    }
}

export function saveLocal(state: JourneyState) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Private mode or a full quota: the server copy is enough.
    }
}
