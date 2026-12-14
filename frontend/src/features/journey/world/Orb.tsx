import { MeshDistortMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ComponentRef } from 'react';
import {
    AdditiveBlending,
    NormalBlending,
    BufferAttribute,
    BufferGeometry,
    Color,
    MathUtils,
    type Group,
    type PointLight,
    type ShaderMaterial,
} from 'three';

import { scrollProgress } from '../scrollProgress';
import { useWorldPalette } from '../useTheme';
import { STATIONS } from './layout';

const ORB_RADIUS = 1.1;

/**
 * The opening moment: loose dust that pulls itself together into a glowing orb
 * as she starts to scroll. Its colour, and the light it throws on everything
 * nearby, follow her theme.
 */
export function Orb({ count }: { count: number }) {
    const palette = useWorldPalette();
    const group = useRef<Group>(null);
    const light = useRef<PointLight>(null);
    const core = useRef<ComponentRef<typeof MeshDistortMaterial>>(null);
    const target = useRef(new Color());
    const dust = useRef<ShaderMaterial>(null);
    const geometry = useMemo(() => dustGeometry(count), [count]);
    const uniforms = useMemo(
        () => ({
            uGather: { value: 0 },
            uTime: { value: 0 },
            uColor: { value: new Color() },
            uLight: { value: 0 },
        }),
        [],
    );

    useFrame((state, delta) => {
        const gather = MathUtils.smoothstep(scrollProgress.intro, 0.02, 0.95);
        const ease = 1 - Math.exp(-2.5 * delta);
        const color = target.current.set(palette.accent);
        const u = dust.current?.uniforms;
        if (!u) return;

        u.uGather!.value = MathUtils.lerp(u.uGather!.value, gather, ease);
        u.uTime!.value = state.clock.elapsedTime;
        u.uColor!.value.lerp(color, ease);
        u.uLight!.value = palette.dark ? 0 : 1;
        const gathered: number = u.uGather!.value;

        if (core.current) {
            core.current.color.lerp(color, ease);
            core.current.emissive.lerp(color, ease);
            core.current.distort = 0.25 + 0.2 * Math.sin(state.clock.elapsedTime * 0.6);
        }
        if (light.current) {
            light.current.color.lerp(color, ease);
            light.current.intensity = (6 + 34 * gathered) * (palette.dark ? 1 : 0.5);
        }
        if (group.current) {
            const scale = 0.15 + 0.85 * gathered;
            group.current.scale.setScalar(scale);
            group.current.rotation.y += delta * 0.15;
        }
    });

    return (
        <group position={STATIONS.orb}>
            <points geometry={geometry} frustumCulled={false}>
                <shaderMaterial
                    ref={dust}
                    uniforms={uniforms}
                    vertexShader={DUST_VERTEX}
                    fragmentShader={DUST_FRAGMENT}
                    transparent
                    depthWrite={false}
                    blending={palette.dark ? AdditiveBlending : NormalBlending}
                />
            </points>
            <group ref={group}>
                <mesh>
                    <icosahedronGeometry args={[ORB_RADIUS, 24]} />
                    <MeshDistortMaterial
                        ref={core}
                        color={palette.accent}
                        emissive={palette.accent}
                        emissiveIntensity={palette.dark ? 0.85 : 0.45}
                        roughness={0.25}
                        metalness={0.1}
                        distort={0.3}
                        speed={1.4}
                    />
                </mesh>
            </group>
            <pointLight ref={light} distance={26} decay={1.6} />
        </group>
    );
}

/** Each grain starts scattered and has a home on a shell around the orb. */
function dustGeometry(count: number) {
    const start = new Float32Array(count * 3);
    const home = new Float32Array(count * 3);
    const seed = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const far = 6 + Math.random() * 16;
        const near = ORB_RADIUS * (1.15 + Math.random() * 0.9);
        const dir = [
            Math.sin(phi) * Math.cos(theta),
            Math.cos(phi),
            Math.sin(phi) * Math.sin(theta),
        ];
        for (let axis = 0; axis < 3; axis++) {
            start[i * 3 + axis] = dir[axis]! * far + (Math.random() - 0.5) * 4;
            home[i * 3 + axis] = dir[axis]! * near;
        }
        seed[i] = Math.random();
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(start, 3));
    geometry.setAttribute('aHome', new BufferAttribute(home, 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seed, 1));
    return geometry;
}

const DUST_VERTEX = /* glsl */ `
    uniform float uGather;
    uniform float uTime;
    attribute vec3 aHome;
    attribute float aSeed;
    varying float vAlpha;

    void main() {
        // Grains arrive at slightly different moments, so the orb assembles rather than snaps.
        float t = clamp((uGather - aSeed * 0.35) / 0.65, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        vec3 p = mix(position, aHome, t);
        float swirl = uTime * (0.08 + aSeed * 0.12) * (0.4 + t);
        p.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * p.xz;
        p.y += sin(uTime * 0.7 + aSeed * 40.0) * 0.12 * (1.0 - t);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 + aSeed * 1.8) * (34.0 / -mv.z);
        vAlpha = 0.35 + 0.65 * t;
    }
`;

const DUST_FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    uniform float uLight;
    varying float vAlpha;

    void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        // On dark themes the grains glow warm-white; on light ones they keep their colour.
        vec3 tint = mix(mix(vec3(1.0, 0.95, 0.88), uColor, 0.55), uColor * 0.9, uLight);
        gl_FragColor = vec4(tint, glow * vAlpha);
    }
`;
