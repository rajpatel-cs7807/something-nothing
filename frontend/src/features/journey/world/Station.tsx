import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';

import { SECTION_IDS, type SectionId } from '../../../content/ids';
import { scrollProgress } from '../scrollProgress';

type Vec3 = readonly [number, number, number];

const ENDING = SECTION_IDS.indexOf('ending');

/** 0 when far from section `i`, 1 while she is on it, easing in and out around it. */
function presence(position: number, i: number) {
    const d = position - i;
    if (d < -0.8 || d > 0.95) return 0;
    if (d < -0.1) return MathUtils.smoothstep(d, -0.8, -0.1);
    if (d > 0.45) return 1 - MathUtils.smoothstep(d, 0.45, 0.95);
    return 1;
}

/** Overshoots a little before settling, so objects pop into place. */
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/**
 * Shows its children only around the sections they belong to (and, for the things
 * she made, in the final wide shot). They grow into place as the camera arrives and
 * shrink away as it leaves, around `anchor`, so nothing pops in half-framed or lingers
 * behind the next section's content, and the GPU skips what can't be seen.
 */
export function Station({
    sections,
    anchor,
    inEnding = false,
    children,
}: {
    sections: SectionId[];
    /** The point it grows from (its object's position in the world). */
    anchor: Vec3;
    /** Whether it belongs in the final wide shot of what she made. */
    inEnding?: boolean;
    children: ReactNode;
}) {
    const group = useRef<Group>(null);
    const shown = useRef(0);
    const indexes = sections.map((id) => SECTION_IDS.indexOf(id));

    useFrame((_, delta) => {
        if (!group.current) return;
        const position = scrollProgress.position;
        let target = Math.max(...indexes.map((i) => presence(position, i)));
        if (inEnding)
            target = Math.max(target, MathUtils.smoothstep(position, ENDING - 0.6, ENDING - 0.1));
        shown.current = MathUtils.damp(shown.current, target, 6, delta);
        const visible = shown.current > 0.01;
        group.current.visible = visible;
        if (visible) group.current.scale.setScalar(Math.max(0.001, backOut(shown.current)));
    });

    return (
        <group ref={group} position={anchor}>
            <group position={[-anchor[0], -anchor[1], -anchor[2]]}>{children}</group>
        </group>
    );
}
