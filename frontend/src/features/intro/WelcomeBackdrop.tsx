import { Component, lazy, Suspense, useState, type ReactNode } from 'react';

import { canRender3D } from '../../lib/device';

const PaperScene = lazy(() => import('./PaperScene'));

/**
 * Decorative background for the welcome screen.
 *
 * The flat SVG layer always renders first (instant, tiny). On capable devices
 * the 3D ribbons load lazily and fade in over it; if WebGL fails for any
 * reason, the error boundary quietly leaves the flat version in place.
 */
export function WelcomeBackdrop() {
    // Decided once per visit; no need to react to changes mid-animation.
    const [use3D] = useState(canRender3D);

    return (
        <div
            aria-hidden
            data-backdrop={use3D ? '3d' : '2d'}
            className="pointer-events-none absolute inset-0 overflow-hidden"
        >
            <FlatBackdrop />
            {use3D && (
                <SceneBoundary>
                    <Suspense fallback={null}>
                        <div className="absolute inset-0 animate-[fade-in_1.2s_ease-out_both]">
                            <PaperScene />
                        </div>
                    </Suspense>
                </SceneBoundary>
            )}
        </div>
    );
}

/** Soft, slowly drifting shapes. Also the reduced-motion / no-WebGL version. */
function FlatBackdrop() {
    return (
        <svg
            className="absolute inset-0 size-full"
            viewBox="0 0 1200 800"
            preserveAspectRatio="xMidYMid slice"
        >
            <defs>
                <filter id="soften" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="40" />
                </filter>
            </defs>
            <g filter="url(#soften)" opacity="0.75">
                <ellipse
                    className="animate-drift"
                    cx="230"
                    cy="180"
                    rx="260"
                    ry="150"
                    fill="#EFD3CB"
                />
                <ellipse
                    className="animate-drift [animation-delay:-6s]"
                    cx="1010"
                    cy="200"
                    rx="230"
                    ry="140"
                    fill="#B9AAD4"
                    opacity="0.7"
                />
                <ellipse
                    className="animate-drift [animation-delay:-11s]"
                    cx="980"
                    cy="660"
                    rx="280"
                    ry="150"
                    fill="#F2E8D9"
                />
                <ellipse
                    className="animate-drift [animation-delay:-3s]"
                    cx="200"
                    cy="640"
                    rx="220"
                    ry="130"
                    fill="#C48A8A"
                    opacity="0.45"
                />
            </g>
            {/* Two thin paper-edge curves for a bit of line work. */}
            <g fill="none" stroke="#7A2E45" strokeOpacity="0.18" strokeWidth="1.5">
                <path d="M-40 520 C 220 420, 420 640, 700 540 S 1100 430, 1260 520" />
                <path
                    d="M-40 300 C 260 220, 520 360, 760 280 S 1080 180, 1260 250"
                    strokeOpacity="0.1"
                />
            </g>
        </svg>
    );
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        console.warn('3D backdrop unavailable, using the flat version.', error);
    }

    render() {
        return this.state.failed ? null : this.props.children;
    }
}
