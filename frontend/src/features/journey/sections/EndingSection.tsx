import { animate, AnimatePresence, m, useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { postJson } from '../../../lib/api';
import { scrollToId } from '../../../lib/scroll';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { characterArt } from '../../../ui/characterArt';
import { Confetti } from '../../../ui/Confetti';
import { Kitty } from '../../../ui/Kitty';
import { useJourney } from '../JourneyProvider';
import { Eyebrow, FadeIn, Title } from './Section';

/** After a hi gets through, the button rests for the rest of this visit. */
const HELLO_KEY = 'something-nothing:hello';

const SPARKLES: [number, number, number][] = [
    [6, 12, 0],
    [30, 6, 1.4],
    [54, 18, 0.7],
    [78, 8, 2.1],
    [92, 30, 1],
    [70, 46, 2.6],
];

/**
 * The wide shot: everything she made, all at once, wrapped in a heart of light.
 * A little recap of her visit, a way to say hi, a P.S., and a way back to the start.
 */
export function EndingSection() {
    const { ending, meta } = useContent();

    return (
        <section
            id="ending"
            aria-labelledby="ending-title"
            className="relative flex min-h-[115svh] items-end overflow-x-clip"
        >
            <div aria-hidden className="pointer-events-none absolute inset-0">
                {SPARKLES.map(([left, top, delay], i) => (
                    <span
                        key={i}
                        className="absolute text-2xl text-marigold/60 motion-safe:animate-[drift_8s_ease-in-out_infinite]"
                        style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}
                    >
                        ✦
                    </span>
                ))}
            </div>
            <MemoryBoard />
            <div className="mx-auto w-full max-w-7xl px-6 pb-[12svh] sm:px-10">
                <div className="max-w-2xl lg:max-w-[min(40rem,46vw)]">
                    <Eyebrow>{ending.eyebrow}</Eyebrow>
                    <Title id="ending-title">{ending.title}</Title>
                    <FadeIn delay={0.3} className="mt-8 grid max-w-2xl gap-3 text-xl text-mist">
                        {ending.lines.map((line, i) => (
                            <p
                                key={line}
                                className={
                                    i === ending.lines.length - 1
                                        ? 'font-hand text-[clamp(2rem,1.6rem+1.4vw,2.8rem)] leading-tight text-cream'
                                        : undefined
                                }
                            >
                                {line}
                            </p>
                        ))}
                    </FadeIn>
                    <Recap />
                    <SayHi />
                    <PostScript signature={meta.signature} />
                    <Button
                        variant="quiet"
                        className="mt-10"
                        onClick={() => {
                            track('start-over');
                            scrollToId('arrival');
                        }}
                    >
                        {ending.again}
                    </Button>
                </div>
            </div>
        </section>
    );
}

type Hello = 'ready' | 'sending' | 'done' | 'already' | 'failed';

function restedRecently() {
    try {
        return sessionStorage.getItem(HELLO_KEY) !== null;
    } catch {
        return false;
    }
}

/**
 * "Say hi" for whenever she comes back. Each hi is counted on the server (at
 * most once every 10 minutes there, and the button rests here after one gets through),
 * and the page only says thanks once the server has really received it.
 */
function SayHi() {
    const copy = useContent().ending.hello;
    const [state, setState] = useState<Hello>(() => (restedRecently() ? 'already' : 'ready'));

    const sayHi = async () => {
        setState('sending');
        try {
            const response = await postJson('/api/hello');
            if (!response.ok) throw new Error(`Hello failed: ${response.status}`);
            const { counted } = (await response.json()) as { counted?: boolean };
            try {
                sessionStorage.setItem(HELLO_KEY, String(Date.now()));
            } catch {
                // Private mode: the server's own limit still applies.
            }
            // Not counted means the server got it but had one very recently: still received.
            setState(counted === false ? 'already' : 'done');
            track('said-hi');
        } catch (error) {
            console.error('Saying hi failed', error);
            setState('failed');
        }
    };

    const happy = state === 'done' || state === 'already';
    return (
        <div className="relative mt-10 flex items-center gap-5 rounded-[1.75rem] border border-cream/15 bg-dusk/80 p-5 backdrop-blur">
            <Kitty spot="ending" mood={happy ? 'happy' : 'wave'} className="size-20 shrink-0" />
            <div className="min-w-0" aria-live="polite">
                {happy ? (
                    <p className="font-hand text-2xl leading-snug">
                        {state === 'done' ? copy.done : copy.already}
                    </p>
                ) : (
                    <>
                        <p className="text-sm">{copy.prompt}</p>
                        <Button className="mt-3" onClick={sayHi} disabled={state === 'sending'}>
                            {state === 'sending' ? copy.sending : copy.button}
                        </Button>
                        {state === 'failed' && (
                            <p role="alert" className="mt-2 text-sm text-ember">
                                {copy.failed}
                            </p>
                        )}
                    </>
                )}
            </div>
            {state === 'done' && <Confetti />}
            {/* A few hearts float up when the hi gets through. */}
            <AnimatePresence>
                {state === 'done' &&
                    [0, 1, 2, 3, 4].map((i) => (
                        <m.span
                            key={i}
                            aria-hidden
                            initial={{ opacity: 0, y: 0, scale: 0.6 }}
                            animate={{ opacity: [0, 1, 0], y: -90 - i * 12, scale: 1.1 }}
                            transition={{ duration: 1.6, delay: i * 0.12 }}
                            className="pointer-events-none absolute bottom-10 text-xl"
                            style={{ left: `${14 + i * 7}%` }}
                        >
                            💗
                        </m.span>
                    ))}
            </AnimatePresence>
        </div>
    );
}

/** A number that counts up from zero the first time it scrolls into view. */
function CountUp({ value }: { value: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    const seen = useInView(ref, { once: true });
    useEffect(() => {
        const element = ref.current;
        if (!seen || !element) return;
        const controls = animate(0, value, {
            duration: 1.2,
            ease: 'easeOut',
            onUpdate: (n) => (element.textContent = String(Math.round(n))),
        });
        return () => controls.stop();
    }, [seen, value]);
    return (
        <span ref={ref} className="tabular-nums">
            {value}
        </span>
    );
}

/** What she did on this visit, as a row of little counters. */
function Recap() {
    const { ending } = useContent();
    const { state } = useJourney();
    const items = [
        { value: state.notes, label: ending.recap.notes, icon: '💌' },
        { value: state.sky?.stars.length ?? 0, label: ending.recap.stars, icon: '⭐' },
        { value: state.giftOpened ? 1 : 0, label: ending.recap.gift, icon: '🎁' },
        { value: state.sealed ? 1 : 0, label: ending.recap.sealed, icon: '🏆' },
    ];
    return (
        <div className="mt-8">
            <p className="text-sm font-semibold text-mist">{ending.recap.title}</p>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {items.map((item, i) => (
                    <m.li
                        key={item.label}
                        initial={{ opacity: 0, y: 20, scale: 0.9 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1, type: 'spring', stiffness: 260, damping: 20 }}
                        className="rounded-2xl border border-cream/15 bg-dusk/70 px-3 py-2.5 backdrop-blur"
                    >
                        <span className="flex items-baseline gap-1.5 font-display text-2xl font-bold text-marigold">
                            <span aria-hidden className="text-lg">
                                {item.icon}
                            </span>
                            <CountUp value={item.value} />
                        </span>
                        <span className="block text-xs text-mist">{item.label}</span>
                    </m.li>
                ))}
            </ul>
        </div>
    );
}

/** Where each polaroid hangs: [left %, top rem, tilt deg, swing delay s, tint]. */
const HANGING: [number, number, number, number, string][] = [
    [4, 2.3, -7, 0, 'bg-rose/25'],
    [38, 3.1, 4, 1.1, 'bg-marigold/25'],
    [72, 2.5, -3, 0.5, 'bg-plum/40'],
    [21, 12.5, 5, 1.7, 'bg-marigold/25'],
    [55, 12.3, -6, 0.8, 'bg-rose/25'],
];

/**
 * The empty half of the wide shot, filled with her day: polaroids of each stop,
 * pegged to two strings of fairy lights. They sway, lift when hovered, and take
 * her back to that part of the site when tapped. Wide screens only: anywhere
 * narrower, the text already fills the width.
 */
function MemoryBoard() {
    const { memories } = useContent().ending;
    const strings = [
        { top: '0.6rem', d: 'M0 6 Q50 46 100 6' },
        { top: '10.4rem', d: 'M8 6 Q45 40 82 8' },
    ];
    return (
        <div className="absolute inset-y-0 right-[8%] hidden w-[34rem] xl:block">
            {/* Pinned near the top while the ending scrolls, clear of the heart below. */}
            <div className="sticky top-[7svh]">
                <m.div
                    initial={{ opacity: 0, y: -10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center"
                >
                    <p className="font-hand text-[clamp(1.6rem,1.2rem+1vw,2.2rem)] leading-tight text-cream">
                        {memories.title}
                    </p>
                    <p className="text-sm text-mist">{memories.hint}</p>
                </m.div>
                <div className="relative mt-2 h-[22rem]">
                    {strings.map(({ top, d }) => (
                        <svg
                            key={top}
                            aria-hidden
                            viewBox="0 0 100 50"
                            preserveAspectRatio="none"
                            className="absolute inset-x-0 h-16 w-full overflow-visible text-mist/60"
                            style={{ top }}
                        >
                            <m.path
                                d={d}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={1.5}
                                vectorEffect="non-scaling-stroke"
                                initial={{ pathLength: 0 }}
                                whileInView={{ pathLength: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.2, ease: 'easeInOut' }}
                            />
                        </svg>
                    ))}
                    {/* Fairy lights along the strings. */}
                    {Array.from({ length: 14 }, (_, i) => {
                        const upper = i < 8;
                        const t = upper ? (i + 0.5) / 8 : (i - 8 + 0.5) / 6;
                        const left = upper ? t * 100 : 8 + t * 74;
                        const sag = 4 * t * (1 - t) * (upper ? 1.6 : 1.36);
                        return (
                            <span
                                key={i}
                                aria-hidden
                                className="absolute size-2 rounded-full bg-marigold shadow-[0_0_10px_3px_var(--color-marigold)] motion-safe:animate-[twinkle_2.4s_ease-in-out_infinite]"
                                style={{
                                    left: `${left}%`,
                                    top: `calc(${upper ? 0.83 : 10.63}rem + ${sag}rem)`,
                                    animationDelay: `${(i * 0.37) % 2.4}s`,
                                }}
                            />
                        );
                    })}
                    {memories.items.map((item, i) => {
                        const [left, top, tilt, delay, tint] = HANGING[i % HANGING.length];
                        return (
                            <m.div
                                key={item.section}
                                className="absolute w-[6.75rem]"
                                style={{ left: `${left}%`, top: `${top}rem` }}
                                initial={{ opacity: 0, y: -60, rotate: tilt * 3 }}
                                whileInView={{ opacity: 1, y: 0, rotate: tilt }}
                                viewport={{ once: true }}
                                transition={{
                                    delay: 0.5 + i * 0.15,
                                    type: 'spring',
                                    stiffness: 140,
                                    damping: 11,
                                }}
                            >
                                <div
                                    className="origin-top motion-safe:animate-[swing_5s_ease-in-out_infinite]"
                                    style={{ animationDelay: `${delay}s` }}
                                >
                                    <Polaroid
                                        section={item.section}
                                        caption={item.caption}
                                        tint={tint}
                                    />
                                </div>
                            </m.div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function Polaroid({
    section,
    caption,
    tint,
}: {
    section: 'jar' | 'sky' | 'gift' | 'note' | 'ceremony';
    caption: string;
    tint: string;
}) {
    const art = characterArt(section, 'happy');
    return (
        <m.button
            type="button"
            onClick={() => {
                track('memory', `tapped the polaroid of ${caption}`);
                scrollToId(section);
            }}
            whileHover={{ scale: 1.08, rotate: 0, y: -6 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="relative block w-full cursor-pointer rounded-[3px] bg-[#fffdf8] p-2 pb-1 text-left shadow-[0_14px_28px_-14px_rgb(0_0_0/0.55)]"
        >
            {/* A little wooden peg holding it to the string. */}
            <span
                aria-hidden
                className="absolute -top-3 left-1/2 h-6 w-2.5 -translate-x-1/2 rounded-sm bg-[#c99a6b] shadow-sm"
            />
            <span className={`block aspect-square overflow-hidden rounded-[2px] ${tint}`}>
                {art && <img src={art} alt="" className="size-full object-contain p-2" />}
            </span>
            <span className="block truncate py-1 text-center font-hand text-base text-ink">
                {caption}
            </span>
        </m.button>
    );
}

/** The P.S.: a small handwritten card, with a friend next to it, playing it very cool. */
function PostScript({ signature }: { signature: string }) {
    const { ps } = useContent().ending;
    const art = characterArt('ending', 'ps');
    return (
        <m.aside
            initial={{ opacity: 0, y: 30, rotate: 2 }}
            whileInView={{ opacity: 1, y: 0, rotate: -1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            className="relative mt-10 max-w-xl rounded-2xl paper px-6 py-5 pr-24 shadow-[0_24px_50px_-24px_rgb(0_0_0/0.5)]"
        >
            <p className="font-display text-xl font-bold text-ink">{ps.label}</p>
            <div className="mt-1 grid gap-1.5 font-hand text-[clamp(1.35rem,1.15rem+0.6vw,1.7rem)] leading-snug text-ink">
                {ps.lines.map((line) => (
                    <p key={line}>{line}</p>
                ))}
            </div>
            <p className="mt-2 text-right font-hand text-2xl text-ink">
                {fillTemplate(ps.signoff, { name: signature })}
            </p>
            {art && (
                <img
                    src={art}
                    alt=""
                    aria-hidden
                    className="absolute -top-8 -right-6 size-24 rotate-6 object-contain motion-safe:animate-[float_4s_ease-in-out_infinite]"
                />
            )}
        </m.aside>
    );
}
