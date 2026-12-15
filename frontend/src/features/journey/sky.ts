import { cleanSkyName, MAX_STARS, type JourneyState, type Star } from './journeyState';

/** Pure helpers for her constellation, shared by the page controls and the 3D board. */

const round = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;

export function withStar(state: JourneyState, star: Star): JourneyState {
    const stars = state.sky?.stars ?? [];
    if (stars.length >= MAX_STARS) return state;
    return {
        ...state,
        sky: {
            name: state.sky?.name ?? '',
            stars: [...stars, { x: round(star.x), y: round(star.y) }],
        },
    };
}

/** A star somewhere pleasant: away from the edges and not on top of another one. */
export function randomStar(existing: readonly Star[], random = Math.random): Star {
    let best: Star = { x: 0.5, y: 0.5 };
    let bestGap = -1;
    for (let attempt = 0; attempt < 12; attempt++) {
        const candidate = { x: 0.12 + random() * 0.76, y: 0.15 + random() * 0.7 };
        const gap = Math.min(
            Infinity,
            ...existing.map((s) => Math.hypot(s.x - candidate.x, s.y - candidate.y)),
        );
        if (gap > bestGap) {
            best = candidate;
            bestGap = gap;
        }
    }
    return best;
}

export function withoutLastStar(state: JourneyState): JourneyState {
    if (!state.sky || state.sky.stars.length === 0) return state;
    return { ...state, sky: { ...state.sky, stars: state.sky.stars.slice(0, -1) } };
}

export function withClearedSky(state: JourneyState): JourneyState {
    return state.sky ? { ...state, sky: { ...state.sky, stars: [] } } : state;
}

export function withSkyName(state: JourneyState, name: string): JourneyState {
    return { ...state, sky: { name: cleanSkyName(name), stars: state.sky?.stars ?? [] } };
}

/** The trait for star `i` (0-based). With fewer traits than stars, they start over. */
export const traitAt = (traits: readonly string[], i: number): string =>
    traits.length === 0 ? '' : traits[i % traits.length]!;

/** The traits for the first `count` stars. */
export const traitsFor = (traits: readonly string[], count: number): string[] =>
    Array.from({ length: count }, (_, i) => traitAt(traits, i));
