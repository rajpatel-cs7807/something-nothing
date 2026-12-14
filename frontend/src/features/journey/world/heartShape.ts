import { Shape } from 'three';

/** A heart outline (point down, as drawn), about `size` units across. */
export function heartShape(size = 0.3) {
    const k = size / 26;
    const s = new Shape();
    s.moveTo(0, -10 * k);
    s.bezierCurveTo(-2 * k, -12 * k, -14 * k, -6 * k, -12 * k, 4 * k);
    s.bezierCurveTo(-10 * k, 12 * k, -2 * k, 12 * k, 0, 5 * k);
    s.bezierCurveTo(2 * k, 12 * k, 10 * k, 12 * k, 12 * k, 4 * k);
    s.bezierCurveTo(14 * k, -6 * k, 2 * k, -12 * k, 0, -10 * k);
    return s;
}

/** Extrusion settings for a small puffy heart. */
export const PUFFY = {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 3,
    curveSegments: 10,
} as const;
