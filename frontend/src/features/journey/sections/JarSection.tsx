import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState } from 'react';

import type { NoteKind } from '../../../content/ids';
import { useContent } from '../../../content/ContentProvider';
import type { JarNote } from '../../../content/schema';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { Kitty, type KittyMood } from '../../../ui/Kitty';
import { useJourney } from '../JourneyProvider';
import { useStage } from '../stage';
import { Eyebrow, FadeIn, Section, Title } from './Section';

const EASE = [0.22, 1, 0.36, 1] as const;
const PILE_SIZE = 6;

/** How the little friend reacts to each kind of note. */
const REACTION: Record<NoteKind, KittyMood> = {
    sweet: 'happy',
    roast: 'laugh',
    flirty: 'shy',
    cheer: 'wave',
};

const BURST: Record<NoteKind, string[]> = {
    sweet: ['💗', '✨', '💌', '🌸'],
    roast: ['🔥', '😂', '💀', '🌶️'],
    flirty: ['😏', '💘', '🙈', '✨'],
    cheer: ['💪', '⭐', '🎉', '🌈'],
};

/**
 * The jar: tap it (or the button) and a folded note pops out and opens, with a
 * small burst of emoji and a friend reacting to it. Notes she has opened pile up
 * underneath so she can read any of them again.
 */
export function JarSection() {
    const { jar: copy } = useContent();
    const { state } = useJourney();
    const { jarPull, pullFromJar } = useStage();
    const [pile, setPile] = useState<{ note: JarNote; count: number }[]>([]);
    const [reading, setReading] = useState<{ note: JarNote; key: string } | null>(null);

    // Every new pull goes on top of the pile and is what she reads.
    useEffect(() => {
        if (!jarPull) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- mirrors an external event (the 3D jar can pull too)
        setPile((p) =>
            [jarPull, ...p.filter((x) => x.count !== jarPull.count)].slice(0, PILE_SIZE),
        );
        setReading({ note: jarPull.note, key: `pull-${jarPull.count}` });
    }, [jarPull]);

    return (
        <Section id="jar">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="jar-title">{copy.title}</Title>
            <FadeIn delay={0.2}>
                <p className="mt-4 text-lg text-mist">{copy.body}</p>
                <div className="relative mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Button size="lg" onClick={pullFromJar}>
                        {jarPull ? copy.again : copy.pull}
                    </Button>
                    <p className="text-sm text-mist tabular-nums" aria-live="polite">
                        {fillTemplate(copy.counter, { count: String(state.notes) })}
                    </p>
                    {jarPull && <Burst key={jarPull.count} emoji={BURST[jarPull.note.kind]} />}
                </div>
            </FadeIn>

            <div aria-live="polite" className="mt-6 min-h-[clamp(9.5rem,22svh,12.5rem)]">
                <AnimatePresence mode="wait">
                    {reading ? (
                        <UnfoldingNote
                            key={reading.key}
                            note={reading.note}
                            label={copy.kinds[reading.note.kind]}
                            tilt={reading.key.length % 2 ? -1.6 : 1.4}
                        />
                    ) : (
                        <Waiting key="waiting" text={copy.waiting} />
                    )}
                </AnimatePresence>
            </div>

            {pile.length > 1 && (
                <div className="mt-4">
                    <p className="text-xs text-mist">{copy.pile}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                        <AnimatePresence initial={false}>
                            {pile.map((item, i) => (
                                <m.li
                                    key={item.count}
                                    layout
                                    initial={{ opacity: 0, scale: 0.5, y: -20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0, rotate: i % 2 ? 3 : -3 }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setReading({
                                                note: item.note,
                                                key: `again-${item.count}`,
                                            })
                                        }
                                        className="block max-w-[9.5rem] truncate rounded-md paper px-3 py-1.5 text-left font-hand text-base text-ink shadow-md transition-transform hover:-translate-y-0.5 hover:rotate-0"
                                    >
                                        {item.note.text}
                                    </button>
                                </m.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                </div>
            )}
        </Section>
    );
}

/** Before the first note: a few folded notes and a friend waiting. */
function Waiting({ text }: { text: string }) {
    return (
        <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
            className="flex items-end gap-4"
        >
            <div aria-hidden className="relative h-24 w-32 shrink-0">
                {[-14, 4, 18].map((rotate, i) => (
                    <span
                        key={i}
                        className="absolute inset-x-2 top-4 h-14"
                        style={{
                            transform: `rotate(${rotate}deg) translate(${i * 6}px, ${i * -4}px)`,
                        }}
                    >
                        <span
                            className="grid size-full place-items-center rounded-md paper font-hand text-2xl text-ink/40 shadow-md motion-safe:animate-[float_5s_ease-in-out_infinite]"
                            style={{ animationDelay: `${i * 0.6}s` }}
                        >
                            ?
                        </span>
                    </span>
                ))}
            </div>
            <div className="flex items-end gap-2">
                <Kitty spot="jar" mood="idle" className="size-[clamp(4.5rem,11svh,6.5rem)]" />
                <p className="mb-6 rounded-2xl rounded-bl-sm bg-dusk/80 px-4 py-2 font-hand text-xl text-cream shadow-lg">
                    {text}
                </p>
            </div>
        </m.div>
    );
}

/** A handful of emoji that pop out of the button and float away. */
function Burst({ emoji }: { emoji: string[] }) {
    return (
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-16">
            {Array.from({ length: 9 }, (_, i) => {
                const angle = -Math.PI / 2 + (i - 4) * 0.32;
                return (
                    <m.span
                        key={i}
                        className="absolute text-2xl"
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                        animate={{
                            x: Math.cos(angle) * (90 + (i % 3) * 30),
                            y: Math.sin(angle) * (90 + (i % 3) * 30),
                            opacity: 0,
                            scale: 1.2,
                            rotate: (i - 4) * 15,
                        }}
                        transition={{ duration: 1.1, ease: EASE }}
                    >
                        {emoji[i % emoji.length]}
                    </m.span>
                );
            })}
        </span>
    );
}

/**
 * A paper note folded in half: it pops up out of the jar, then its lower half
 * swings down and open, and a friend reacts to what it says. The paper is drawn
 * twice (top half, and the lower half that swings) so the text really unfolds
 * with it; screen readers get the text once.
 */
function UnfoldingNote({ note, label, tilt }: { note: JarNote; label: string; tilt: number }) {
    return (
        <m.figure
            initial={{ opacity: 0, y: 90, scale: 0.55, rotate: -10 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: tilt }}
            exit={{ opacity: 0, y: -24, rotate: tilt * 3, transition: { duration: 0.25 } }}
            transition={{ type: 'spring', stiffness: 160, damping: 17 }}
            className="relative max-w-md [perspective:1100px]"
        >
            <blockquote className="sr-only">{note.text}</blockquote>
            <div aria-hidden className="relative">
                <NoteFace text={note.text} className="[clip-path:inset(0_0_50%_0)]" />
                <m.div
                    className="absolute inset-0 [backface-visibility:hidden] [clip-path:inset(50%_0_0_0)]"
                    initial={{ rotateX: -180 }}
                    animate={{ rotateX: 0 }}
                    transition={{ delay: 0.35, duration: 0.8, ease: EASE }}
                >
                    <NoteFace text={note.text} />
                    {/* Shade along the fold, fading as the paper flattens. */}
                    <m.div
                        className="absolute inset-x-0 top-1/2 h-1/2 rounded-b-xl bg-gradient-to-b from-black/25 to-transparent"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 0 }}
                        transition={{ delay: 0.8, duration: 0.7 }}
                    />
                </m.div>
                {/* The crease stays faintly visible, like real folded paper. */}
                <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px bg-black/10" />
                {/* A little stamp saying what kind of note it is. */}
                <m.span
                    className="absolute -top-3 left-5 rounded-full bg-marigold px-3 py-0.5 text-xs font-bold text-night shadow-md"
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: -4 }}
                    transition={{ delay: 0.9, type: 'spring', stiffness: 400, damping: 12 }}
                >
                    {label}
                </m.span>
            </div>
            <m.div
                aria-hidden
                initial={{ opacity: 0, scale: 0.3, rotate: -25, y: 20 }}
                animate={{ opacity: 1, scale: 1, rotate: 6, y: 0 }}
                transition={{ delay: 1, type: 'spring', stiffness: 260, damping: 12 }}
                className="absolute -right-6 -bottom-10 sm:-right-24"
            >
                <Kitty
                    spot="jar"
                    mood={REACTION[note.kind]}
                    className="size-[clamp(5.5rem,14svh,8rem)]"
                />
            </m.div>
        </m.figure>
    );
}

function NoteFace({ text, className }: { text: string; className?: string }) {
    return (
        <div className={`rounded-xl paper ${className ?? ''}`}>
            <div className="rounded-xl bg-[repeating-linear-gradient(transparent,transparent_31px,rgb(120_90_60/0.12)_32px)] bg-[length:100%_32px] px-6 pt-6 pr-12 pb-7">
                <p className="font-hand text-[clamp(1.45rem,1.15rem+1.1vw,1.9rem)] leading-[32px]">
                    {text}
                </p>
            </div>
        </div>
    );
}
