import { z } from 'zod';

import { MOOD_IDS, SECTION_IDS } from '../../content/ids';
import { getJson, postJson, putJson } from '../../lib/api';

/**
 * What the site remembers about her visit. Mirrors `JourneyState.java`: the
 * server stores it so it follows her between devices, and a copy in
 * localStorage keeps it working offline or when the server is asleep.
 */

export const MIN_STARS = 3;
export const MAX_STARS = 12;
export const MAX_SKY_NAME = 40;

const starSchema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

const stateSchema = z.object({
    visited: z.array(z.enum(SECTION_IDS)).catch([]),
    mood: z.union([z.enum(MOOD_IDS), z.literal('')]).catch(''),
    compliments: z.number().int().min(0).max(9999).catch(0),
    roasts: z.number().int().min(0).max(9999).catch(0),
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
    mood: '',
    compliments: 0,
    roasts: 0,
    sky: null,
    giftOpened: false,
    sealed: false,
};

const certificateSchema = z.object({ id: z.string().min(1).max(32), issuedAt: z.coerce.date() });

const responseSchema = z.object({
    state: stateSchema.catch(EMPTY_STATE),
    certificate: certificateSchema.nullable().catch(null),
});

export type JourneySnapshot = z.infer<typeof responseSchema>;

/** Characters the server refuses in a constellation name. */
// eslint-disable-next-line no-control-regex
const UNSAFE_NAME = /[\u0000-\u001f\u007f<>]/g;

export const cleanSkyName = (name: string) => name.replace(UNSAFE_NAME, '').slice(0, MAX_SKY_NAME);

/* ---------------------------------------------------------------- server */

export function fetchJourney(signal?: AbortSignal): Promise<JourneySnapshot> {
    return getJson('/api/journey', (data) => responseSchema.parse(data), signal);
}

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
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? stateSchema.parse(JSON.parse(raw)) : null;
    } catch {
        return null;
    }
}

export function saveLocal(state: JourneyState) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Private mode or a full quota: the server copy is enough.
    }
}

/**
 * Combines the server copy with this device's copy, keeping whatever shows
 * more progress, so a visit made while offline isn't thrown away.
 */
export function mergeStates(server: JourneyState, local: JourneyState | null): JourneyState {
    if (!local) return server;
    return {
        visited: SECTION_IDS.filter(
            (id) => server.visited.includes(id) || local.visited.includes(id),
        ),
        mood: server.mood || local.mood,
        compliments: Math.max(server.compliments, local.compliments),
        roasts: Math.max(server.roasts, local.roasts),
        sky: server.sky ?? local.sky,
        giftOpened: server.giftOpened || local.giftOpened,
        sealed: server.sealed || local.sealed,
    };
}
