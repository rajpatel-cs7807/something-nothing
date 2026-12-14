import { m } from 'motion/react';
import type { ReactNode } from 'react';

import type { SectionId } from '../../../content/ids';
import { cx } from '../../../lib/cx';

/**
 * One stop on the journey.
 *
 * - `stage` sections leave the right side (or, on phones, the top) to the 3D
 *   object; on wide screens the text stays pinned while the camera arrives.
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
                className={cx('relative py-[20svh]', className)}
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
                'relative flex min-h-[150svh] items-end lg:block lg:min-h-[170svh]',
                className,
            )}
        >
            <div className="w-full pb-[10svh] lg:sticky lg:top-0 lg:flex lg:min-h-svh lg:items-center lg:pb-0">
                <div className="mx-auto w-full max-w-7xl px-6 sm:px-10">
                    {/* On phones the text sits on a dark band so the scene behind can't hurt legibility. */}
                    <div className="max-w-xl max-lg:-mx-6 max-lg:bg-night/80 max-lg:px-6 max-lg:py-8 lg:max-w-[min(36rem,44vw)]">
                        {children}
                    </div>
                </div>
            </div>
        </section>
    );
}

/** Section label, e.g. "02 · Taareef ka dabba". */
export function Eyebrow({ children }: { children: ReactNode }) {
    return <p className="eyebrow">{children}</p>;
}

/** A section title whose words rise into place one after another. */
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
        <h2
            id={id}
            className={cx(
                'mt-5',
                size === 'hero' && 'text-hero',
                size === 'display' && 'text-display',
                size === 'title' && 'text-title',
            )}
        >
            <span className="sr-only">{children}</span>
            <span aria-hidden>
                {words.map((word, i) => (
                    <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                        <m.span
                            className="inline-block"
                            initial={{ y: '105%' }}
                            whileInView={{ y: 0 }}
                            viewport={{ once: true, margin: '0px 0px -12% 0px' }}
                            transition={{
                                duration: 0.8,
                                delay: i * 0.06,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                        >
                            {word}
                            {i < words.length - 1 && ' '}
                        </m.span>
                    </span>
                ))}
            </span>
        </h2>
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
            viewport={{ once: true, margin: '0px 0px -8% 0px' }}
            transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
        >
            {children}
        </m.div>
    );
}
