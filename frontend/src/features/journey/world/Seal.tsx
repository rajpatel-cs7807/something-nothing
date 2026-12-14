import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
    CanvasTexture,
    MathUtils,
    SRGBColorSpace,
    type Group,
    type MeshStandardMaterial,
} from 'three';

import { useContent } from '../../../content/ContentProvider';
import { useJourney } from '../JourneyProvider';
import { useStage } from '../stage';
import { useWorldPalette } from '../useTheme';
import { STATIONS } from './layout';

/**
 * The ceremony: a blob of wax and a brass stamp. While she holds the button,
 * the stamp comes down and the wax spreads; at the end the emblem is pressed in
 * and the seal starts to glow. The press itself is read from `sealPress` every
 * frame, so holding the button costs no re-renders.
 */
export function Seal() {
    const { sealPress } = useStage();
    const { sealed } = useJourney().state;
    const rim = useContent().certificate.seal;
    const palette = useWorldPalette();

    const stamp = useRef<Group>(null);
    const wax = useRef<Group>(null);
    const face = useRef<MeshStandardMaterial>(null);
    const shown = useRef({ press: sealed ? 1 : 0, lift: sealed ? 1 : 0 });
    const emblem = useMemo(() => emblemTexture(rim), [rim]);
    useEffect(() => () => emblem.dispose(), [emblem]);

    useFrame((state, delta) => {
        const s = shown.current;
        const ease = 1 - Math.exp(-10 * delta);
        s.press = MathUtils.lerp(s.press, sealed ? 1 : sealPress.current, ease);
        s.lift = MathUtils.lerp(s.lift, sealed ? 1 : 0, 1 - Math.exp(-2 * delta));

        if (stamp.current) {
            // Down while pressing; once sealed, it lifts away and leans aside.
            stamp.current.position.y = MathUtils.lerp(2.4, 0.42, s.press) + s.lift * 2.2;
            stamp.current.position.x = s.lift * 1.8;
            stamp.current.rotation.z = -s.lift * 0.5;
        }
        if (wax.current) {
            const spread = MathUtils.lerp(0.62, 1, s.press);
            wax.current.scale.set(spread, MathUtils.lerp(1.6, 1, s.press), spread);
        }
        if (face.current) {
            face.current.opacity = MathUtils.smoothstep(s.press, 0.85, 1);
            face.current.emissiveIntensity =
                s.lift * (0.5 + 0.25 * Math.sin(state.clock.elapsedTime * 2));
        }
    });

    return (
        <group position={STATIONS.seal}>
            <group ref={wax}>
                <mesh position-y={0.09}>
                    <cylinderGeometry args={[1.15, 1.22, 0.18, 64]} />
                    <meshStandardMaterial color={palette.wax} roughness={0.32} metalness={0.05} />
                </mesh>
                <mesh position-y={0.185} rotation-x={-Math.PI / 2}>
                    <circleGeometry args={[1.08, 64]} />
                    <meshStandardMaterial
                        ref={face}
                        map={emblem}
                        bumpMap={emblem}
                        bumpScale={2}
                        color="#ffd9d0"
                        emissive={palette.accent}
                        emissiveMap={emblem}
                        transparent
                        opacity={0}
                        roughness={0.4}
                    />
                </mesh>
            </group>
            <group ref={stamp} position-y={2.4}>
                <mesh position-y={0.1}>
                    <cylinderGeometry args={[0.95, 0.95, 0.2, 48]} />
                    <meshStandardMaterial color="#c9a25a" roughness={0.25} metalness={0.9} />
                </mesh>
                <mesh position-y={0.75}>
                    <cylinderGeometry args={[0.22, 0.32, 1.1, 32]} />
                    <meshStandardMaterial color="#3b2618" roughness={0.7} />
                </mesh>
                <mesh position-y={1.45}>
                    <sphereGeometry args={[0.36, 32, 32]} />
                    <meshStandardMaterial color="#3b2618" roughness={0.6} />
                </mesh>
            </group>
            <spotLight
                position={[2.5, 6, 3]}
                angle={0.5}
                penumbra={0.8}
                intensity={70}
                distance={14}
                color="#fff6ea"
            />
        </group>
    );
}

/** The emblem pressed into the wax: "SN" in the middle and words around the rim. */
function emblemTexture(rimText: string) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d')!;
    const centre = size / 2;

    context.fillStyle = '#7a1424';
    context.fillRect(0, 0, size, size);
    context.strokeStyle = '#ffffff';
    context.fillStyle = '#ffffff';
    context.lineWidth = 6;
    context.beginPath();
    context.arc(centre, centre, 236, 0, Math.PI * 2);
    context.stroke();
    context.lineWidth = 3;
    context.beginPath();
    context.arc(centre, centre, 168, 0, Math.PI * 2);
    context.stroke();

    context.font = '800 150px "Bricolage Grotesque Variable", "Arial Black", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('SN', centre, centre + 8);

    context.font = '700 30px "Manrope Variable", sans-serif';
    const letters = [...rimText];
    letters.forEach((letter, i) => {
        const angle = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
        context.save();
        context.translate(centre + Math.cos(angle) * 202, centre + Math.sin(angle) * 202);
        context.rotate(angle + Math.PI / 2);
        context.fillText(letter, 0, 0);
        context.restore();
    });

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}
