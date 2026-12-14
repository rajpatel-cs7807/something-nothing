import { m, useMotionValue, useSpring } from 'motion/react';
import type { PointerEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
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
                            transition={{ duration: 1, ease: EASE, delay: 1.05 }}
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

/** Hearts that drift out of the open envelope: [left %, delay s, size rem]. */
const ESCAPING: [number, number, number][] = [
    [22, 0, 1.1],
    [40, 1.3, 0.8],
    [58, 0.6, 1.3],
    [74, 2, 0.9],
    [48, 2.7, 1],
];

const OPEN_EASE = [0.65, 0, 0.35, 1] as const;

/**
 * The envelope the letter comes out of, seen from the back like one you've just
 * been handed: it gives a little wiggle, the heart seal pops off, the flap folds
 * up to show its lining, and a few hearts float out. The letter then slides out
 * from under its pocket.
 */
function Envelope() {
    return (
        <m.div
            aria-hidden
            initial="closed"
            whileInView="open"
            viewport={{ once: true, amount: 0.5 }}
            onViewportEnter={() => track('letter', 'opened the envelope')}
            variants={{ closed: { rotate: 0 }, open: { rotate: [0, -4, 3, -2, 0] } }}
            transition={{ duration: 0.5 }}
            className="relative z-10 mx-auto -mb-8 h-[clamp(7rem,18svh,9.5rem)] w-[min(80%,30rem)] [perspective:900px] max-sm:w-[64%]"
        >
            {/* Inside of the envelope: a darker lining with tiny hearts. */}
            <div className="absolute inset-0 rounded-xl bg-rose bg-[radial-gradient(circle,rgb(255_255_255/0.35)_1.5px,transparent_2px)] bg-[length:14px_14px] shadow-[0_22px_34px_-18px_rgb(0_0_0/0.5)]" />

            {/* Hearts escaping once it is open. */}
            <m.div
                className="pointer-events-none absolute inset-x-0 top-0 h-full"
                variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
                transition={{ delay: 1.1, duration: 0.4 }}
            >
                {ESCAPING.map(([left, delay, size]) => (
                    <span
                        key={left}
                        className="absolute top-[30%] text-ember/80 motion-safe:animate-[float-away_4s_ease-out_infinite]"
                        style={{
                            left: `${left}%`,
                            fontSize: `${size}rem`,
                            animationDelay: `${delay}s`,
                        }}
                    >
                        ♥
                    </span>
                ))}
            </m.div>

            {/* The pocket: two side folds and a bottom fold, each catching the light differently. */}
            <div className="absolute inset-0 overflow-hidden rounded-xl">
                <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_52%,white)] [clip-path:polygon(0_0,54%_56%,0_100%)]" />
                <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_58%,white)] [clip-path:polygon(100%_0,46%_56%,100%_100%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-rose)_62%,white),color-mix(in_oklab,var(--color-rose)_45%,white))] [clip-path:polygon(0_100%,50%_40%,100%_100%)]" />
                <p className="absolute inset-x-0 bottom-[12%] text-center font-hand text-[clamp(1.1rem,0.9rem+0.8vw,1.5rem)] text-ink/70">
                    for you ♡
                </p>
            </div>

            {/* The flap: its outside while closed, its lining once folded up and over. */}
            <m.div
                className="absolute inset-x-0 top-0 h-[62%] origin-top [transform-style:preserve-3d]"
                variants={{ closed: { rotateX: 0 }, open: { rotateX: 180 } }}
                transition={{ delay: 0.75, duration: 0.7, ease: OPEN_EASE }}
            >
                <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_66%,white)] [backface-visibility:hidden] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                <div className="absolute inset-0 [transform:rotateX(180deg)] bg-rose bg-[radial-gradient(circle,rgb(255_255_255/0.35)_1.5px,transparent_2px)] bg-[length:14px_14px] [backface-visibility:hidden] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
            </m.div>

            {/* A heart seal that pops off first. */}
            <m.span
                className="absolute top-[62%] left-1/2 z-10 -mt-5 -ml-5 grid size-10 place-items-center rounded-full bg-ember text-lg text-white shadow-[0_4px_10px_rgb(0_0_0/0.25),inset_0_-3px_0_rgb(0_0_0/0.15)]"
                variants={{
                    closed: { scale: 1, opacity: 1, y: 0, rotate: 0 },
                    open: {
                        scale: [1, 1.35, 0],
                        opacity: [1, 1, 0],
                        y: [0, -14, -46],
                        rotate: [0, -15, 25],
                    },
                }}
                transition={{ delay: 0.35, duration: 0.5 }}
            >
                ♥
            </m.span>
        </m.div>
    );
}
