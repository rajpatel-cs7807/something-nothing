import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, type Group, type Mesh, type MeshStandardMaterial } from 'three';

import { useWorldPalette } from '../useTheme';
import { voiceLevel } from '../voice/voiceLevel';
import { heartShape, PUFFY } from './heartShape';
import { STATIONS } from './layout';

const BUBBLES = 9;

/**
 * A little studio microphone for her voice note. It bobs and turns while idle;
 * while she records, its head glows and pulses with her voice and rings ripple out.
 * Small hearts float up all the while.
 */
export function Microphone() {
    const palette = useWorldPalette();
    const mic = useRef<Group>(null);
    const glow = useRef<MeshStandardMaterial>(null);
    const rings = useRef<(Mesh | null)[]>([]);
    const bubbles = useRef<(Mesh | null)[]>([]);
    const level = useRef(0);
    const heart = useMemo(() => heartShape(0.32), []);
    const offsets = useMemo(
        () =>
            Array.from({ length: BUBBLES }, (_, i) => ({
                x: Math.sin(i * 2.4) * 1.8,
                phase: i / BUBBLES,
            })),
        [],
    );

    useFrame((state, delta) => {
        const time = state.clock.elapsedTime;
        level.current = MathUtils.damp(level.current, voiceLevel.current, 12, delta);
        const loud = Math.min(1, level.current * 2.2);

        if (mic.current) {
            mic.current.position.y = Math.sin(time * 1.2) * 0.12;
            mic.current.rotation.y = Math.sin(time * 0.5) * 0.35;
            mic.current.rotation.z = Math.sin(time * 0.8) * 0.05;
            mic.current.scale.setScalar(1 + loud * 0.12);
        }
        if (glow.current)
            glow.current.emissiveIntensity = 0.25 + loud * 2.2 + Math.sin(time * 2) * 0.08;

        rings.current.forEach((ring, i) => {
            if (!ring) return;
            const t = (time * (0.35 + loud * 0.6) + i / 3) % 1;
            ring.scale.setScalar(1 + t * 2.2);
            (ring.material as MeshStandardMaterial).opacity = (1 - t) * (0.25 + loud * 0.6);
        });
        bubbles.current.forEach((bubble, i) => {
            if (!bubble) return;
            const { x, phase } = offsets[i]!;
            const t = (time * 0.12 + phase) % 1;
            bubble.position.set(
                x + Math.sin(time + i) * 0.25,
                -0.5 + t * 5,
                -0.4 + Math.cos(i) * 0.6,
            );
            bubble.scale.setScalar(Math.sin(t * Math.PI) * 0.9 + 0.001);
        });
    });

    return (
        <group position={STATIONS.voice}>
            <group ref={mic}>
                {/* Head: a glowing ball with a grille over it. */}
                <mesh position={[0, 2, 0]}>
                    <sphereGeometry args={[0.72, 40, 32]} />
                    <meshStandardMaterial
                        ref={glow}
                        color={palette.accent}
                        emissive={palette.accent}
                        roughness={0.35}
                        metalness={0.2}
                    />
                </mesh>
                <mesh position={[0, 2, 0]}>
                    <sphereGeometry args={[0.76, 18, 14]} />
                    <meshStandardMaterial
                        color={palette.star}
                        wireframe
                        transparent
                        opacity={0.55}
                    />
                </mesh>
                {/* Collar, handle and a little stand. */}
                <mesh position={[0, 1.28, 0]}>
                    <cylinderGeometry args={[0.5, 0.42, 0.22, 32]} />
                    <meshStandardMaterial color={palette.ribbon} metalness={0.6} roughness={0.25} />
                </mesh>
                <RoundedBox args={[0.5, 1.4, 0.5]} radius={0.22} position={[0, 0.5, 0]}>
                    <meshStandardMaterial color={palette.box} roughness={0.4} />
                </RoundedBox>
                <mesh position={[0, 0.62, 0.26]}>
                    <sphereGeometry args={[0.07, 16, 12]} />
                    <meshStandardMaterial
                        color="#ff4d6d"
                        emissive="#ff4d6d"
                        emissiveIntensity={1.2}
                    />
                </mesh>
                <mesh position={[0, -0.28, 0]}>
                    <cylinderGeometry args={[0.9, 1, 0.16, 40]} />
                    <meshStandardMaterial color={palette.ribbon} metalness={0.5} roughness={0.3} />
                </mesh>
            </group>

            {[0, 1, 2].map((i) => (
                <mesh
                    key={i}
                    ref={(el) => {
                        rings.current[i] = el;
                    }}
                    position={[0, 2, -0.2]}
                >
                    <torusGeometry args={[0.9, 0.025, 8, 64]} />
                    <meshStandardMaterial
                        color={palette.accent2}
                        emissive={palette.accent2}
                        emissiveIntensity={0.8}
                        transparent
                        depthWrite={false}
                    />
                </mesh>
            ))}

            {offsets.map((_, i) => (
                <mesh
                    key={i}
                    ref={(el) => {
                        bubbles.current[i] = el;
                    }}
                    rotation={[0, 0, 0]}
                >
                    <extrudeGeometry args={[heart, PUFFY]} />
                    <meshStandardMaterial
                        color={palette.petals[i % palette.petals.length]}
                        emissive={palette.petals[i % palette.petals.length]}
                        emissiveIntensity={0.35}
                        roughness={0.4}
                    />
                </mesh>
            ))}
            <pointLight
                position={[0, 2.4, 2]}
                intensity={palette.dark ? 10 : 5}
                distance={8}
                color={palette.accent}
            />
        </group>
    );
}
