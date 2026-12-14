import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
    AdditiveBlending,
    NormalBlending,
    Object3D,
    type Group,
    type InstancedMesh,
    type MeshBasicMaterial,
} from 'three';

import { heartShape } from './heartShape';

const SPARKS = 110;
const FLIGHT = 1.5;
const HEART_SIZE = 5.2;

/** A point on a heart curve, t from 0 to 1, about `size` units across, centred. */
function heartPoint(t: number, size: number): [number, number] {
    const a = t * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    const k = size / 34;
    return [x * k, (y + 2) * k];
}

/** A repeatable 0..1 "random" number per index, so renders stay pure. */
const jitter = (i: number) => {
    const v = Math.sin(i * 12.9898) * 43758.5453;
    return v - Math.floor(v);
};

const easeOutBack = (x: number) => {
    const c = 1.5;
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};

/**
 * Her caught stars, gathered into a heart. Each time `reveals` goes up, a swarm
 * of sparks leaves the stars she caught, flies along little arcs and settles
 * into a heart outline, which then fills with a soft glow and beats gently.
 */
export function StarHeart({
    sources,
    reveals,
    color,
    glow,
    additive,
}: {
    /** Where the sparks start: the stars she caught, in board units. */
    sources: readonly [number, number, number][];
    reveals: number;
    color: string;
    glow: string;
    additive: boolean;
}) {
    const sparks = useRef<InstancedMesh>(null);
    const fill = useRef<Group>(null);
    const fillMaterial = useRef<MeshBasicMaterial>(null);
    const started = useRef({ count: reveals, at: -100 });
    const helper = useMemo(() => new Object3D(), []);
    const shape = useMemo(() => heartShape(HEART_SIZE * 0.92), []);

    // Where each spark ends up, and a little randomness so the flight isn't uniform.
    const targets = useMemo(
        () =>
            Array.from({ length: SPARKS }, (_, i) => {
                const [x, y] = heartPoint(i / SPARKS, HEART_SIZE);
                const r = jitter(i);
                return {
                    x,
                    y,
                    delay: (i % 11) * 0.045 + r * 0.25,
                    lift: 0.6 + jitter(i + 50) * 1.4,
                };
            }),
        [],
    );

    useLayoutEffect(() => {
        if (sparks.current) sparks.current.count = SPARKS;
    }, []);

    useFrame((state) => {
        const now = state.clock.elapsedTime;
        if (reveals !== started.current.count) started.current = { count: reveals, at: now };
        const age = now - started.current.at;
        const active = reveals > 0 && age >= 0;
        if (!sparks.current || !fill.current) return;
        sparks.current.visible = active;
        fill.current.visible = active;
        if (!active) return;

        const beat = 1 + Math.max(0, Math.sin(now * 5)) ** 6 * 0.08;
        targets.forEach((target, i) => {
            const from: readonly [number, number, number] =
                sources.length > 0 ? sources[i % sources.length]! : [0, 0, 0];
            const p = Math.min(1, Math.max(0, (age - target.delay) / FLIGHT));
            const e = easeOutBack(p);
            const arc = Math.sin(p * Math.PI) * target.lift;
            helper.position.set(
                from[0] + (target.x * beat - from[0]) * e,
                from[1] + (target.y * beat - from[1]) * e + arc * 0.4,
                0.35 + arc,
            );
            const twinkle = 0.8 + 0.35 * Math.sin(now * 6 + i * 1.3);
            helper.scale.setScalar(p <= 0 ? 0 : (0.6 + (1 - p) * 0.8) * twinkle);
            helper.updateMatrix();
            sparks.current!.setMatrixAt(i, helper.matrix);
        });
        sparks.current.instanceMatrix.needsUpdate = true;

        // The glow fills in once the outline has formed, then beats with it.
        const filled = Math.min(1, Math.max(0, (age - FLIGHT - 0.2) / 0.8));
        fill.current.scale.setScalar((0.85 + filled * 0.15) * beat);
        if (fillMaterial.current) fillMaterial.current.opacity = filled * (additive ? 0.35 : 0.28);
    });

    const blending = additive ? AdditiveBlending : NormalBlending;
    return (
        <>
            <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} visible={false}>
                <sphereGeometry args={[0.07, 10, 10]} />
                <meshBasicMaterial color={color} toneMapped={false} />
            </instancedMesh>
            <group ref={fill} position={[0, 0, 0.2]} visible={false}>
                <mesh>
                    <shapeGeometry args={[shape, 24]} />
                    <meshBasicMaterial
                        ref={fillMaterial}
                        color={glow}
                        transparent
                        opacity={0}
                        blending={blending}
                        depthWrite={false}
                        toneMapped={false}
                    />
                </mesh>
            </group>
        </>
    );
}
