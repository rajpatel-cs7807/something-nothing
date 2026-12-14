import { AnimatePresence, m } from 'motion/react';

import type { NoteKind } from '../../../content/ids';
import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { Kitty, type KittyMood } from '../../../ui/Kitty';
import { useJourney } from '../JourneyProvider';
import { useStage } from '../stage';
import { Eyebrow, FadeIn, Section, Title } from './Section';

const EASE = [0.22, 1, 0.36, 1] as const;

/** How the little cat reacts to each kind of note. */
const REACTION: Record<NoteKind, KittyMood> = {
    sweet: 'happy',
    roast: 'laugh',
    flirty: 'shy',
    cheer: 'wave',
};

/** The jar: tap it (or the button) and a folded note comes out and opens up. */
export function JarSection() {
    const { jar: copy } = useContent();
    const { state } = useJourney();
    const { jarPull, pullFromJar } = useStage();

    return (
        <Section id="jar">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="jar-title">{copy.title}</Title>
            <FadeIn delay={0.2}>
                <p className="mt-5 text-lg text-mist">{copy.body}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Button size="lg" onClick={pullFromJar}>
                        {jarPull ? copy.again : copy.pull}
                    </Button>
                    <p className="text-sm text-mist tabular-nums" aria-live="polite">
                        {fillTemplate(copy.counter, { count: String(state.notes) })}
                    </p>
                </div>
            </FadeIn>

            <div aria-live="polite" className="mt-7 min-h-[clamp(10rem,24svh,13rem)]">
                <AnimatePresence mode="wait">
                    {jarPull && (
                        <UnfoldingNote
                            key={jarPull.count}
                            text={jarPull.note.text}
                            kind={jarPull.note.kind}
                            tilt={jarPull.count % 2 ? -1.6 : 1.4}
                        />
                    )}
                </AnimatePresence>
            </div>
        </Section>
    );
}

/**
 * A paper note folded in half: it pops up out of the jar, then its lower half
 * swings down and open, and a cat sticker reacts to what it says. The paper is
 * drawn twice (top half, and the lower half that swings) so the text really
 * unfolds with it; screen readers get the text once.
 */
function UnfoldingNote({ text, kind, tilt }: { text: string; kind: NoteKind; tilt: number }) {
    return (
        <m.figure
            initial={{ opacity: 0, y: 90, scale: 0.55, rotate: -10 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: tilt }}
            exit={{ opacity: 0, y: -24, rotate: tilt * 3, transition: { duration: 0.25 } }}
            transition={{ type: 'spring', stiffness: 160, damping: 17 }}
            className="relative max-w-md [perspective:1100px]"
        >
            <blockquote className="sr-only">{text}</blockquote>
            <div aria-hidden className="relative">
                <NoteFace text={text} className="[clip-path:inset(0_0_50%_0)]" />
                <m.div
                    className="absolute inset-0 [backface-visibility:hidden] [clip-path:inset(50%_0_0_0)]"
                    initial={{ rotateX: -180 }}
                    animate={{ rotateX: 0 }}
                    transition={{ delay: 0.4, duration: 0.9, ease: EASE }}
                >
                    <NoteFace text={text} />
                    {/* Shade along the fold, fading as the paper flattens. */}
                    <m.div
                        className="absolute inset-x-0 top-1/2 h-1/2 rounded-b-xl bg-gradient-to-b from-black/25 to-transparent"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 0 }}
                        transition={{ delay: 0.9, duration: 0.8 }}
                    />
                </m.div>
                {/* The crease stays faintly visible, like real folded paper. */}
                <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px bg-black/10" />
            </div>
            <m.div
                aria-hidden
                initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
                animate={{ opacity: 1, scale: 1, rotate: 8 }}
                transition={{ delay: 1.15, type: 'spring', stiffness: 260, damping: 14 }}
                className="absolute -right-4 -bottom-6 sm:-right-10"
            >
                <Kitty
                    spot="jar"
                    mood={REACTION[kind]}
                    className="size-[clamp(4rem,10svh,5.5rem)]"
                />
            </m.div>
        </m.figure>
    );
}

function NoteFace({ text, className }: { text: string; className?: string }) {
    return (
        <div className={`rounded-xl paper ${className ?? ''}`}>
            <div className="rounded-xl bg-[repeating-linear-gradient(transparent,transparent_31px,rgb(120_90_60/0.12)_32px)] bg-[length:100%_32px] px-6 pt-5 pr-12 pb-7">
                <p className="font-hand text-[clamp(1.45rem,1.15rem+1.1vw,1.9rem)] leading-[32px]">
                    {text}
                </p>
            </div>
        </div>
    );
}
