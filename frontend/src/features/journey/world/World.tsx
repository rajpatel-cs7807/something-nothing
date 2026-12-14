import { Environment, Lightformer, PerformanceMonitor, Sparkles, Stars } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useState } from 'react';

import { CameraRig } from './CameraRig';
import { Gift } from './Gift';
import { Jar } from './Jar';
import { Orb } from './Orb';
import { COLORS } from './palette';
import { Seal } from './Seal';
import { SkyBoard } from './SkyBoard';
import { Station } from './Station';

/** Smaller screens get fewer particles and a lower pixel ratio, to stay smooth and cool. */
const compact = () => window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;

/**
 * The 3D world behind the page: one fixed, full-screen canvas. The page's own
 * scrolling drives the camera (see `CameraRig`), and clicks anywhere on the page
 * reach the objects, which is why the canvas listens on `eventSource`.
 */
export default function World({
    eventSource,
    onReady,
}: {
    eventSource: HTMLElement;
    onReady: () => void;
}) {
    const [small] = useState(compact);
    const maxDpr = small ? 1.5 : 1.75;
    const [dpr, setDpr] = useState(maxDpr);

    return (
        <div aria-hidden className="pointer-events-none fixed inset-0">
            <Canvas
                eventSource={eventSource}
                eventPrefix="client"
                dpr={[1, dpr]}
                gl={{ antialias: !small, powerPreference: 'high-performance' }}
                camera={{ fov: small ? 52 : 42, near: 0.1, far: 140, position: [0, 0.4, 11] }}
                onCreated={onReady}
            >
                <PerformanceMonitor onDecline={() => setDpr(1)} />
                <color attach="background" args={[COLORS.night]} />
                <fog attach="fog" args={[COLORS.night, 14, 62]} />

                <ambientLight intensity={0.25} />
                <hemisphereLight args={[COLORS.rose, COLORS.night, 0.35]} />
                <directionalLight position={[6, 10, 8]} intensity={0.6} color={COLORS.cream} />

                {/* Soft studio light baked once into reflections: no image downloads. */}
                <Environment resolution={128} frames={1}>
                    <Lightformer
                        form="rect"
                        intensity={2}
                        position={[0, 5, -6]}
                        scale={[12, 2, 1]}
                        color={COLORS.cream}
                    />
                    <Lightformer
                        form="ring"
                        intensity={3}
                        position={[-6, 2, 4]}
                        scale={3}
                        color={COLORS.marigold}
                    />
                    <Lightformer
                        form="rect"
                        intensity={1.5}
                        position={[6, -1, 3]}
                        scale={[4, 6, 1]}
                        color={COLORS.rose}
                    />
                </Environment>

                <Stars
                    radius={90}
                    depth={50}
                    count={small ? 1600 : 3500}
                    factor={3.2}
                    fade
                    speed={0.5}
                />
                <Sparkles
                    count={small ? 60 : 140}
                    scale={[46, 14, 70]}
                    position={[0, 2, -16]}
                    size={2.2}
                    speed={0.25}
                    opacity={0.5}
                    color={COLORS.marigold}
                />

                <Station sections={['arrival', 'mood']} inEnding>
                    <Orb count={small ? 1200 : 2600} />
                </Station>
                <Station sections={['jar']}>
                    <Jar />
                </Station>
                <Station sections={['sky']} inEnding>
                    <SkyBoard />
                </Station>
                <Station sections={['gift']}>
                    <Gift particles={small ? 1400 : 2600} />
                </Station>
                <Station sections={['ceremony', 'afterparty']} inEnding>
                    <Seal />
                </Station>
                <CameraRig />
            </Canvas>
        </div>
    );
}
