import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';

import { SECTION_IDS, type SectionId } from '../../../content/ids';
import { scrollProgress } from '../scrollProgress';

const ENDING = SECTION_IDS.indexOf('ending');

/**
 * Shows its children only around the sections they belong to (and, for the
 * things she made, in the final wide shot), so an object never photobombs
 * another section's frame and the GPU skips what can't be seen.
 */
export function Station({
    sections,
    inEnding = false,
    children,
}: {
    sections: SectionId[];
    /** Whether it belongs in the final wide shot of what she made. */
    inEnding?: boolean;
    children: ReactNode;
}) {
    const group = useRef<Group>(null);
    const indexes = sections.map((id) => SECTION_IDS.indexOf(id));

    useFrame(() => {
        if (!group.current) return;
        const position = scrollProgress.position;
        // From when the camera starts heading here until it has reached the next shot.
        group.current.visible =
            (inEnding && position > ENDING - 0.7) ||
            indexes.some((i) => position > i - 0.7 && position < i + 1);
    });

    return <group ref={group}>{children}</group>;
}
