import { AnimatePresence, m, useIsPresent } from 'motion/react';
import { useRef } from 'react';
import { useOutlet } from 'react-router';

/**
 * Cross-fades between child routes.
 *
 * AnimatePresence keeps the *old* page on screen while it fades out, but
 * `useOutlet()` always returns the *current* route. So `PresenceOutlet` renders
 * the live outlet while it is present, and only freezes the last one once it
 * starts exiting. (Freezing earlier would also freeze nested routes.)
 */
export function RouteTransition({ transitionKey }: { transitionKey: string }) {
    return (
        <AnimatePresence mode="wait" initial={false}>
            <m.div
                key={transitionKey}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
                <PresenceOutlet />
            </m.div>
        </AnimatePresence>
    );
}

function PresenceOutlet() {
    const outlet = useOutlet();
    const isPresent = useIsPresent();
    const lastOutlet = useRef(outlet);

    // Intentional render-time ref write: we need the outlet from the last render
    // in which this page was still present, with no extra render pass.
    // eslint-disable-next-line react-hooks/refs
    if (isPresent) lastOutlet.current = outlet;

    // eslint-disable-next-line react-hooks/refs
    return lastOutlet.current;
}
