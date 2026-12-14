import { m } from 'motion/react';
import { Fragment, type ReactNode } from 'react';

import type { SectionId } from '../../../content/ids';
import { cx } from '../../../lib/cx';

/**
 * One stop on the journey.
 *
 * - `stage` sections leave the right side (or, on phones, the top) to the 3D
 *   object. They are at least one screen tall and centre their content, with
 *   spacing that shrinks on short screens so the content fits in one view.
 *   Nothing is pinned: the page always scrolls exactly as far as she scrolls.
 * - `flow` sections are for reading: they simply scroll.
 */
export function Section({
    id,
    layout = 'stage',
    className,
    children,
}: {
    id: SectionId;
    layout?: 'stage' | 'flow';
    className?: string;
    children: ReactNode;
}) {
    if (layout === 'flow') {
        return (
            <section
                id={id}
                aria-labelledby={`${id}-title`}
                className={cx('relative py-[clamp(4rem,14svh,9rem)]', className)}
            >
                <div className="mx-auto w-full max-w-7xl px-6 sm:px-10">{children}</div>
            </section>
        );
    }

    return (
        <section
            id={id}
            aria-labelledby={`${id}-title`}
            className={cx(
                'relative flex min-h-svh items-end pt-[46svh] pb-[8svh] lg:items-center lg:py-[clamp(3.5rem,10svh,7rem)]',
                className,
            )}
        >
            <div className="mx-auto w-full max-w-7xl px-6 sm:px-10">
                {/* On phones the text sits on a soft band so the scene behind can't hurt legibility. */}
                <div className="max-w-xl max-lg:-mx-6 max-lg:bg-night/80 max-lg:px-6 max-lg:py-7 max-lg:backdrop-blur-sm lg:max-w-[min(34rem,42vw)]">
                    {children}
                </div>
            </div>
        </section>
    );
}

/** Section label, e.g. "01 · The jar". */
export function Eyebrow({ children }: { children: ReactNode }) {
    return <p className="eyebrow">{children}</p>;
}

/**
 * A section title whose words rise into place one after another. The heading
 * itself is what watches the viewport: each word starts tucked below its own
 * clipped line, where the browser would never report it as visible.
 */
export function Title({
    id,
    children,
    size = 'display',
}: {
    id: string;
    children: string;
    size?: 'hero' | 'display' | 'title';
}) {
    const words = children.split(' ');
    return (
        <m.h2
            id={id}
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.2 }}
            className={cx(
                'mt-4',
                size === 'hero' && 'text-hero',
                size === 'display' && 'text-display',
                size === 'title' && 'text-title',
            )}
        >
            <span className="sr-only">{children}</span>
            <span aria-hidden>
                {words.map((word, i) => (
                    <Fragment key={i}>
                        {/* The space sits between the boxes: inside an inline-block it would collapse. */}
                        {i > 0 && ' '}
                        <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                            <m.span
                                className="inline-block"
                                variants={{ hidden: { y: '105%' }, shown: { y: 0 } }}
                                transition={{
                                    duration: 0.8,
                                    delay: i * 0.06,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                            >
                                {word}
                            </m.span>
                        </span>
                    </Fragment>
                ))}
            </span>
        </m.h2>
    );
}

/** Fades a block in as it scrolls into view. */
export function FadeIn({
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
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
        >
            {children}
        </m.div>
    );
}
