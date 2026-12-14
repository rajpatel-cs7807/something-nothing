import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { flush, formatSpan, track, visitLength } from '../lib/activity';

/** How often a visible page says "still here", so the owner sees how long she stays. */
const PING_MS = 2 * 60 * 1000;
/** Shorter trips to another app or tab aren't worth a line in the log. */
const AWAY_MIN_MS = 15 * 1000;

const PAGES: Record<string, string> = {
    '/welcome': 'the welcome screens',
    '/journey': 'the journey',
};

/**
 * Logs the visit's shape for the owner's activity log (see lib/activity): which
 * page she is on, a reload, time spent in another app, a quiet "still here" while
 * the page is open, and when she leaves. Renders nothing.
 */
export function VisitTracker() {
    const { pathname } = useLocation();

    useEffect(() => {
        track('page', PAGES[pathname] ?? pathname);
    }, [pathname]);

    useEffect(() => {
        const navigation = performance.getEntriesByType?.('navigation')[0] as
            PerformanceNavigationTiming | undefined;
        if (navigation?.type === 'reload') track('reload');

        let hiddenAt = 0;
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') {
                hiddenAt = Date.now();
                flush();
            } else if (hiddenAt > 0) {
                const away = Date.now() - hiddenAt;
                hiddenAt = 0;
                if (away >= AWAY_MIN_MS) track('away', formatSpan(away));
            }
        };
        const onLeave = () => {
            track('leave', `after ${formatSpan(visitLength())}`);
            flush();
        };
        const ping = window.setInterval(() => {
            if (document.visibilityState === 'visible') track('ping');
        }, PING_MS);

        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', onLeave);
        return () => {
            window.clearInterval(ping);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', onLeave);
        };
    }, []);

    return null;
}
