import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
    CatmullRomCurve3,
    MathUtils,
    SphereGeometry,
    TubeGeometry,
    Vector3,
    type Group,
    type Mesh,
} from 'three';

import { seeded } from '../keepsakes/canvasText';
import { useWorldPalette } from '../useTheme';

const FLOWERS = 7;
const STEM_SEGMENTS = 32;

interface FlowerSpec {
    curve: CatmullRomCurve3;
    stem: TubeGeometry;
    petals: number;
    petalColor: string;
    size: number;
    /** When this flower starts growing, as a share of the bloom. */
    delay: number;
    leaves: { at: number; side: number }[];
}

/**
 * Flowers that grow out of the open gift box: stems rise and curve, leaves
 * unfurl, and each head opens its petals, one flower after another. Then a
 * few petals drift down. Everything is generated here (no models to download),
 * coloured by her theme, and driven by `bloom` (0 to 1), which the gift sets.
 */
export function Bouquet({ top, bloom }: { top: number; bloom: { current: { bloom: number } } }) {
    const palette = useWorldPalette();
    const flowers = useMemo(() => buildFlowers(top, palette.petals), [top, palette.petals]);
    const petal = useMemo(() => new SphereGeometry(1, 14, 10), []);
    const heads = useRef<(Group | null)[]>([]);
    const leafRefs = useRef<(Mesh | null)[]>([]);
    const stems = useRef<(Mesh | null)[]>([]);
    const drifting = useRef<Group>(null);

    useEffect(
        () => () => {
            flowers.forEach((flower) => flower.stem.dispose());
            petal.dispose();
        },
        [flowers, petal],
    );

    useFrame((state) => {
        const b = bloom.current.bloom;
        const now = state.clock.elapsedTime;

        flowers.forEach((flower, i) => {
            const g = MathUtils.clamp((b - flower.delay) / 0.55, 0, 1);
            const grow = MathUtils.smoothstep(g, 0, 0.7);
            const open = MathUtils.smoothstep(g, 0.55, 1);

            // Stems grow by drawing more of the tube, so they rise along their curve.
            const stem = stems.current[i]?.geometry;
            if (stem) {
                const indexCount = stem.index?.count ?? 0;
                stem.setDrawRange(0, Math.floor((indexCount / 6) * grow) * 6);
            }

            const head = heads.current[i];
            if (head) {
                head.position.copy(flower.curve.getPointAt(Math.max(0.001, grow)));
                head.scale.setScalar(
                    grow > 0.02 ? flower.size * MathUtils.lerp(0.15, 1, open) : 0.0001,
                );
                head.rotation.y = now * 0.15 + i;
                // Each petal leans out from closed (upright) to open.
                head.children.forEach((child, k) => {
                    if (k === 0) return; // the centre
                    const inner = child.children[0];
                    if (inner)
                        inner.rotation.x =
                            MathUtils.lerp(-1.35, -0.35, open) + Math.sin(now * 1.4 + k) * 0.03;
                });
            }
        });

        leafRefs.current.forEach((leaf, j) => {
            if (!leaf) return;
            const flower = flowers[Math.floor(j / 2)]!;
            const spec = flower.leaves[j % 2]!;
            const g = MathUtils.clamp((b - flower.delay) / 0.55, 0, 1);
            const grown = MathUtils.smoothstep(g, spec.at * 0.7, spec.at * 0.7 + 0.3);
            leaf.position.copy(flower.curve.getPointAt(spec.at));
            const k = Math.max(grown, 0.0001);
            leaf.scale.set(0.07 * k, 0.02 * k, 0.24 * k);
        });

        if (drifting.current) {
            drifting.current.visible = b > 0.85;
            drifting.current.children.forEach((child, k) => {
                const t = (now * 0.12 + k * 0.137) % 1;
                child.position.set(
                    Math.sin(k * 2.1 + now * 0.4) * (1.2 + (k % 3) * 0.4),
                    top + 3.2 - t * 4.2,
                    Math.cos(k * 1.7) * 1.1,
                );
                child.rotation.set(now + k, now * 0.7 + k, 0);
            });
        }
    });

    return (
        <group>
            {flowers.map((flower, i) => (
                <group key={i}>
                    <mesh
                        geometry={flower.stem}
                        ref={(node) => {
                            stems.current[i] = node;
                        }}
                    >
                        <meshStandardMaterial color={palette.stem} roughness={0.7} />
                    </mesh>
                    {flower.leaves.map((leaf, k) => (
                        <mesh
                            key={k}
                            ref={(node) => {
                                leafRefs.current[i * 2 + k] = node;
                            }}
                            geometry={petal}
                            rotation={[0.5, leaf.side * 1.2, leaf.side * 0.6]}
                            scale={0.0001}
                        >
                            <meshStandardMaterial color={palette.leaf} roughness={0.6} />
                        </mesh>
                    ))}
                    <group
                        ref={(node) => {
                            heads.current[i] = node;
                        }}
                        scale={0.0001}
                    >
                        <mesh geometry={petal} scale={0.1}>
                            <meshStandardMaterial
                                color={palette.accent3}
                                emissive={palette.accent3}
                                emissiveIntensity={0.25}
                                roughness={0.5}
                            />
                        </mesh>
                        {Array.from({ length: flower.petals }, (_, k) => (
                            <group key={k} rotation-y={(k / flower.petals) * Math.PI * 2}>
                                <group>
                                    <mesh
                                        geometry={petal}
                                        position={[0, 0.02, 0.2]}
                                        scale={[0.13, 0.03, 0.24]}
                                    >
                                        <meshStandardMaterial
                                            color={flower.petalColor}
                                            roughness={0.55}
                                            emissive={flower.petalColor}
                                            emissiveIntensity={palette.dark ? 0.12 : 0.05}
                                        />
                                    </mesh>
                                </group>
                            </group>
                        ))}
                    </group>
                </group>
            ))}
            <group ref={drifting} visible={false}>
                {Array.from({ length: 14 }, (_, k) => (
                    <mesh key={k} geometry={petal} scale={[0.06, 0.015, 0.1]}>
                        <meshStandardMaterial
                            color={palette.petals[k % palette.petals.length]}
                            roughness={0.6}
                        />
                    </mesh>
                ))}
            </group>
        </group>
    );
}

/** Seven flowers fanned out of the box, each with its own height, lean and colour. */
function buildFlowers(top: number, colors: string[]): FlowerSpec[] {
    const random = seeded(11);
    return Array.from({ length: FLOWERS }, (_, i) => {
        const spread = (i / (FLOWERS - 1) - 0.5) * 2; // -1 … 1
        const height = 0.9 + random() * 0.8 - Math.abs(spread) * 0.3;
        const end = new Vector3(spread * 1.25, top + height, (random() - 0.5) * 0.9);
        const start = new Vector3(spread * 0.25, top - 0.25, (random() - 0.5) * 0.4);
        const middle = start
            .clone()
            .lerp(end, 0.5)
            .add(new Vector3(spread * 0.2, 0.1, (random() - 0.5) * 0.4));
        const curve = new CatmullRomCurve3([start, middle, end]);
        return {
            curve,
            stem: new TubeGeometry(curve, STEM_SEGMENTS, 0.03, 6, false),
            petals: 6 + Math.floor(random() * 3),
            petalColor: colors[i % colors.length]!,
            size: 0.85 + random() * 0.45,
            delay: (Math.abs(spread) * 0.5 + random() * 0.2) * 0.5,
            leaves: [
                { at: 0.35 + random() * 0.1, side: 1 },
                { at: 0.55 + random() * 0.1, side: -1 },
            ],
        };
    });
}
