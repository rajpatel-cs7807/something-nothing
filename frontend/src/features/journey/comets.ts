import type { Star } from './journeyState';

/**
 * The shooting stars in "A little something". They follow a fixed timetable, worked
 * out from the clock, so the 3D sky, the flat version and the "catch one" button
 * all agree on where the current one is without sharing any state.
 * Positions use the board's unit square (y down), like her stars.
 */

/** A new shooting star every this many seconds… */
const PERIOD = 2.1;
/** …each crossing the sky in this long. */
const FLIGHT = 1.6;
/** How close (in board units) a tap must land to catch one. Generous on purpose. */
export const CATCH_RADIUS = 0.11;

export interface Comet {
    /** Which shooting star this is; each can be caught once. */
    id: number;
    x: number;
    y: number;
    /** Direction of travel, for drawing the tail. */
    dx: number;
    dy: number;
    /** 0 to 1 through its flight. */
    progress: number;
}

/** A small repeatable random number for comet `id`. */
const hash = (id: number, salt: number) => {
    const v = Math.sin(id * 127.1 + salt * 311.7) * 43758.5453;
    return v - Math.floor(v);
};

/** The shooting star in the sky at `seconds` (any steady clock), if one is passing. */
export function cometAt(seconds: number): Comet | null {
    const id = Math.floor(seconds / PERIOD);
    const progress = (seconds - id * PERIOD) / FLIGHT;
    if (progress > 1) return null;
    const fromLeft = hash(id, 1) < 0.5;
    const from = {
        x: fromLeft ? 0.05 + hash(id, 2) * 0.3 : 0.65 + hash(id, 2) * 0.3,
        y: 0.04 + hash(id, 3) * 0.25,
    };
    const to = {
        x: fromLeft ? from.x + 0.45 + hash(id, 4) * 0.2 : from.x - 0.45 - hash(id, 4) * 0.2,
        y: 0.7 + hash(id, 5) * 0.25,
    };
    // Eases off a little near the end, like it's slowing to be caught.
    const t = 1 - (1 - progress) ** 1.6;
    return {
        id,
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
        dx: to.x - from.x,
        dy: to.y - from.y,
        progress,
    };
}

const caught = new Set<number>();

/**
 * Tries to catch the shooting star near `point` (or, without a point, whichever one
 * is passing). Returns where it was caught, or null for a miss.
 */
export function catchComet(seconds: number, point?: Star): Star | null {
    const comet = cometAt(seconds);
    if (!comet || caught.has(comet.id)) return null;
    if (point && Math.hypot((point.x - comet.x) * 1.6, point.y - comet.y) > CATCH_RADIUS)
        return null;
    caught.add(comet.id);
    return {
        x: Math.min(0.96, Math.max(0.04, comet.x)),
        y: Math.min(0.94, Math.max(0.06, comet.y)),
    };
}

/** Whether a given shooting star has already been caught (so it can vanish). */
export const isCaught = (id: number) => caught.has(id);

/** A steady clock in seconds, shared by everything that draws or catches comets. */
export const skyClock = () => performance.now() / 1000;
