import { Environment, Lightformer, PerformanceMonitor, Sparkles, Stars } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useState } from 'react';

import { useThemeId, useWorldPalette } from '../useTheme';
import { CameraRig } from './CameraRig';
import { Gift } from './Gift';
import { Jar } from './Jar';
import { STATIONS } from './layout';
import { Charms } from './Charms';
import { Microphone } from './Microphone';
import { Orb } from './Orb';
import { Seal } from './Seal';
import { SkyBoard } from './SkyBoard';
import { Station } from './Station';
import { Thread } from './Thread';

/** Smaller screens get fewer particles and a lower pixel ratio, to stay smooth and cool. */
const compact = () => window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;

/**
 * The 3D world behind the page: one fixed, full-screen canvas. The page's own
 * scrolling drives the camera (see `CameraRig`), and clicks anywhere on the page
 * reach the objects, which is why the canvas listens on `eventSource`. Its sky,
 * light and colours follow her theme.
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
    const themeId = useThemeId();
    const palette = useWorldPalette();

    return (
        <div aria-hidden className="pointer-events-none fixed inset-0">
            <Canvas
                eventSource={eventSource}
                eventPrefix="client"
                dpr={[1, dpr]}
                gl={{ antialias: !small, powerPreference: 'high-performance' }}
                camera={{ fov: small ? 52 : 42, near: 0.1, far: 140, position: [0, 0.3, 7.5] }}
                onCreated={onReady}
            >
                <PerformanceMonitor onDecline={() => setDpr(1)} />
                <color attach="background" args={[palette.background]} />
                <fog attach="fog" args={[palette.background, 16, 64]} />

                <ambientLight intensity={palette.dark ? 0.25 : 0.85} />
                <hemisphereLight args={[palette.sky, palette.ground, palette.dark ? 0.35 : 0.9]} />
                <directionalLight position={[6, 10, 8]} intensity={palette.dark ? 0.6 : 1.2} />

                {/* Soft studio light baked into reflections (no image downloads); rebuilt per theme. */}
                <Environment key={themeId} resolution={128} frames={1}>
                    <Lightformer
                        form="rect"
                        intensity={2}
                        position={[0, 5, -6]}
                        scale={[12, 2, 1]}
                        color="#ffffff"
                    />
                    <Lightformer
                        form="ring"
                        intensity={3}
                        position={[-6, 2, 4]}
                        scale={3}
                        color={palette.accent}
                    />
                    <Lightformer
                        form="rect"
                        intensity={1.5}
                        position={[6, -1, 3]}
                        scale={[4, 6, 1]}
                        color={palette.accent3}
                    />
                </Environment>

                {palette.dark && (
                    <Stars
                        radius={90}
                        depth={50}
                        count={small ? 1600 : 3500}
                        factor={3.2}
                        fade
                        speed={0.5}
                    />
                )}
                <Sparkles
                    count={small ? 70 : 160}
                    scale={[46, 14, 70]}
                    position={[0, 2, -16]}
                    size={palette.dark ? 2.2 : 3.2}
                    speed={0.25}
                    opacity={palette.dark ? 0.5 : 0.8}
                    color={palette.accent}
                />
                {!palette.dark && (
                    <Sparkles
                        count={small ? 40 : 90}
                        scale={[46, 14, 70]}
                        position={[0, 2, -16]}
                        size={4}
                        speed={0.18}
                        opacity={0.7}
                        color={palette.accent2}
                    />
                )}

                <Thread count={small ? 1100 : 2400} />
                <Station sections={['arrival']} anchor={STATIONS.orb} inEnding>
                    <Orb count={small ? 1200 : 2600} />
                </Station>
                <Station sections={['arrival']} anchor={STATIONS.orb}>
                    <Charms />
                </Station>
                <Station sections={['jar']} anchor={STATIONS.jar}>
                    <Jar />
                </Station>
                <Station sections={['sky']} anchor={STATIONS.sky} inEnding>
                    <SkyBoard />
                </Station>
                <Station sections={['gift']} anchor={STATIONS.gift} inEnding>
                    <Gift particles={small ? 1400 : 2600} />
                </Station>
                <Station sections={['ceremony']} anchor={STATIONS.seal} inEnding>
                    <Seal />
                </Station>
                <Station sections={['afterparty']} anchor={STATIONS.voice}>
                    <Microphone />
                </Station>
                <CameraRig />
            </Canvas>
        </div>
    );
}
