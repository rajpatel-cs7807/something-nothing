import { m } from 'motion/react';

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

                {/* The sway lives on a wrapper, so it never fights the unfold's own transform. */}
                <div className="motion-safe:animate-[paper-sway_9s_ease-in-out_infinite]">
                    <m.article
                        initial={{ opacity: 0, rotateX: 60, y: 80, scale: 0.92 }}
                        whileInView={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{ duration: 0.9, ease: EASE }}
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
                            transition={{ delay: 0.8, type: 'spring', stiffness: 200, damping: 12 }}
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
                                    transition={{ delay: 0.6, duration: 0.8, ease: 'easeInOut' }}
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
                            transition={{ delay: 0.4, type: 'spring', stiffness: 160, damping: 14 }}
                            className="mt-8 text-right font-hand text-[clamp(2rem,1.6rem+1.6vw,2.9rem)] leading-tight"
                        >
                            {fillTemplate(note.signoff, { name: meta.signature })}
                        </m.p>
                    </m.article>
                </div>
            </div>
        </Section>
    );
}
