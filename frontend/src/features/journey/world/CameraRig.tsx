import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';

import { SECTION_IDS } from '../../../content/ids';
import { scrollProgress } from '../scrollProgress';
import { SHOTS } from './layout';

const shots = SECTION_IDS.map((id) => SHOTS[id]);

/** Holds a shot for the first part of each section, then eases to the next one. */
function blend(fraction: number) {
    const t = MathUtils.clamp((fraction - 0.35) / 0.65, 0, 1);
    return t * t * (3 - 2 * t);
}

/**
 * Flies the camera between the section shots as she scrolls, with a little
 * sway towards the pointer. Damped, so fast scrolling still glides.
 */
export function CameraRig() {
    const scratch = useRef({
        position: new Vector3(),
        target: new Vector3(),
        next: new Vector3(),
        look: new Vector3(),
        frame: 0,
        started: false,
    });

    useFrame((state, delta) => {
        const rig = scratch.current;
        const camera = state.camera as PerspectiveCamera;
        const position = MathUtils.clamp(scrollProgress.position, 0, shots.length - 1);
        const index = Math.floor(position);
        const from = shots[index]!;
        const to = shots[Math.min(index + 1, shots.length - 1)]!;
        const t = blend(position - index);

        rig.position.fromArray(from.position).lerp(rig.next.fromArray(to.position), t);
        rig.target.fromArray(from.target).lerp(rig.next.fromArray(to.target), t);
        const frame = MathUtils.lerp(from.frame, to.frame, t);

        // Pointer sway, a few centimetres: enough to feel the depth.
        rig.position.x += state.pointer.x * 0.35;
        rig.position.y += state.pointer.y * 0.2;

        // Phones see a much narrower slice of the world: step back so the subject fits.
        const { width, height } = state.size;
        const aspect = width / height;
        const zoom = aspect >= 1 ? 1 : MathUtils.clamp(0.85 / aspect, 1, 2);
        rig.position.sub(rig.target).multiplyScalar(zoom).add(rig.target);

        if (!rig.started) {
            camera.position.copy(rig.position);
            rig.look.copy(rig.target);
            rig.frame = frame;
            rig.started = true;
        }
        const smoothing = 1 - Math.exp(-3.2 * delta);
        camera.position.lerp(rig.position, smoothing);
        rig.look.lerp(rig.target, smoothing);
        camera.lookAt(rig.look);
        rig.frame = MathUtils.lerp(rig.frame, frame, smoothing);

        // Shift the picture (not the camera) so the subject clears the text column.
        const wide = aspect > 1.1;
        const shiftX = wide ? -rig.frame * width * 0.2 : 0;
        const shiftY = wide ? 0 : rig.frame * height * 0.24;
        camera.setViewOffset(width, height, shiftX, shiftY, width, height);
        camera.updateProjectionMatrix();
    });

    return null;
}
