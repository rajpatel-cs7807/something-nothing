import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { MathUtils, Shape, type Group } from 'three';

import { scrollProgress } from '../scrollProgress';
import { useWorldPalette } from '../useTheme';
import { heartShape, PUFFY } from './heartShape';
import { meantForPage } from './interaction';
import { STATIONS } from './layout';

type Kind = 'heart' | 'star' | 'moon' | 'planet' | 'cloud';

/** [kind, angle around the orb, distance, height, size, colour slot]. */
const CHARMS: [Kind, number, number, number, number, number][] = [
    ['heart', 0.2, 2.5, 0.9, 1, 0],
    ['star', 0.95, 2.9, -0.5, 0.9, 3],
    ['cloud', 1.6, 3.2, 1.35, 1, 4],
    ['heart', 2.3, 2.6, -1.0, 0.75, 1],
    ['planet', 3.0, 3.1, 0.5, 1, 2],
    ['star', 3.7, 2.5, 1.25, 0.7, 3],
    ['moon', 4.4, 3.0, -0.2, 1, 3],
    ['heart', 5.1, 2.8, -1.25, 0.65, 2],
    ['star', 5.75, 3.2, 0.3, 0.6, 1],
];

function starShape(outer: number, inner: number) {
    const shape = new Shape();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    return shape;
}

function moonShape(radius: number) {
    const shape = new Shape();
    shape.absarc(0, 0, radius, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.absarc(radius * 0.45, 0, radius * 0.78, Math.PI * 1.35, Math.PI * 0.65, true);
    shape.closePath();
    return shape;
}

/**
 * Little toys floating around the orb on the opening screen: puffy hearts,
 * stars, a crescent moon, a ringed planet and a cloud. They bob and spin,
 * lean towards the pointer, and jump with a spin when she taps one.
 */
export function Charms() {
    const palette = useWorldPalette();
    const group = useRef<Group>(null);
    const items = useRef<(Group | null)[]>([]);
    const pops = useRef(CHARMS.map(() => -10));
    // Taps are noted here and timed on the next frame, against the scene's clock.
    const pending = useRef(new Set<number>());
    const [hovered, setHovered] = useState(false);
    useCursor(hovered);

    const shapes = useMemo(
        () => ({
            heart: heartShape(0.62),
            star: starShape(0.32, 0.14),
            moon: moonShape(0.34),
        }),
        [],
    );
    const colors = [palette.accent, palette.accent2, palette.accent3, '#ffd27a', '#ffffff'];

    useFrame((state, delta) => {
        const now = state.clock.elapsedTime;
        pending.current.forEach((i) => (pops.current[i] = now));
        pending.current.clear();
        // Fade in on arrival, and drift outward a little as the orb gathers.
        const grow = MathUtils.smoothstep(now, 0.6, 2.4);
        const spread = 1 + scrollProgress.intro * 0.25;
        if (group.current) {
            group.current.rotation.y = MathUtils.damp(
                group.current.rotation.y,
                state.pointer.x * 0.35,
                3,
                delta,
            );
            group.current.rotation.x = MathUtils.damp(
                group.current.rotation.x,
                -state.pointer.y * 0.2,
                3,
                delta,
            );
        }
        CHARMS.forEach(([, angle, distance, height, size], i) => {
            const item = items.current[i];
            if (!item) return;
            const a = angle + now * 0.12;
            item.position.set(
                Math.cos(a) * distance * spread,
                height + Math.sin(now * 1.3 + i) * 0.18,
                Math.sin(a) * distance * 0.55 * spread,
            );
            const since = now - pops.current[i]!;
            const pop = since < 0.7 ? Math.sin((since / 0.7) * Math.PI) * 0.6 : 0;
            const appear = MathUtils.clamp(grow * 1.6 - i * 0.07, 0, 1);
            item.scale.setScalar(size * (appear + pop));
            // A gentle sway that keeps the flat shapes facing her; a tap spins one right round.
            item.rotation.y =
                Math.sin(now * 0.7 + i) * 0.5 + (since < 0.7 ? (since / 0.7) * Math.PI * 2 : 0);
            item.rotation.z = Math.sin(now * 0.8 + i) * 0.25;
        });
    });

    const tap = (i: number) => (event: ThreeEvent<MouseEvent>) => {
        if (meantForPage(event)) return;
        event.stopPropagation();
        pending.current.add(i);
    };

    return (
        <group position={STATIONS.orb} ref={group}>
            {CHARMS.map(([kind, , , , , slot], i) => (
                <group
                    key={i}
                    ref={(node) => {
                        items.current[i] = node;
                    }}
                    onClick={tap(i)}
                    onPointerOver={() => setHovered(true)}
                    onPointerOut={() => setHovered(false)}
                >
                    <Charm kind={kind} color={colors[slot]!} shapes={shapes} />
                </group>
            ))}
        </group>
    );
}

function Charm({
    kind,
    color,
    shapes,
}: {
    kind: Kind;
    color: string;
    shapes: { heart: Shape; star: Shape; moon: Shape };
}) {
    const material = (
        <meshPhysicalMaterial
            color={color}
            roughness={0.25}
            clearcoat={1}
            clearcoatRoughness={0.15}
            emissive={color}
            emissiveIntensity={0.18}
        />
    );
    if (kind === 'planet') {
        return (
            <group rotation={[0.5, 0, 0.35]}>
                <mesh>
                    <sphereGeometry args={[0.26, 32, 32]} />
                    {material}
                </mesh>
                <mesh rotation-x={Math.PI / 2}>
                    <torusGeometry args={[0.45, 0.045, 12, 48]} />
                    <meshPhysicalMaterial color="#ffd27a" roughness={0.3} clearcoat={1} />
                </mesh>
            </group>
        );
    }
    if (kind === 'cloud') {
        return (
            <group>
                {[
                    [-0.28, 0, 0.22],
                    [0, 0.1, 0.3],
                    [0.3, 0, 0.22],
                    [0.1, -0.08, 0.24],
                ].map(([x, y, r], i) => (
                    <mesh key={i} position={[x!, y!, 0]}>
                        <sphereGeometry args={[r!, 24, 24]} />
                        <meshPhysicalMaterial color="#ffffff" roughness={0.6} clearcoat={0.4} />
                    </mesh>
                ))}
            </group>
        );
    }
    return (
        <mesh>
            <extrudeGeometry args={[shapes[kind], PUFFY]} />
            {material}
        </mesh>
    );
}
