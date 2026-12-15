import { m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { Kitty } from '../../../ui/Kitty';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Little glyphs floating around the opening screen: [left %, top %, size rem, delay s, glyph]. */
const FLOATERS: [number, number, number, number, string][] = [
    [8, 18, 1.1, 0, '✦'],
    [22, 8, 0.8, 1.2, '♡'],
    [46, 14, 1.4, 0.6, '✧'],
    [64, 6, 0.9, 2, '✦'],
    [80, 22, 1.2, 0.3, '♡'],
    [92, 12, 0.8, 1.6, '✧'],
    [12, 46, 0.7, 2.4, '✧'],
    [55, 40, 0.9, 1, '♡'],
    [88, 52, 1, 0.8, '✦'],
    [4, 70, 1.2, 1.8, '♡'],
    [36, 62, 0.8, 2.8, '✦'],
    [72, 74, 1.1, 0.4, '✧'],
];

/**
 * The opening screen. Her name arrives letter by letter with a soft shimmer, a
 * little friend peeks in, sparkles drift about, and a band of words slides by
 * underneath. Scrolling the first bit gathers the dust in the 3D world into a
 * glowing orb wrapped in a ring of light, which then flows on into each section.
 */
export function Arrival() {
    const { arrival, meta } = useContent();
    const [before = '', after = ''] = arrival.title.split('{name}');
    const words = arrival.marquee;

    return (
        <section
            id="arrival"
            aria-labelledby="arrival-title"
            className="relative min-h-[135svh] overflow-x-clip"
        >
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-svh">
                {FLOATERS.map(([left, top, size, delay, glyph], i) => (
                    <m.span
                        key={i}
                        className="absolute text-marigold/70"
                        style={{ left: `${left}%`, top: `${top}%`, fontSize: `${size}rem` }}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.8 + delay * 0.3, type: 'spring', stiffness: 200 }}
                    >
                        <span
                            className="block motion-safe:animate-[drift_7s_ease-in-out_infinite]"
                            style={{ animationDelay: `${delay}s` }}
                        >
                            {glyph}
                        </span>
                    </m.span>
                ))}
            </div>

            <div className="relative flex min-h-svh flex-col justify-end px-6 pt-24 pb-[clamp(5rem,14svh,9rem)] sm:px-10">
                <div className="mx-auto w-full max-w-7xl">
                    <m.p
                        className="eyebrow"
                        initial={{ opacity: 0, letterSpacing: '0.6em' }}
                        animate={{ opacity: 1, letterSpacing: '0.28em' }}
                        transition={{ duration: 1.2, delay: 0.2, ease: EASE }}
                    >
                        {arrival.kicker}
                    </m.p>
                    <h1 id="arrival-title" className="relative mt-5 w-fit text-hero">
                        <span className="sr-only">{before + meta.recipientName + after}</span>
                        <span aria-hidden>
                            <Letters text={before} start={0.3} />
                            {/* <Letters
                                text={meta.recipientName}
                                start={0.3 + before.length * 0.06}
                                className="bg-[linear-gradient(110deg,var(--color-marigold),var(--color-rose),var(--color-ember),var(--color-marigold))] bg-[length:200%_auto] bg-clip-text text-transparent motion-safe:animate-[shimmer_6s_linear_infinite]"
                            /> */}
                            <Letters
                                text={after}
                                start={0.3 + (before.length + meta.recipientName.length) * 0.06}
                            />
                        </span>
                        <m.span
                            aria-hidden
                            className="absolute -top-[0.55em] -right-[0.9em] block w-[0.95em] sm:-right-[1.1em]"
                            initial={{ opacity: 0, y: 30, rotate: -20 }}
                            animate={{ opacity: 1, y: 0, rotate: 10 }}
                            transition={{ delay: 1.6, type: 'spring', stiffness: 220, damping: 12 }}
                        >
                            <span className="block motion-safe:animate-[float_4s_ease-in-out_infinite]">
                                <Kitty spot="arrival" mood="wave" className="w-full" />
                            </span>
                        </m.span>
                    </h1>
                    <div className="mt-6 grid gap-1 font-serif text-[clamp(1.15rem,0.9rem+1vw,1.6rem)] text-mist italic">
                        {arrival.lines.map((line, i) => (
                            <m.p
                                key={line}
                                initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                transition={{ duration: 1, delay: 1.2 + i * 0.45, ease: EASE }}
                            >
                                {line}
                            </m.p>
                        ))}
                    </div>
                    <m.p
                        className="mt-[clamp(1.5rem,5svh,3rem)] flex items-center gap-4 text-sm font-semibold text-cream"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1, delay: 2.2 }}
                    >
                        <span
                            aria-hidden
                            className="relative flex h-10 w-6 justify-center rounded-full border-2 border-cream/40"
                        >
                            <span className="mt-1.5 block size-1.5 animate-[scroll-dot_1.8s_ease-in-out_infinite] rounded-full bg-marigold" />
                        </span>
                        {arrival.scrollHint}
                    </m.p>
                </div>
            </div>

            {/* A band of words sliding past, like a ticker. Decorative. */}
            <m.div
                aria-hidden
                className="absolute inset-x-0 top-[calc(100svh-3.25rem)] -rotate-1 overflow-hidden border-y border-cream/10 bg-dusk/60 py-2.5 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.6, duration: 1 }}
            >
                <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-8 font-display text-sm font-semibold tracking-[0.2em] whitespace-nowrap text-mist uppercase">
                    {[0, 1].map((copy) => (
                        <span key={copy} className="flex gap-8">
                            {words.map((word, i) => (
                                <span key={i} className="flex items-center gap-8">
                                    {word}
                                    <span className="text-marigold">✦</span>
                                </span>
                            ))}
                        </span>
                    ))}
                </div>
            </m.div>
        </section>
    );
}

/**
 * Letters that spring up one after another, starting at `start` seconds.
 * `className` goes on every letter: a gradient clipped to the text has to sit
 * on the letter itself, because each one is its own moving box.
 */
function Letters({ text, start, className }: { text: string; start: number; className?: string }) {
    return [...text].map((char, i) => (
        <m.span
            key={i}
            className={cx('inline-block whitespace-pre', className)}
            initial={{ opacity: 0, y: '0.6em', rotate: 12, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, rotate: 0, filter: 'blur(0px)' }}
            transition={{ delay: start + i * 0.06, type: 'spring', stiffness: 170, damping: 15 }}
        >
            {char}
        </m.span>
    ));
}
