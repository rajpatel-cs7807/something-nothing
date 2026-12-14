import { LazyMotion, MotionConfig } from 'motion/react';
import { ScrollRestoration, useMatches } from 'react-router';

import { publicCopy } from '../content/public';
import { SparkleTrail } from '../ui/SparkleTrail';
import { RouteTransition } from './RouteTransition';

const loadMotionFeatures = () => import('./motionFeatures').then((module) => module.default);

/**
 * Wraps every route: skip link, global motion settings, scroll restoration and
 * the fade between top-level areas (checkpoint ↔ private area ↔ 404). Pages inside
 * the private area cross-fade in ProtectedLayout, which stays mounted throughout.
 * Each page renders its own `<main id="main">`.
 *
 * Motion setup: `LazyMotion` + `m.*` components keep Motion's footprint small,
 * and the animation features stream in after first paint. `strict` makes any
 * accidental use of the heavier `motion.*` components throw in development.
 */
export function RootLayout() {
    // matches[0] is this layout; matches[1] is the top-level area being shown.
    const area = useMatches()[1]?.id ?? 'root';

    return (
        // "user" = follow the OS reduced-motion setting: transforms are skipped,
        // opacity fades are kept so things still appear gracefully.
        <MotionConfig reducedMotion="user">
            <LazyMotion features={loadMotionFeatures} strict>
                <a
                    href="#main"
                    className="fixed top-3 left-3 z-50 -translate-y-20 rounded-full bg-marigold px-4 py-2 text-sm font-semibold text-night transition-transform focus:translate-y-0"
                >
                    {publicCopy.skipToContent}
                </a>
                <RouteTransition transitionKey={area} />
                <ScrollRestoration />
                <SparkleTrail />
            </LazyMotion>
        </MotionConfig>
    );
}
