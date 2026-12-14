import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from 'react';

import { seeded } from './keepsakes/canvasText';
import type { WorldMode } from './worldMode';

const World = lazy(() => import('./world/World'));

/**
 * What sits behind the page: the 3D world, or a still night sky when 3D is off
 * or fails. The still sky also shows while the 3D code downloads, so the page is
 * never blank.
 */
export function Backdrop({
    mode,
    eventSource,
    onFail,
    loadingLabel,
}: {
    mode: WorldMode;
    eventSource: HTMLElement | null;
    onFail: () => void;
    loadingLabel: string;
}) {
    const [ready, setReady] = useState(false);
    const showWorld = mode === '3d' && eventSource !== null;

    return (
        <>
            {!ready && <StillSky />}
            {showWorld && (
                <SceneBoundary onError={onFail}>
                    <Suspense fallback={null}>
                        <World eventSource={eventSource} onReady={() => setReady(true)} />
                    </Suspense>
                </SceneBoundary>
            )}
            {showWorld && !ready && (
                <p role="status" className="fixed top-6 right-20 z-30 text-xs text-mist">
                    {loadingLabel}
                </p>
            )}
        </>
    );
}

/** A quiet night sky drawn once with SVG: the flat stand-in for the 3D world. */
function StillSky() {
    const stars = useMemo(() => {
        const random = seeded(42);
        return Array.from({ length: 160 }, () => ({
            x: random() * 100,
            y: random() * 100,
            r: 0.04 + random() * 0.14,
            o: 0.2 + random() * 0.6,
        }));
    }, []);

    return (
        <div aria-hidden className="pointer-events-none fixed inset-0 bg-night">
            <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="xMidYMid slice"
                className="size-full text-cream"
            >
                {stars.map((s, i) => (
                    <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="currentColor" opacity={s.o} />
                ))}
            </svg>
            <div className="absolute top-1/3 left-1/2 size-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-marigold/10 blur-3xl" />
        </div>
    );
}

/** If the 3D scene throws (a lost GPU context, a driver bug), fall back to the still sky. */
class SceneBoundary extends Component<
    { onError: () => void; children: ReactNode },
    { failed: boolean }
> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        console.error('3D scene failed; showing the flat version', error);
        this.props.onError();
    }

    render() {
        return this.state.failed ? null : this.props.children;
    }
}
