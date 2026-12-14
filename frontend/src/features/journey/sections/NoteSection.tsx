import { m, useMotionValue, useSpring } from 'motion/react';
import type { PointerEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { Kitty } from '../../../ui/Kitty';
import { Section } from './Section';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Little doodles around the letter: [side, top %, glyph, delay]. */
const DOODLES: ['left' | 'right', number, string, number][] = [
    ['left', 8, '♡', 0],
    ['right', 18, '✦', 0.8],
    ['left', 42, '✧', 1.6],
    ['right', 56, '♡', 0.4],
    ['left', 78, '✦', 1.2],
    ['right', 88, '✧', 2],
];

/**
 * A short letter on a real-looking sheet of paper. It floats up and unfolds as it
 * comes into view, a line is doodled under the greeting, and the paragraphs are
 * "written" in one after another (quickly: she shouldn't wait to read). Doodles
 * drift around it and a friend peeks over the edge. The greeting and the sign-off
 * are in handwriting; the body stays an easy read.
 */
export function NoteSection() {
    const { note, meta } = useContent();

    // The letter leans a little towards the pointer, like paper held in a hand.
    const tiltX = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 });
    const tiltY = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 });
    const lean = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'mouse') return;
        const box = event.currentTarget.getBoundingClientRect();
        tiltY.set(((event.clientX - box.left) / box.width - 0.5) * 6);
        tiltX.set(-((event.clientY - box.top) / box.height - 0.5) * 4);
    };
    const settle = () => {
        tiltX.set(0);
        tiltY.set(0);
    };

    return (
        <Section id="note" layout="flow" className="pt-[clamp(8rem,30svh,16rem)]">
            <div className="relative mx-auto max-w-2xl [perspective:1400px]">
                {DOODLES.map(([side, top, glyph, delay], i) => (
                    <span
                        key={i}
                        aria-hidden
                        className="absolute text-3xl text-rose/80 motion-safe:animate-[drift_6s_ease-in-out_infinite] max-sm:hidden"
                        style={{
                            [side]: '-3.5rem',
                            top: `${top}%`,
                            animationDelay: `${delay}s`,
                        }}
                    >
                        {glyph}
                    </span>
                ))}

                <Envelope />

                {/* The sway lives on a wrapper, so it never fights the unfold's own transform. */}
                <m.div
                    onPointerMove={lean}
                    onPointerLeave={settle}
                    style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }}
                >
                    <div className="motion-safe:animate-[paper-sway_9s_ease-in-out_infinite]">
                        <m.article
                            initial={{ opacity: 0, rotateX: 50, y: -140, scale: 0.86 }}
                            whileInView={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                            viewport={{ once: true, amount: 0.1 }}
                            transition={{ duration: 1, ease: EASE, delay: 0.75 }}
                            className="relative origin-top rotate-[-1.2deg] rounded-[4px] paper px-[clamp(1.5rem,6vw,4.5rem)] py-[clamp(2rem,7svh,4.5rem)]"
                        >
                            {/* A strip of tape holding it up, and a faint margin line like notebook paper. */}
                            <span
                                aria-hidden
                                className="absolute -top-4 left-1/2 h-8 w-32 -translate-x-1/2 rotate-[-3deg] bg-rose/55 shadow-sm"
                            />
                            <span
                                aria-hidden
                                className="absolute inset-y-0 left-[clamp(0.9rem,3.5vw,2.75rem)] w-px bg-[#e8908f]/50"
                            />
                            <m.div
                                aria-hidden
                                className="absolute -top-14 -right-6 sm:-right-12"
                                initial={{ opacity: 0, y: 30, rotate: 20 }}
                                whileInView={{ opacity: 1, y: 0, rotate: 8 }}
                                viewport={{ once: true }}
                                transition={{
                                    delay: 0.8,
                                    type: 'spring',
                                    stiffness: 200,
                                    damping: 12,
                                }}
                            >
                                <Kitty
                                    spot="note"
                                    mood="shy"
                                    className="size-[clamp(5rem,13svh,7.5rem)]"
                                />
                            </m.div>

                            <p className="font-sans text-[0.7rem] font-bold tracking-[0.28em] text-ink/55 uppercase">
                                {note.eyebrow}
                            </p>
                            <h2
                                id="note-title"
                                className="relative mt-4 w-fit font-hand text-[clamp(2.8rem,2rem+3vw,4.25rem)] leading-none font-semibold tracking-normal"
                            >
                                {note.greeting}
                                <svg
                                    aria-hidden
                                    viewBox="0 0 200 12"
                                    preserveAspectRatio="none"
                                    className="absolute -bottom-2 left-0 h-3 w-full text-rose"
                                >
                                    <m.path
                                        d="M2 8 C 40 2, 80 12, 120 6 S 180 4, 198 7"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={3}
                                        strokeLinecap="round"
                                        initial={{ pathLength: 0 }}
                                        whileInView={{ pathLength: 1 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            delay: 0.6,
                                            duration: 0.8,
                                            ease: 'easeInOut',
                                        }}
                                    />
                                </svg>
                            </h2>
                            <m.div
                                className="mt-6 grid gap-[clamp(0.9rem,2.4svh,1.4rem)] font-serif text-[clamp(1.05rem,0.95rem+0.45vw,1.3rem)] leading-relaxed"
                                initial="hidden"
                                whileInView="shown"
                                viewport={{ once: true, amount: 0.15 }}
                                transition={{ staggerChildren: 0.22, delayChildren: 0.5 }}
                            >
                                {note.lines.map((line) => (
                                    <m.p
                                        key={line}
                                        variants={{
                                            hidden: { clipPath: 'inset(0 100% 0 0)', opacity: 0.2 },
                                            shown: { clipPath: 'inset(0 0% 0 0)', opacity: 1 },
                                        }}
                                        transition={{ duration: 0.55, ease: 'easeOut' }}
                                    >
                                        {line}
                                    </m.p>
                                ))}
                            </m.div>
                            <m.p
                                initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
                                whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                                viewport={{ once: true }}
                                transition={{
                                    delay: 0.4,
                                    type: 'spring',
                                    stiffness: 160,
                                    damping: 14,
                                }}
                                className="mt-8 text-right font-hand text-[clamp(2rem,1.6rem+1.6vw,2.9rem)] leading-tight"
                            >
                                {fillTemplate(note.signoff, { name: meta.signature })}
                            </m.p>
                        </m.article>
                    </div>
                </m.div>
            </div>
        </Section>
    );
}

/**
 * The envelope the letter comes out of: its heart seal pops off, the flap
 * swings open, and the letter slides out from behind it.
 */
function Envelope() {
    return (
        <m.div
            aria-hidden
            initial="closed"
            whileInView="open"
            viewport={{ once: true, amount: 0.3 }}
            className="relative z-10 mx-auto -mb-5 h-[clamp(6rem,16svh,8.5rem)] w-[min(78%,30rem)] [perspective:900px]"
        >
            {/* Back and body of the envelope. */}
            <div className="absolute inset-0 rounded-b-xl bg-[color-mix(in_oklab,var(--color-rose)_55%,white)] shadow-[0_18px_30px_-18px_rgb(0_0_0/0.45)]" />
            <div className="absolute inset-0 rounded-b-xl bg-[color-mix(in_oklab,var(--color-rose)_70%,white)] [clip-path:polygon(0_0,50%_58%,100%_0,100%_100%,0_100%)]" />
            {/* The flap, folding up and over. */}
            <m.div
                className="absolute inset-x-0 top-0 h-[70%] origin-top bg-[color-mix(in_oklab,var(--color-rose)_80%,white)] [backface-visibility:hidden] [clip-path:polygon(0_0,100%_0,50%_100%)]"
                variants={{ closed: { rotateX: 0 }, open: { rotateX: 178 } }}
                transition={{ delay: 0.45, duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
            />
            {/* A heart seal that pops off first. */}
            <m.span
                className="absolute top-[52%] left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ember text-xl text-white shadow-md"
                variants={{
                    closed: { scale: 1, opacity: 1, y: 0 },
                    open: { scale: [1, 1.35, 0], opacity: [1, 1, 0], y: [0, -12, -40] },
                }}
                transition={{ duration: 0.5 }}
            >
                ♥
            </m.span>
        </m.div>
    );
}
