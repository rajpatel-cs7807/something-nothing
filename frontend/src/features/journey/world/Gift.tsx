import { RoundedBox, useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    AdditiveBlending,
    BufferAttribute,
    BufferGeometry,
    Color,
    MathUtils,
    NormalBlending,
    type Group,
    type Points,
    type ShaderMaterial,
} from 'three';

import { SECTION_IDS } from '../../../content/ids';
import { useContent } from '../../../content/ContentProvider';
import { scrollProgress } from '../scrollProgress';
import { useStage } from '../stage';
import { useWorldPalette } from '../useTheme';
import { Bouquet } from './Bouquet';
import { meantForPage } from './interaction';
import { STATIONS } from './layout';
import { sampleTextPoints } from './textPoints';

const BOX = 1.7;
const NAME_FONT = '"Bricolage Grotesque Variable", "Arial Black", sans-serif';

/**
 * The mystery gift: a wrapped box that she shakes, unties and opens, one step
 * at a time. It is empty. Then sparks rise out of it and spell her name above
 * it, and a bouquet of flowers grows out of the box.
 */
export function Gift({ particles }: { particles: number }) {
    const { giftPhase, advanceGift, shakes } = useStage();
    const palette = useWorldPalette();
    const name = useContent().meta.recipientName.toUpperCase();
    const [hovered, setHovered] = useState(false);
    useCursor(hovered && giftPhase !== 'open');

    const root = useRef<Group>(null);
    const lid = useRef<Group>(null);
    const ribbon = useRef<Group>(null);
    const bow = useRef<Group>(null);
    const motion = useRef({ shakes, shakeAt: -10, untie: 0, open: 0, name: 0, bloom: 0 });

    const untied = giftPhase === 'untied' || giftPhase === 'open';
    const opened = giftPhase === 'open';

    useFrame((state, delta) => {
        const m = motion.current;
        const now = state.clock.elapsedTime;
        if (shakes !== m.shakes) {
            m.shakes = shakes;
            m.shakeAt = now;
        }
        const ease = 1 - Math.exp(-3 * delta);
        m.untie = MathUtils.lerp(m.untie, untied ? 1 : 0, ease);
        m.open = MathUtils.lerp(m.open, opened ? 1 : 0, ease);
        // The name only forms once the lid is mostly off.
        m.name = MathUtils.lerp(m.name, opened && m.open > 0.7 ? 1 : 0, ease * 0.7);
        // The flowers take their time: a steady grow once the lid is off, quick to fold away.
        m.bloom =
            opened && m.open > 0.8
                ? Math.min(1, m.bloom + delta / 4.5)
                : Math.max(0, m.bloom - delta);

        if (root.current) {
            const t = now - m.shakeAt;
            const wobble = t < 0.9 ? Math.sin(t * 34) * 0.14 * (1 - t / 0.9) : 0;
            root.current.rotation.z = wobble;
            root.current.position.y =
                t < 0.9 ? Math.abs(Math.sin(t * 17)) * 0.12 * (1 - t / 0.9) : 0;
            root.current.rotation.y = Math.sin(now * 0.35) * 0.18;
        }
        if (ribbon.current) {
            ribbon.current.scale.set(1, 1 - m.untie * 0.98, 1);
            ribbon.current.visible = m.untie < 0.97;
        }
        if (bow.current) {
            bow.current.position.y = BOX / 2 + 0.36 + m.untie * 2.6;
            bow.current.rotation.z = m.untie * 2.4;
            bow.current.scale.setScalar(1 - m.untie);
        }
        if (lid.current) {
            // Lifted off in an arc and leant against the box's side.
            const o = m.open;
            lid.current.position.set(
                o * 1.6,
                BOX / 2 + Math.sin(o * Math.PI) * 0.9 - o * 0.9,
                o * 0.2,
            );
            lid.current.rotation.set(o * 0.12, 0, -o * 1.25);
        }
    });

    const onClick = (event: ThreeEvent<MouseEvent>) => {
        if (meantForPage(event) || opened) return;
        event.stopPropagation();
        advanceGift();
    };

    return (
        <group position={STATIONS.gift}>
            <group
                ref={root}
                onClick={onClick}
                onPointerOver={(event) => {
                    event.stopPropagation();
                    setHovered(true);
                }}
                onPointerOut={() => setHovered(false)}
            >
                <RoundedBox args={[BOX, BOX, BOX]} radius={0.06} smoothness={3} position-y={0}>
                    <meshStandardMaterial color={palette.box} roughness={0.55} metalness={0.05} />
                </RoundedBox>
                {/* The box's dark inside, seen once the lid is off. */}
                <mesh position-y={BOX / 2 + 0.002} rotation-x={-Math.PI / 2}>
                    <planeGeometry args={[BOX - 0.16, BOX - 0.16]} />
                    <meshStandardMaterial
                        color={palette.dark ? '#1a0f14' : palette.ground}
                        roughness={1}
                    />
                </mesh>
                <group ref={lid} position-y={BOX / 2}>
                    <RoundedBox
                        args={[BOX + 0.12, 0.34, BOX + 0.12]}
                        radius={0.05}
                        smoothness={3}
                        position-y={0.12}
                    >
                        <meshStandardMaterial color={palette.box} roughness={0.5} />
                    </RoundedBox>
                </group>
                <group ref={ribbon}>
                    <mesh>
                        <boxGeometry args={[0.26, BOX + 0.46, BOX + 0.14]} />
                        <meshStandardMaterial
                            color={palette.ribbon}
                            roughness={0.3}
                            metalness={0.4}
                        />
                    </mesh>
                    <mesh>
                        <boxGeometry args={[BOX + 0.14, BOX + 0.46, 0.26]} />
                        <meshStandardMaterial
                            color={palette.ribbon}
                            roughness={0.3}
                            metalness={0.4}
                        />
                    </mesh>
                </group>
                <group ref={bow} position-y={BOX / 2 + 0.36}>
                    {[-1, 1].map((side) => (
                        <mesh key={side} position-x={side * 0.32} rotation={[0, 0, side * 0.5]}>
                            <torusGeometry args={[0.26, 0.08, 12, 32]} />
                            <meshStandardMaterial
                                color={palette.ribbon}
                                roughness={0.3}
                                metalness={0.4}
                            />
                        </mesh>
                    ))}
                </group>
            </group>
            <Bouquet top={BOX / 2} bloom={motion} />
            <NameSparks
                word={name}
                count={particles}
                progress={motion}
                color={palette.accent}
                additive={palette.dark}
            />
            <pointLight
                position={[0, 3.5, 2.5]}
                intensity={palette.dark ? 16 : 8}
                distance={10}
                color={palette.accent3}
            />
        </group>
    );
}

const GIFT_INDEX = SECTION_IDS.indexOf('gift');

/** Sparks that wait inside the box and, once it opens, rise to spell the word. */
function NameSparks({
    word,
    count,
    progress,
    color,
    additive,
}: {
    word: string;
    count: number;
    progress: { current: { name: number } };
    color: string;
    additive: boolean;
}) {
    const [geometry, setGeometry] = useState<BufferGeometry | null>(null);
    const uniforms = useMemo(
        () => ({ uForm: { value: 0 }, uTime: { value: 0 }, uColor: { value: new Color() } }),
        [],
    );

    useEffect(() => {
        let cancelled = false;
        let built: BufferGeometry | null = null;
        void sampleTextPoints(word, count, 4.8, NAME_FONT).then((targets) => {
            if (cancelled || targets.length === 0) return;
            built = sparkGeometry(targets);
            setGeometry(built);
        });
        return () => {
            cancelled = true;
            built?.dispose();
        };
    }, [word, count]);

    const material = useRef<ShaderMaterial>(null);
    const points = useRef<Points>(null);

    useFrame((state) => {
        // The name belongs to the gift's moment; in the final wide shot it would crowd the text.
        if (points.current) points.current.visible = scrollProgress.position < GIFT_INDEX + 1;
        const u = material.current?.uniforms;
        if (!u) return;
        u.uForm!.value = progress.current.name;
        u.uTime!.value = state.clock.elapsedTime;
        u.uColor!.value.set(color);
    });

    if (!geometry) return null;
    return (
        <points ref={points} geometry={geometry} frustumCulled={false}>
            <shaderMaterial
                ref={material}
                uniforms={uniforms}
                vertexShader={SPARK_VERTEX}
                fragmentShader={SPARK_FRAGMENT}
                transparent
                depthWrite={false}
                blending={additive ? AdditiveBlending : NormalBlending}
            />
        </points>
    );
}

function sparkGeometry(targets: Float32Array) {
    const count = targets.length / 2;
    const start = new Float32Array(count * 3);
    const end = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
        start[i * 3] = (Math.random() - 0.5) * BOX * 0.8;
        start[i * 3 + 1] = (Math.random() - 0.5) * BOX * 0.6;
        start[i * 3 + 2] = (Math.random() - 0.5) * BOX * 0.8;
        end[i * 3] = targets[i * 2]!;
        end[i * 3 + 1] = targets[i * 2 + 1]! + 3.3;
        end[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
        seed[i] = Math.random();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(start, 3));
    geometry.setAttribute('aEnd', new BufferAttribute(end, 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seed, 1));
    return geometry;
}

const SPARK_VERTEX = /* glsl */ `
    uniform float uForm;
    uniform float uTime;
    attribute vec3 aEnd;
    attribute float aSeed;
    varying float vAlpha;

    void main() {
        float t = clamp((uForm - aSeed * 0.3) / 0.7, 0.0, 1.0);
        float e = t * t * (3.0 - 2.0 * t);
        vec3 p = mix(position, aEnd, e);
        // Rise in an arc rather than a straight line.
        p.y += sin(e * 3.14159) * (1.2 + aSeed * 1.5);
        p.x += sin(e * 3.14159) * (aSeed - 0.5) * 2.0;
        // Once formed, a gentle shimmer.
        p += vec3(sin(uTime * 1.3 + aSeed * 50.0), cos(uTime * 1.1 + aSeed * 30.0), 0.0) * 0.025 * e;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + aSeed * 2.5) * (30.0 / -mv.z);
        vAlpha = smoothstep(0.0, 0.15, uForm) * (0.55 + 0.45 * sin(uTime * 3.0 + aSeed * 20.0) * 0.5 + 0.25);
    }
`;

const SPARK_FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    varying float vAlpha;

    void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(uColor, glow * vAlpha);
    }
`;
