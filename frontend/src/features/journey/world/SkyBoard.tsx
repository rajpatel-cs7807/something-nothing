import { Line, useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import {
    AdditiveBlending,
    NormalBlending,
    type Group,
    type Mesh,
    type MeshBasicMaterial,
} from 'three';

import { useContent } from '../../../content/ContentProvider';
import { catchComet, cometAt, isCaught, skyClock } from '../comets';
import { useJourney } from '../JourneyProvider';
import { MAX_STARS, type Star } from '../journeyState';
import { traitAt, withStar } from '../sky';
import { useStage } from '../stage';
import { useWorldPalette } from '../useTheme';
import { meantForPage } from './interaction';
import { SKY_SIZE, STATIONS } from './layout';
import { StarHeart } from './StarHeart';
import { TextSprite } from './TextSprite';

const { width: W, height: H } = SKY_SIZE;
const WISH_SECONDS = 2.6;

/** Unit-square star (y down, like the saved image) to a point on the board. */
const toBoard = (star: Star): [number, number, number] => [
    (star.x - 0.5) * W,
    (0.5 - star.y) * H,
    0,
];

/**
 * A patch of sky with shooting stars passing through. Tapping one catches it: it
 * stays as a star (with a ripple, and a word about her beside it), and the stars
 * join up in the order she caught them. Making a wish sends a big shooting star
 * across and lights the constellation up, star by star. It stays up there for the
 * rest of the journey, so the ending shows it too.
 */
export function SkyBoard() {
    const { state, update } = useJourney();
    const { wishes, missStar, reveals } = useStage();
    const { sky: copy } = useContent();
    const palette = useWorldPalette();
    const stars = useMemo(() => state.sky?.stars ?? [], [state.sky]);
    const [hovered, setHovered] = useState(false);
    useCursor(hovered, 'crosshair');

    const points = useMemo(() => stars.map(toBoard), [stars]);
    const wish = useRef({ count: wishes, startedAt: -10 });
    const shooting = useRef<Group>(null);
    const comet = useRef<Group>(null);

    useFrame((frameState) => {
        // The passing shooting star, unless it was caught or the sky is full.
        const passing = cometAt(skyClock());
        if (comet.current) {
            const show = passing !== null && !isCaught(passing.id) && stars.length < MAX_STARS;
            comet.current.visible = show;
            if (show && passing) {
                const [x, y] = toBoard(passing);
                comet.current.position.set(x, y, 0.3);
                comet.current.rotation.z = Math.atan2(-passing.dy * H, passing.dx * W);
                const fade = Math.min(1, passing.progress * 6, (1 - passing.progress) * 5);
                comet.current.scale.setScalar(0.4 + fade * 0.8);
            }
        }

        const now = frameState.clock.elapsedTime;
        if (wishes !== wish.current.count) wish.current = { count: wishes, startedAt: now };
        const t = (now - wish.current.startedAt) / WISH_SECONDS;

        if (shooting.current) {
            const run = Math.min(1, t / 0.45);
            shooting.current.visible = t >= 0 && t < 0.45;
            shooting.current.position.set(-W * 0.75 + run * W * 1.5, H * 0.65 - run * H * 0.9, 0.4);
        }
    });

    const tap = (event: ThreeEvent<MouseEvent>) => {
        if (!event.uv || meantForPage(event)) return;
        event.stopPropagation();
        const caught = catchComet(skyClock(), { x: event.uv.x, y: 1 - event.uv.y });
        if (caught) update((s) => withStar(s, caught));
        else missStar();
    };

    return (
        <group position={STATIONS.sky}>
            {/* The board itself: invisible, but it catches taps. */}
            <mesh
                onClick={tap}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <planeGeometry args={[W, H]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <ChartCorners color={palette.dark ? '#f6efe4' : palette.accent} />
            {points.length > 1 && (
                <Line
                    points={points}
                    color={palette.dark ? palette.accent : palette.star}
                    lineWidth={1.8}
                    transparent
                    opacity={0.8}
                />
            )}
            {points.map((point, i) => (
                <TextSprite
                    key={`label-${i}`}
                    text={traitAt(copy.traits, i)}
                    color={palette.dark ? '#fff1dc' : palette.star}
                    position={[point[0] + (point[0] < W * 0.25 ? 1.1 : -1.1), point[1] + 0.42, 0.2]}
                />
            ))}
            {points.map((point, i) => (
                <PlacedStar
                    key={`${i}-${point.join()}`}
                    position={point}
                    index={i}
                    color={palette.star}
                    halo={palette.accent}
                    additive={palette.dark}
                    wish={wish}
                />
            ))}
            <StarHeart
                sources={points}
                reveals={reveals}
                color={palette.dark ? '#ffffff' : palette.star}
                glow={palette.accent}
                additive={palette.dark}
            />
            {/* The shooting star passing right now: a bright head with a long tail behind it. */}
            <group ref={comet} visible={false}>
                <mesh>
                    <sphereGeometry args={[0.13, 16, 16]} />
                    <meshBasicMaterial
                        color={palette.dark ? '#ffffff' : palette.star}
                        toneMapped={false}
                    />
                </mesh>
                <mesh>
                    <sphereGeometry args={[0.32, 16, 16]} />
                    <meshBasicMaterial
                        color={palette.accent}
                        transparent
                        opacity={0.35}
                        blending={palette.dark ? AdditiveBlending : NormalBlending}
                        depthWrite={false}
                    />
                </mesh>
                <mesh position={[-1.2, 0, 0]}>
                    <planeGeometry args={[2.4, 0.09]} />
                    <meshBasicMaterial
                        color={palette.accent}
                        transparent
                        opacity={0.6}
                        blending={palette.dark ? AdditiveBlending : NormalBlending}
                        depthWrite={false}
                    />
                </mesh>
            </group>
            <group ref={shooting} visible={false}>
                <mesh>
                    <sphereGeometry args={[0.09, 12, 12]} />
                    <meshBasicMaterial
                        color={palette.dark ? '#ffffff' : palette.star}
                        toneMapped={false}
                    />
                </mesh>
                {/* The tail: a long, thin streak pointing back along the path. */}
                <mesh position={[-0.9, 0.55, 0]} rotation-z={-0.55}>
                    <planeGeometry args={[2, 0.05]} />
                    <meshBasicMaterial
                        color={palette.accent}
                        transparent
                        opacity={0.7}
                        blending={palette.dark ? AdditiveBlending : NormalBlending}
                        depthWrite={false}
                    />
                </mesh>
            </group>
        </group>
    );
}

/** Thin corner marks, like the frame of an old star chart. */
function ChartCorners({ color }: { color: string }) {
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
        <Line key={i} points={points} color={color} lineWidth={1} transparent opacity={0.4} />
    ));
}

/**
 * A star that pops in with a ripple, then twinkles. During a wish it flares
 * in turn, so the light runs along the constellation.
 */
function PlacedStar({
    position,
    index,
    color,
    halo,
    additive,
    wish,
}: {
    position: [number, number, number];
    index: number;
    color: string;
    halo: string;
    additive: boolean;
    wish: { current: { startedAt: number } };
}) {
    const group = useRef<Group>(null);
    const ripple = useRef<Mesh>(null);
    const born = useRef(-1);

    useFrame((state) => {
        const now = state.clock.elapsedTime;
        if (born.current < 0) born.current = now;
        const age = now - born.current;
        const pop = age < 0.5 ? 1 + Math.sin((age / 0.5) * Math.PI) * 1.4 : 1;
        const twinkle = 1 + Math.sin(now * 2.2 + index * 1.7) * 0.12;
        const sinceWish = now - wish.current.startedAt - 0.5 - index * 0.14;
        const flare =
            sinceWish > 0 && sinceWish < 0.6 ? Math.sin((sinceWish / 0.6) * Math.PI) * 1.2 : 0;
        group.current?.scale.setScalar(pop * twinkle + flare);

        if (ripple.current) {
            const r = Math.min(1, age / 0.9);
            ripple.current.visible = r < 1;
            ripple.current.scale.setScalar(0.4 + r * 3.2);
            (ripple.current.material as MeshBasicMaterial).opacity = (1 - r) * 0.6;
        }
    });

    const blending = additive ? AdditiveBlending : NormalBlending;
    return (
        <group position={position}>
            <group ref={group}>
                <mesh>
                    <sphereGeometry args={[0.11, 16, 16]} />
                    <meshBasicMaterial color={color} toneMapped={false} />
                </mesh>
                <mesh>
                    <sphereGeometry args={[0.3, 16, 16]} />
                    <meshBasicMaterial
                        color={halo}
                        transparent
                        opacity={additive ? 0.35 : 0.25}
                        blending={blending}
                        depthWrite={false}
                        toneMapped={false}
                    />
                </mesh>
            </group>
            <mesh ref={ripple}>
                <ringGeometry args={[0.18, 0.22, 40]} />
                <meshBasicMaterial
                    color={halo}
                    transparent
                    opacity={0.6}
                    blending={blending}
                    depthWrite={false}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}
