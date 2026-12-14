import { AnimatePresence, m, useInView, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent, type Ref } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { fillTemplate } from '../../../lib/text';
import { Kitty } from '../../../ui/Kitty';
import { Section } from './Section';

const EASE = [0.22, 1, 0.36, 1] as const;
const OPEN_EASE = [0.65, 0, 0.35, 1] as const;

/** Little doodles around the letter: [side, top %, glyph, delay]. */
const DOODLES: ['left' | 'right', number, string, number][] = [
    ['left', 8, '♡', 0],
    ['right', 18, '✦', 0.8],
    ['left', 42, '✧', 1.6],
    ['right', 56, '♡', 0.4],
    ['left', 78, '✦', 1.2],
    ['right', 88, '✧', 2],
];

/** Hearts that drift out of the open envelope: [left %, delay s, size rem]. */
const ESCAPING: [number, number, number][] = [
    [22, 0, 1.1],
    [40, 0.9, 0.8],
    [58, 0.4, 1.3],
    [74, 1.4, 0.9],
    [48, 1.9, 1],
];

/**
 * The envelope's steps: sealed, opening (seal pops, flap folds up), rising (the
 * letter slides up out of it), then read (the envelope drops away and the full
 * letter unfolds in its place).
 */
type Phase = 'sealed' | 'opening' | 'rising' | 'read';
/** How long the flap takes before the letter rises, and how long the rise lasts (ms). */
const RISE_AT = 1000;
const RISE_FOR = 1100;

/**
 * A short letter that arrives sealed in an envelope. When she scrolls to it (or taps
 * it), the heart seal pops, the flap opens, the letter slides up out of it, and the
 * envelope drops away as the full letter unfolds. A line is then doodled under the
 * greeting and the paragraphs are "written" in one after another. The letter is in
 * the page the whole time (collapsed while sealed), so screen readers get it at once.
 */
export function NoteSection() {
    const { note, meta } = useContent();
    const stage = useRef<HTMLDivElement>(null);
    const inView = useInView(stage, { once: true, amount: 0.7 });
    const [phase, setPhase] = useState<Phase>('sealed');
    const opened = phase === 'read';

    const open = () => {
        if (phase === 'sealed') setPhase('opening');
    };

    // Opens by itself once the envelope is well in view, after a short beat.
    useEffect(() => {
        if (!inView || phase !== 'sealed') return;
        const timer = window.setTimeout(() => setPhase('opening'), 500);
        return () => window.clearTimeout(timer);
    }, [inView, phase]);

    // One timer per step, so moving to the next step never cancels the one after it.
    useEffect(() => {
        if (phase === 'opening') track('letter', 'opened the envelope');
        const next = phase === 'opening' ? 'rising' : phase === 'rising' ? 'read' : null;
        if (!next) return;
        const timer = window.setTimeout(
            () => setPhase(next),
            phase === 'opening' ? RISE_AT : RISE_FOR,
        );
        return () => window.clearTimeout(timer);
    }, [phase]);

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
        <Section id="note" layout="flow" className="pt-[clamp(6rem,22svh,12rem)]">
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

                {/* popLayout: the envelope falls away over the letter instead of pushing it down. */}
                <div ref={stage} className="relative">
                    <AnimatePresence initial={false} mode="popLayout">
                        {!opened && (
                            <Envelope
                                key="envelope"
                                phase={phase}
                                greeting={note.greeting}
                                eyebrow={note.eyebrow}
                                label={note.open}
                                onOpen={open}
                            />
                        )}
                    </AnimatePresence>
                </div>

                {/* Collapsed while sealed; grows open once the letter is out. */}
                <m.div
                    initial={false}
                    animate={opened ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.8, ease: EASE }}
                    style={{ overflow: opened ? 'visible' : 'hidden' }}
                >
                    {/* The sway lives on a wrapper, so it never fights the unfold's own transform. */}
                    <m.div
                        onPointerMove={lean}
                        onPointerLeave={settle}
                        style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }}
                        className="pt-4"
                    >
                        <div className="motion-safe:animate-[paper-sway_9s_ease-in-out_infinite]">
                            <m.article
                                initial={false}
                                animate={
                                    opened
                                        ? { rotateX: 0, y: 0, scale: 1 }
                                        : { rotateX: 35, y: 60, scale: 0.9 }
                                }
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
                                    initial={false}
                                    animate={
                                        opened
                                            ? { opacity: 1, y: 0, rotate: 8 }
                                            : { opacity: 0, y: 30, rotate: 20 }
                                    }
                                    transition={{
                                        delay: 0.6,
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
                                            initial={false}
                                            animate={{ pathLength: opened ? 1 : 0 }}
                                            transition={{
                                                delay: 0.7,
                                                duration: 0.8,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </svg>
                                </h2>
                                <m.div
                                    className="mt-6 grid gap-[clamp(0.9rem,2.4svh,1.4rem)] font-serif text-[clamp(1.05rem,0.95rem+0.45vw,1.3rem)] leading-relaxed"
                                    initial={false}
                                    animate={opened ? 'shown' : 'hidden'}
                                    transition={{ staggerChildren: 0.22, delayChildren: 0.8 }}
                                >
                                    {note.lines.map((line) => (
                                        <m.p
                                            key={line}
                                            variants={{
                                                hidden: {
                                                    clipPath: 'inset(0 100% 0 0)',
                                                    opacity: 0.2,
                                                },
                                                shown: {
                                                    clipPath: 'inset(0 0% 0 0)',
                                                    opacity: 1,
                                                },
                                            }}
                                            transition={{ duration: 0.55, ease: 'easeOut' }}
                                        >
                                            {line}
                                        </m.p>
                                    ))}
                                </m.div>
                                <m.p
                                    initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
                                    whileInView={
                                        opened ? { opacity: 1, scale: 1, rotate: 0 } : undefined
                                    }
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
                </m.div>
            </div>
        </Section>
    );
}

/**
 * The sealed envelope, seen from the back, with the letter's top inside it. Tapping
 * it opens it straight away; otherwise it opens by itself once she has scrolled to it.
 */
function Envelope({
    ref,
    phase,
    greeting,
    eyebrow,
    label,
    onOpen,
}: {
    ref?: Ref<HTMLDivElement>;
    phase: Phase;
    greeting: string;
    eyebrow: string;
    label: string;
    onOpen: () => void;
}) {
    const sealed = phase === 'sealed';
    const flapOpen = phase !== 'sealed';
    const rising = phase === 'rising';
    const lining =
        'bg-rose bg-[radial-gradient(circle,rgb(255_255_255/0.35)_1.5px,transparent_2px)] bg-[length:14px_14px]';

    return (
        <m.div
            ref={ref}
            aria-hidden
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 120, rotate: 6, transition: { duration: 0.6, ease: OPEN_EASE } }}
            transition={{ duration: 0.7, ease: EASE }}
            className="relative pt-[clamp(8rem,20svh,11rem)]"
        >
            <m.div
                animate={sealed ? { rotate: [0, -2.5, 2.5, -1.5, 0] } : { rotate: 0 }}
                transition={
                    sealed
                        ? { duration: 0.9, repeat: Infinity, repeatDelay: 2.2 }
                        : { duration: 0.3 }
                }
                onClick={onOpen}
                className={`relative mx-auto aspect-[8/5] w-[min(92%,30rem)] [perspective:900px] ${sealed ? 'cursor-pointer' : ''}`}
            >
                {/* Inside of the envelope: a darker lining with tiny hearts. */}
                <div
                    className={`absolute inset-0 rounded-xl shadow-[0_26px_40px_-20px_rgb(0_0_0/0.5)] ${lining}`}
                />

                {/* The flap. While it folds up it stays in front; once open it sits behind the letter. */}
                <m.div
                    className={`absolute inset-x-0 top-0 h-[58%] origin-top [transform-style:preserve-3d] ${rising ? 'z-0' : 'z-30'}`}
                    initial={false}
                    animate={{ rotateX: flapOpen ? 180 : 0 }}
                    transition={{ delay: flapOpen ? 0.3 : 0, duration: 0.7, ease: OPEN_EASE }}
                >
                    <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_66%,white)] [backface-visibility:hidden] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                    <div
                        className={`absolute inset-0 [transform:rotateX(180deg)] [backface-visibility:hidden] [clip-path:polygon(50%_0,100%_100%,0_100%)] ${lining}`}
                    />
                </m.div>

                {/* The letter's top, waiting inside; it slides up and out. */}
                <m.div
                    className="absolute inset-x-[7%] top-[7%] z-10 h-[86%] overflow-hidden rounded-[3px] paper px-[8%] pt-[7%]"
                    initial={false}
                    animate={{ y: rising ? '-62%' : '0%' }}
                    transition={{ duration: 0.9, ease: EASE }}
                >
                    <p className="font-sans text-[0.6rem] font-bold tracking-[0.25em] text-ink/50 uppercase">
                        {eyebrow}
                    </p>
                    <p className="mt-2 font-hand text-[clamp(1.8rem,1.4rem+2vw,2.6rem)] leading-none font-semibold text-ink">
                        {greeting}
                    </p>
                    <div className="mt-4 grid gap-2">
                        {[92, 80, 86, 60].map((width) => (
                            <span
                                key={width}
                                className="h-1.5 rounded-full bg-ink/10"
                                style={{ width: `${width}%` }}
                            />
                        ))}
                    </div>
                </m.div>

                {/* Hearts escaping once it is open. */}
                <div
                    className={`pointer-events-none absolute inset-x-0 top-0 z-20 h-full transition-opacity duration-500 ${flapOpen ? 'opacity-100' : 'opacity-0'}`}
                >
                    {ESCAPING.map(([left, delay, size]) => (
                        <span
                            key={left}
                            className="absolute top-[25%] text-ember/80 motion-safe:animate-[float-away_3s_ease-out_infinite]"
                            style={{
                                left: `${left}%`,
                                fontSize: `${size}rem`,
                                animationDelay: `${delay}s`,
                            }}
                        >
                            ♥
                        </span>
                    ))}
                </div>

                {/* The pocket: two side folds and a bottom fold, in front of the letter. */}
                <div className="absolute inset-0 z-20 overflow-hidden rounded-xl">
                    <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_52%,white)] [clip-path:polygon(0_0,54%_56%,0_100%)]" />
                    <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-rose)_58%,white)] [clip-path:polygon(100%_0,46%_56%,100%_100%)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-rose)_62%,white),color-mix(in_oklab,var(--color-rose)_45%,white))] [clip-path:polygon(0_100%,50%_40%,100%_100%)]" />
                    <p className="absolute inset-x-0 bottom-[12%] text-center font-hand text-[clamp(1.2rem,0.9rem+1vw,1.6rem)] text-ink/70">
                        for you ♡
                    </p>
                </div>

                {/* A heart seal on the flap's tip: it pops off first. */}
                <m.span
                    className="absolute top-[58%] left-1/2 z-40 -mt-6 -ml-6 grid size-12 place-items-center rounded-full bg-ember text-xl text-white shadow-[0_4px_10px_rgb(0_0_0/0.25),inset_0_-3px_0_rgb(0_0_0/0.15)]"
                    initial={false}
                    animate={
                        sealed
                            ? { scale: [1, 1.12, 1], opacity: 1, y: 0, rotate: 0 }
                            : {
                                  scale: [1, 1.4, 0],
                                  opacity: [1, 1, 0],
                                  y: [0, -16, -50],
                                  rotate: 25,
                              }
                    }
                    transition={sealed ? { duration: 1.4, repeat: Infinity } : { duration: 0.5 }}
                >
                    ♥
                </m.span>

                {/* The friend from the letter, waiting next to it. */}
                <div className="absolute -top-14 -right-4 z-40 sm:-right-12">
                    <Kitty spot="note" mood="shy" className="size-[clamp(5rem,13svh,7rem)]" />
                </div>
            </m.div>

            {/* For anyone who'd rather not wait (and for keyboards). */}
            <p className="mt-6 text-center">
                <button
                    type="button"
                    onClick={onOpen}
                    disabled={!sealed}
                    className={`rounded-full border border-cream/20 bg-dusk/70 px-5 py-2 text-sm font-semibold backdrop-blur transition-opacity ${sealed ? 'opacity-100' : 'opacity-0'}`}
                >
                    {label}
                </button>
            </p>
        </m.div>
    );
}
