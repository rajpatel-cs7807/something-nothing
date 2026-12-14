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
import { meantForPage } from './interaction';
import { STATIONS } from './layout';

const CHITS = 46;

/**
 * A glass jar full of folded paper chits. Tapping it (or the page button) pulls
 * one out: the jar gives a little hop, the cork pops up, and a chit spins out
 * towards her while the note unfolds on the page.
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
