import { m } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Fades and lifts its children in the first time they scroll into view.
 *
 * Uses an IntersectionObserver under the hood (no scroll listeners). With
 * reduced motion enabled, the global `<MotionConfig reducedMotion="user">`
 * drops the movement and keeps only the opacity change.
 */
export function Reveal({
    children,
    delay = 0,
    className,
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <m.div
            className={className}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
            transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
        >
            {children}
        </m.div>
    );
}
