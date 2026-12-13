import { LazyMotion, MotionConfig } from 'motion/react';
import { Outlet, ScrollRestoration } from 'react-router';

import { publicCopy } from '../content/public';

const loadMotionFeatures = () => import('./motionFeatures').then((module) => module.default);

/**
 * Wraps every route: skip link, global motion settings and scroll restoration.
 * Each page renders its own `<main id="main">`.
 *
 * Motion setup: `LazyMotion` + `m.*` components keep Motion's footprint small,
 * and the animation features stream in after first paint. `strict` makes any
 * accidental use of the heavier `motion.*` components throw in development.
 */
export function RootLayout() {
    return (
        // "user" = follow the OS reduced-motion setting: transforms are skipped,
        // opacity fades are kept so things still appear gracefully.
        <MotionConfig reducedMotion="user">
            <LazyMotion features={loadMotionFeatures} strict>
                <a
                    href="#main"
                    className="fixed top-3 left-3 z-50 -translate-y-20 rounded-full bg-berry px-4 py-2 text-sm text-ivory transition-transform focus:translate-y-0"
                >
                    {publicCopy.skipToContent}
                </a>
                <Outlet />
                <ScrollRestoration />
            </LazyMotion>
        </MotionConfig>
    );
}
