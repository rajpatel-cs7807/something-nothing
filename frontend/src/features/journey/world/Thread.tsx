import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
    AdditiveBlending,
    BufferAttribute,
    BufferGeometry,
    Color,
    NormalBlending,
    type ShaderMaterial,
} from 'three';

import { SECTION_IDS } from '../../../content/ids';
import { scrollProgress } from '../scrollProgress';
import { useWorldPalette } from '../useTheme';
import { SKY_SIZE, STATIONS } from './layout';

type Vec3 = [number, number, number];
type ShapeFn = (i: number, seed: number) => Vec3;

const add = (a: readonly number[], b: Vec3): Vec3 => [a[0]! + b[0], a[1]! + b[1], a[2]! + b[2]];

/** A point on a heart outline, `t` from 0 to 2π, about 2 units across. */
function heart(t: number): [number, number] {
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [x / 16, y / 16];
}

const jitter = (amount: number) => (Math.random() - 0.5) * amount;

/**
 * One shape per section, in world space, in section order. The same particles
 * move from each shape to the next as she scrolls, so every section is built out
 * of the one before it.
 */
const SHAPES: Record<(typeof SECTION_IDS)[number], ShapeFn> = {
    // A tilted ring around the orb, like a little planet.
    arrival: (_, seed) => {
        const a = seed * Math.PI * 2;
        const r = 1.9 + Math.random() * 0.9;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        return add(STATIONS.orb, [x, z * 0.35 + jitter(0.12), z * 0.94 + jitter(0.12)]);
    },
    // A spiral climbing around the jar.
    jar: (_, seed) => {
        const y = seed * 3.8 - 0.4;
        const a = y * 2.6 + seed * 0.4;
        const r = 2.1 + jitter(0.35);
        return add(STATIONS.jar, [Math.cos(a) * r, y, Math.sin(a) * r]);
    },
    // A frame of stardust around the sky board.
    sky: (_, seed) => {
        const w = SKY_SIZE.width / 2 + 0.6;
        const h = SKY_SIZE.height / 2 + 0.6;
        const perimeter = seed * 4;
        const side = Math.floor(perimeter);
        const f = perimeter - side;
        const [x, y] =
            side === 0
                ? [-w + 2 * w * f, h]
                : side === 1
                  ? [w, h - 2 * h * f]
                  : side === 2
                    ? [w - 2 * w * f, -h]
                    : [-w, -h + 2 * h * f];
        return add(STATIONS.sky, [x + jitter(0.5), y + jitter(0.5), 0.4 + jitter(0.6)]);
    },
    // A swirl of petals around the gift.
    gift: (_, seed) => {
        const a = seed * Math.PI * 6;
        const r = 2.4 + seed * 1.2 + jitter(0.3);
        return add(STATIONS.gift, [Math.cos(a) * r, 0.2 + seed * 4 + jitter(0.3), Math.sin(a) * r]);
    },
    // A big soft heart glowing behind the letter.
    note: (_, seed) => {
        const [x, y] = heart(seed * Math.PI * 2);
        const s = 9 + jitter(0.9);
        return add(STATIONS.sky, [-14 + x * s, 8 + y * s, jitter(1.5)]);
    },
    // A halo around the seal, with sparks drifting up.
    ceremony: (_, seed) => {
        const a = seed * Math.PI * 2 * 3;
        const rising = Math.random() < 0.3;
        const r = rising ? 1 + Math.random() * 2 : 2.4 + jitter(0.25);
        const y = rising ? 0.5 + Math.random() * 3.5 : 0.25 + jitter(0.15);
        return add(STATIONS.seal, [Math.cos(a) * r, y, Math.sin(a) * r]);
    },
    // Sound waves spreading out from the microphone.
    afterparty: (_, seed) => {
        const ring = Math.floor(seed * 4);
        const a = (seed * 4 - ring) * Math.PI * 2;
        const r = 1.5 + ring * 0.75 + jitter(0.12);
        return add(STATIONS.voice, [Math.cos(a) * r, 1.3 + Math.sin(a) * r, -0.6 + jitter(0.2)]);
    },
    // Everything comes together as one heart around where it all started.
    ending: (_, seed) => {
        const [x, y] = heart(seed * Math.PI * 2);
        const s = 3.6 + jitter(0.35);
        return add(STATIONS.orb, [x * s, 0.6 + y * s, jitter(0.6)]);
    },
};

function threadGeometry(count: number) {
    const geometry = new BufferGeometry();
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) seeds[i] = (i + Math.random() * 0.5) / count;

    SECTION_IDS.forEach((id, s) => {
        const data = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) data.set(SHAPES[id](i, seeds[i]!), i * 3);
        geometry.setAttribute(s === 0 ? 'position' : `aShape${s}`, new BufferAttribute(data, 3));
    });
    const random = new Float32Array(count);
    for (let i = 0; i < count; i++) random[i] = Math.random();
    geometry.setAttribute('aSeed', new BufferAttribute(random, 1));
    return geometry;
}

/**
 * The thread that ties the journey together: a few thousand glowing grains that
 * gather around the orb, then flow on to form each next section's shape as she
 * scrolls (a spiral round the jar, a frame for the sky, a heart behind the letter,
 * sound waves at the microphone, and one big heart at the end).
 */
export function Thread({ count }: { count: number }) {
    const palette = useWorldPalette();
    const material = useRef<ShaderMaterial>(null);
    const geometry = useMemo(() => threadGeometry(count), [count]);
    const target = useMemo(() => new Color(), []);
    const uniforms = useMemo(
        () => ({
            uPos: { value: 0 },
            uIntro: { value: 0 },
            uTime: { value: 0 },
            uSpeed: { value: 0 },
            uColorA: { value: new Color() },
            uColorB: { value: new Color() },
            uColorC: { value: new Color() },
            uDark: { value: 1 },
        }),
        [],
    );

    useFrame((state, delta) => {
        const u = material.current?.uniforms;
        if (!u) return;
        const ease = 1 - Math.exp(-4 * delta);
        const step = (scrollProgress.position - u.uPos!.value) * ease;
        u.uPos!.value += step;
        // How fast she's moving between sections, smoothed: the ribbon swirls with it.
        const speed = Math.min(1, Math.abs(step) / Math.max(delta, 1e-3) / 1.5);
        u.uSpeed!.value += (speed - u.uSpeed!.value) * (1 - Math.exp(-3 * delta));
        u.uIntro!.value += (scrollProgress.intro - u.uIntro!.value) * ease;
        u.uTime!.value = state.clock.elapsedTime;
        u.uColorA!.value.lerp(target.set(palette.accent), ease);
        u.uColorB!.value.lerp(target.set(palette.accent2), ease);
        u.uColorC!.value.lerp(target.set(palette.accent3), ease);
        u.uDark!.value = palette.dark ? 1 : 0;
    });

    return (
        <points geometry={geometry} frustumCulled={false}>
            <shaderMaterial
                ref={material}
                uniforms={uniforms}
                vertexShader={VERTEX}
                fragmentShader={FRAGMENT}
                transparent
                depthWrite={false}
                blending={palette.dark ? AdditiveBlending : NormalBlending}
            />
        </points>
    );
}

const LAST = SECTION_IDS.length - 1;

const VERTEX = /* glsl */ `
    uniform float uPos;
    uniform float uIntro;
    uniform float uTime;
    uniform float uSpeed;
    attribute float aSeed;
    ${SECTION_IDS.slice(1)
        .map((_, i) => `attribute vec3 aShape${i + 1};`)
        .join('\n    ')}
    varying float vSeed;
    varying float vAlpha;

    vec3 shape(float i) {
        ${SECTION_IDS.slice(0, -1)
            .map((_, i) => `if (i < ${i + 0.5}) return ${i === 0 ? 'position' : `aShape${i}`};`)
            .join('\n        ')}
        return aShape${LAST};
    }

    void main() {
        float pos = clamp(uPos, 0.0, ${LAST.toFixed(1)});
        float index = floor(pos);
        float f = pos - index;
        // Grains leave at slightly different moments, so the shape flows rather than jumps.
        float t = clamp((f - aSeed * 0.35) / 0.65, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        vec3 p = mix(shape(index), shape(min(index + 1.0, ${LAST.toFixed(1)})), t);

        // In flight, each grain arcs up and sways, like a ribbon in the wind.
        float arc = sin(t * 3.14159);
        p += vec3(sin(aSeed * 50.0 + uTime) * 0.9, 1.8 + cos(aSeed * 31.0) * 1.2,
                  cos(aSeed * 23.0 + uTime) * 0.9) * arc;

        // Before she scrolls, the grains drift far out; the first scroll draws them in.
        vec3 dir = normalize(vec3(sin(aSeed * 91.0), cos(aSeed * 47.0), sin(aSeed * 13.0) - 0.4));
        p = mix(p + dir * (8.0 + aSeed * 10.0), p, smoothstep(0.0, 1.0, uIntro));

        // Moving fast, the grains loosen into a swirl, then settle back when she stops.
        float swirl = uSpeed * (0.3 + aSeed * 0.5);
        p += vec3(sin(uTime * 3.0 + aSeed * 40.0), cos(uTime * 2.6 + aSeed * 25.0),
                  sin(uTime * 2.2 + aSeed * 17.0)) * swirl;

        // Always a little alive.
        p += vec3(sin(uTime * 0.8 + aSeed * 30.0), cos(uTime * 0.7 + aSeed * 20.0),
                  sin(uTime * 0.6 + aSeed * 10.0)) * 0.07;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + aSeed * 60.0);
        // Capped, so dust drifting past the lens stays a speck, not a blurry blob.
        gl_PointSize = min((1.4 + aSeed * 2.2) * twinkle * (42.0 / -mv.z), 7.0);
        vSeed = aSeed;
        // Fade whatever comes very close to the camera.
        vAlpha = (0.35 + 0.65 * uIntro) * smoothstep(2.0, 6.0, -mv.z);
    }
`;

const FRAGMENT = /* glsl */ `
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;
    uniform float uDark;
    varying float vSeed;
    varying float vAlpha;

    void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        vec3 color = vSeed < 0.5 ? mix(uColorA, uColorB, vSeed * 2.0)
                                 : mix(uColorB, uColorC, vSeed * 2.0 - 1.0);
        // Dark themes glow with a warm-white core; light themes keep solid colour.
        color = mix(color, mix(color, vec3(1.0, 0.97, 0.92), smoothstep(0.25, 0.0, d) * 0.6), uDark);
        gl_FragColor = vec4(color, glow * vAlpha);
    }
`;
