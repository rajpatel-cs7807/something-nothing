import { Line, useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { AdditiveBlending, type Group } from 'three';

import { useJourney } from '../JourneyProvider';
import type { Star } from '../journeyState';
import { withStar } from '../sky';
import { meantForPage } from './interaction';
import { SKY_SIZE, STATIONS } from './layout';
import { COLORS } from './palette';

const { width: W, height: H } = SKY_SIZE;

/** Unit-square star (y down, like the wallpaper) to a point on the board. */
const toBoard = (star: Star): [number, number, number] => [
    (star.x - 0.5) * W,
    (0.5 - star.y) * H,
    0,
];

/**
 * A patch of sky she can draw on: each tap places a star, and the stars join
 * up in the order she placed them. It stays up there for the rest of the
 * journey, so the ending shot shows the constellation she made.
 */
export function SkyBoard() {
    const { state, update } = useJourney();
    const stars = useMemo(() => state.sky?.stars ?? [], [state.sky]);
    const [hovered, setHovered] = useState(false);
    useCursor(hovered, 'crosshair');

    const points = useMemo(() => stars.map(toBoard), [stars]);

    const place = (event: ThreeEvent<MouseEvent>) => {
        if (!event.uv || meantForPage(event)) return;
        event.stopPropagation();
        const { x, y } = event.uv;
        update((s) => withStar(s, { x, y: 1 - y }));
    };

    return (
        <group position={STATIONS.sky}>
            {/* The board itself: invisible, but it catches taps. */}
            <mesh
                onClick={place}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <planeGeometry args={[W, H]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <ChartCorners />
            {points.length > 1 && (
                <Line
                    points={points}
                    color={COLORS.marigold}
                    lineWidth={1.6}
                    transparent
                    opacity={0.75}
                />
            )}
            {points.map((point, i) => (
                <PlacedStar key={`${i}-${point.join()}`} position={point} index={i} />
            ))}
        </group>
    );
}

/** Thin corner marks, like the frame of an old star chart. */
function ChartCorners() {
    const corners = useMemo(() => {
        const arm = 0.9;
        const x = W / 2;
        const y = H / 2;
        return [
            [
                [-x, y - arm, 0],
                [-x, y, 0],
                [-x + arm, y, 0],
            ],
            [
                [x - arm, y, 0],
                [x, y, 0],
                [x, y - arm, 0],
            ],
            [
                [x, -y + arm, 0],
                [x, -y, 0],
                [x - arm, -y, 0],
            ],
            [
                [-x + arm, -y, 0],
                [-x, -y, 0],
                [-x, -y + arm, 0],
            ],
        ] as [number, number, number][][];
    }, []);

    return corners.map((points, i) => (
        <Line
            key={i}
            points={points}
            color={COLORS.cream}
            lineWidth={1}
            transparent
            opacity={0.35}
        />
    ));
}

/** A star that pops in with a short flare, then twinkles. */
function PlacedStar({ position, index }: { position: [number, number, number]; index: number }) {
    const group = useRef<Group>(null);
    const born = useRef(-1);

    useFrame((state) => {
        const now = state.clock.elapsedTime;
        if (born.current < 0) born.current = now;
        const age = now - born.current;
        const pop = age < 0.5 ? 1 + Math.sin((age / 0.5) * Math.PI) * 1.4 : 1;
        const twinkle = 1 + Math.sin(now * 2.2 + index * 1.7) * 0.12;
        group.current?.scale.setScalar(pop * twinkle);
    });

    return (
        <group ref={group} position={position}>
            <mesh>
                <sphereGeometry args={[0.11, 16, 16]} />
                <meshBasicMaterial color={COLORS.cream} toneMapped={false} />
            </mesh>
            <mesh>
                <sphereGeometry args={[0.3, 16, 16]} />
                <meshBasicMaterial
                    color={COLORS.marigold}
                    transparent
                    opacity={0.35}
                    blending={AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}
