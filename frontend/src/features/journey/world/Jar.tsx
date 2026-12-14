import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
    Color,
    DoubleSide,
    LatheGeometry,
    Object3D,
    Vector2,
    type Group,
    type InstancedMesh,
    type Mesh,
} from 'three';

import { useStage } from '../stage';
import { useWorldPalette } from '../useTheme';
import { heartShape, PUFFY } from './heartShape';
import { meantForPage } from './interaction';
import { STATIONS } from './layout';

const CHITS = 46;
const HEARTS = 12;

/** Where each burst heart flies when a note comes out: a spray up and outwards. */
const SPRAY = Array.from({ length: HEARTS }, (_, i) => {
    const a = (i / HEARTS) * Math.PI * 2;
    return {
        x: Math.cos(a) * (0.9 + (i % 3) * 0.35),
        z: Math.sin(a) * 0.8,
        up: 2.2 + (i % 4) * 0.45,
    };
});

/**
 * A glass jar full of folded paper chits. Tapping it (or the page button) pulls
 * one out: the jar gives a little hop, the cork pops up, and a chit spins out
 * towards her while the note unfolds on the page, in a little burst of hearts.
 */
export function Jar() {
    const { pullFromJar, jarPull } = useStage();
    const palette = useWorldPalette();
    const lid = useRef<Mesh>(null);
    const [hovered, setHovered] = useState(false);
    useCursor(hovered);

    const glass = useMemo(() => jarGeometry(), []);
    const chits = useRef<InstancedMesh>(null);
    const flying = useRef<Mesh>(null);
    const body = useRef<Group>(null);
    const animation = useRef({ count: jarPull?.count ?? 0, startedAt: -1 });
    const hearts = useRef<(Mesh | null)[]>([]);
    const heart = useMemo(() => heartShape(0.34), []);

    useLayoutEffect(() => {
        const mesh = chits.current;
        if (!mesh) return;
        const dummy = new Object3D();
        const color = new Color();
        for (let i = 0; i < CHITS; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random()) * 0.72;
            dummy.position.set(
                Math.cos(angle) * radius,
                0.1 + (i / CHITS) * 0.9,
                Math.sin(angle) * radius,
            );
            dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            mesh.setColorAt(i, color.set(palette.chits[i % palette.chits.length]!));
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [palette]);

    useFrame((state, delta) => {
        const now = state.clock.elapsedTime;
        const count = jarPull?.count ?? 0;
        if (count !== animation.current.count) {
            animation.current = { count, startedAt: now };
        }

        // The jar leans in a little when the pointer is on it, and hops when a note comes out.
        const since = animation.current.startedAt < 0 ? 9 : now - animation.current.startedAt;
        const hop = since < 0.7 ? Math.sin((since / 0.7) * Math.PI) : 0;
        if (body.current) {
            const lean = hovered ? 0.06 : 0;
            body.current.rotation.z += (lean - body.current.rotation.z) * Math.min(1, delta * 6);
            body.current.rotation.y += delta * 0.08;
            body.current.position.y = hop * 0.25;
            // Squash on the way up, then a small wobble as it lands.
            const squash =
                since < 1.1 ? Math.sin(since * 18) * 0.05 * Math.max(0, 1 - since / 1.1) : 0;
            body.current.scale.set(1 + squash, 1 - squash, 1 + squash);
        }
        if (lid.current) {
            lid.current.position.y = 2.06 + hop * 0.45;
            lid.current.rotation.z = hop * 0.35;
        }

        // Hearts spray out of the neck, float up and fade.
        const burst =
            animation.current.startedAt < 0 ? 1 : (now - animation.current.startedAt) / 1.8;
        hearts.current.forEach((mesh, i) => {
            if (!mesh) return;
            mesh.visible = burst < 1;
            if (burst >= 1) return;
            const { x, z, up } = SPRAY[i]!;
            const e = 1 - (1 - burst) ** 2;
            mesh.position.set(x * e * 1.6, 2.1 + up * e - burst * burst * 0.8, z * e * 1.4 + 0.4);
            mesh.rotation.set(0, Math.sin(now * 3 + i) * 0.6, Math.sin(now * 2 + i) * 0.3);
            mesh.scale.setScalar(
                Math.max(0.001, Math.sin(Math.min(1, burst * 1.3) * Math.PI) * 1.2),
            );
        });

        const chit = flying.current;
        if (!chit) return;
        const t = animation.current.startedAt < 0 ? 1 : (now - animation.current.startedAt) / 1.4;
        chit.visible = t < 1;
        if (t < 1) {
            const rise = 1 - (1 - t) ** 3;
            chit.position.set(Math.sin(t * 5) * 0.3, 1.4 + rise * 1.6, 2.2 * rise);
            chit.rotation.set(t * 7, t * 4, t * 2);
            chit.scale.setScalar(1 + rise * 1.4);
        }
    });

    const onPull = (event: ThreeEvent<MouseEvent>) => {
        if (meantForPage(event)) return;
        event.stopPropagation();
        pullFromJar();
    };

    return (
        <group position={STATIONS.jar}>
            <group
                ref={body}
                onClick={onPull}
                onPointerOver={(event) => {
                    event.stopPropagation();
                    setHovered(true);
                }}
                onPointerOut={() => setHovered(false)}
            >
                <mesh geometry={glass} renderOrder={2}>
                    <meshPhysicalMaterial
                        color={palette.dark ? '#ffe9d6' : '#ffffff'}
                        transparent
                        opacity={palette.dark ? 0.22 : 0.35}
                        roughness={0.04}
                        metalness={0}
                        clearcoat={1}
                        clearcoatRoughness={0.05}
                        depthWrite={false}
                        side={DoubleSide}
                    />
                </mesh>
                <instancedMesh ref={chits} args={[undefined, undefined, CHITS]}>
                    <boxGeometry args={[0.34, 0.03, 0.16]} />
                    <meshStandardMaterial roughness={0.85} />
                </instancedMesh>
                {/* Cork lid */}
                <mesh ref={lid} position={[0, 2.06, 0]}>
                    <cylinderGeometry args={[0.66, 0.6, 0.32, 40]} />
                    <meshStandardMaterial color="#b98552" roughness={0.95} />
                </mesh>
                <mesh position={[0, -0.02, 0]} rotation-x={-Math.PI / 2}>
                    <circleGeometry args={[0.9, 40]} />
                    <meshStandardMaterial
                        color={palette.dark ? '#2a1d33' : palette.ground}
                        roughness={0.6}
                    />
                </mesh>
            </group>
            <mesh ref={flying} visible={false}>
                <boxGeometry args={[0.34, 0.03, 0.16]} />
                <meshStandardMaterial
                    color={palette.chits[0]}
                    emissive={palette.accent}
                    emissiveIntensity={0.35}
                />
            </mesh>
            {SPRAY.map((_, i) => (
                <mesh
                    key={i}
                    visible={false}
                    ref={(el) => {
                        hearts.current[i] = el;
                    }}
                >
                    <extrudeGeometry args={[heart, PUFFY]} />
                    <meshStandardMaterial
                        color={palette.petals[i % palette.petals.length]}
                        emissive={palette.accent2}
                        emissiveIntensity={0.25}
                        roughness={0.4}
                    />
                </mesh>
            ))}
            {/* A soft pool of light under the jar so it sits in the world. */}
            <pointLight
                position={[0, 3.2, 1.6]}
                intensity={palette.dark ? 14 : 6}
                distance={9}
                color={palette.accent}
            />
        </group>
    );
}

/** The jar's silhouette, spun around its axis: base, belly, shoulder, neck, lip. */
function jarGeometry() {
    const profile = [
        [0, 0],
        [0.82, 0],
        [0.95, 0.12],
        [1.0, 0.5],
        [1.0, 1.35],
        [0.92, 1.62],
        [0.68, 1.78],
        [0.6, 1.9],
        [0.66, 1.96],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(profile, 64);
}
