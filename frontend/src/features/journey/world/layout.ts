import type { SectionId } from '../../../content/ids';

type Vec3 = readonly [number, number, number];

/** Where each object stands in the world. One unit is roughly a metre. */
export const STATIONS = {
    orb: [0, 0, 0],
    jar: [11, -0.6, -9],
    sky: [0, 9, -40],
    gift: [-11, -0.6, -18],
    seal: [0, -0.6, -28],
} as const satisfies Record<string, Vec3>;

/** The sky board's size in world units (its stars are stored from 0 to 1). */
export const SKY_SIZE = { width: 12, height: 7.5 } as const;

export interface Shot {
    position: Vec3;
    target: Vec3;
    /**
     * How far the subject sits off-centre, to leave room for the text column:
     * 0 keeps it centred, 1 moves it to the right on wide screens (or up on phones).
     */
    frame: number;
}

const offset = (base: Vec3, [x, y, z]: Vec3): Vec3 => [base[0] + x, base[1] + y, base[2] + z];

/** One camera shot per section; the camera eases between them as she scrolls. */
export const SHOTS: Record<SectionId, Shot> = {
    arrival: { position: [0, 0.4, 11], target: STATIONS.orb, frame: 0 },
    mood: { position: [0, 0.3, 6], target: STATIONS.orb, frame: 1 },
    jar: {
        position: offset(STATIONS.jar, [0, 1.6, 6.5]),
        target: offset(STATIONS.jar, [0, 0.9, 0]),
        frame: 1,
    },
    sky: { position: offset(STATIONS.sky, [0, 0, 19.5]), target: STATIONS.sky, frame: 1 },
    gift: {
        position: offset(STATIONS.gift, [0, 2.6, 10]),
        target: offset(STATIONS.gift, [0, 1.5, 0]),
        frame: 1,
    },
    // Reading time: the camera drifts up into empty sky, so nothing sits behind the letter.
    note: {
        position: offset(STATIONS.sky, [-6, -4, 26]),
        target: offset(STATIONS.sky, [-14, 8, 0]),
        frame: 0,
    },
    ceremony: {
        position: offset(STATIONS.seal, [0, 4.6, 6.8]),
        target: offset(STATIONS.seal, [0, 0.3, 0]),
        frame: 1,
    },
    afterparty: {
        position: offset(STATIONS.seal, [5, 7, 14]),
        target: offset(STATIONS.seal, [0, 1, -6]),
        frame: 0,
    },
    ending: { position: [0, 8, 30], target: [0, 2.5, -18], frame: 1 },
};
