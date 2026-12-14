import { m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { Section } from './Section';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A short letter on a real-looking sheet of paper: it unfolds as it comes into
 * view, then each paragraph is "written" in, left to right, as she reaches it.
 * The greeting and the sign-off are in handwriting; the body stays an easy read.
 */
export function NoteSection() {
    const { note, meta } = useContent();

    return (
        <Section id="note" layout="flow">
            <div className="mx-auto max-w-2xl [perspective:1400px]">
                <m.article
                    initial={{ opacity: 0, rotateX: 70, y: 60 }}
                    whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 1.2, ease: EASE }}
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
                    <p className="font-sans text-[0.7rem] font-bold tracking-[0.28em] text-ink/55 uppercase">
                        {note.eyebrow}
                    </p>
                    <h2
                        id="note-title"
                        className="mt-4 font-hand text-[clamp(2.8rem,2rem+3vw,4.25rem)] leading-none font-semibold tracking-normal"
                    >
                        {note.greeting}
                    </h2>
                    <div className="mt-6 grid gap-[clamp(0.9rem,2.4svh,1.4rem)] font-serif text-[clamp(1.05rem,0.95rem+0.45vw,1.3rem)] leading-relaxed">
                        {note.lines.map((line) => (
                            <m.p
                                key={line}
                                initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.3 }}
                                whileInView={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
                                viewport={{ once: true, amount: 0.8 }}
                                transition={{ duration: 1.3, ease: 'easeOut' }}
                            >
                                {line}
                            </m.p>
                        ))}
                    </div>
                    <m.p
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.3 }}
                        className="mt-8 text-right font-hand text-[clamp(2rem,1.6rem+1.6vw,2.9rem)] leading-tight"
                    >
                        {fillTemplate(note.signoff, { name: meta.signature })}
                    </m.p>
                </m.article>
            </div>
        </Section>
    );
}
