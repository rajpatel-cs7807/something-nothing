import { AnimatePresence, m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { Button } from '../../../ui/Button';
import { Kitty } from '../../../ui/Kitty';
import { GIFT_PHASES, type GiftPhase } from '../giftPhases';
import { useStage } from '../stage';
import { useWorldMode } from '../worldMode';
import { Eyebrow, Section, Title } from './Section';

/** Which sticker reacts at each step before the box is open. */
const POSES: Record<GiftPhase, string> = {
    closed: 'idle',
    shaken: 'untie',
    untied: 'lid',
    open: 'happy',
};

/** The mystery gift: three steps, then her name, a few words, and flowers growing out of the box. */
export function GiftSection() {
    const { gift: copy, meta } = useContent();
    const { giftPhase, advanceGift, rewrapGift } = useStage();
    const mode = useWorldMode();
    const step = copy.steps[GIFT_PHASES.indexOf(giftPhase)];

    return (
        <Section id="gift">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="gift-title">{copy.title}</Title>

            <div aria-live="polite" className="mt-6 min-h-52">
                <AnimatePresence mode="wait">
                    {step ? (
                        <m.div
                            key={giftPhase}
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -14 }}
                            transition={{ duration: 0.35 }}
                        >
                            <div className="flex items-center gap-4">
                                <p className="min-w-0 flex-1 font-serif text-2xl text-cream italic">
                                    {step.prompt}
                                </p>
                                {/* He reacts at every step: "here, for you", waiting in a box, then "wow". */}
                                <span aria-hidden className="shrink-0">
                                    <span className="block motion-safe:animate-[float_3.5s_ease-in-out_infinite]">
                                        <Kitty
                                            spot="gift"
                                            pose={POSES[giftPhase]}
                                            mood="idle"
                                            className="size-[clamp(4.5rem,11svh,6.5rem)]"
                                        />
                                    </span>
                                </span>
                            </div>
                            {/* Three dots: where she is in shake → untie → open. */}
                            <div className="mt-6 flex items-center gap-5">
                                <Button size="lg" onClick={advanceGift}>
                                    {step.action}
                                </Button>
                                <span aria-hidden className="flex gap-1.5">
                                    {copy.steps.map((_, i) => (
                                        <span
                                            key={i}
                                            className={
                                                i <= GIFT_PHASES.indexOf(giftPhase)
                                                    ? 'size-2 rounded-full bg-marigold'
                                                    : 'size-2 rounded-full bg-cream/20'
                                            }
                                        />
                                    ))}
                                </span>
                            </div>
                            {mode === '3d' && (
                                <m.p
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 1.2 }}
                                    className="mt-4 flex items-center gap-2 text-sm text-mist"
                                >
                                    <span
                                        aria-hidden
                                        className="inline-block motion-safe:animate-[wiggle_1.2s_ease-in-out_infinite]"
                                    >
                                        👆
                                    </span>
                                    {copy.tapHint}
                                </m.p>
                            )}
                        </m.div>
                    ) : (
                        <m.div
                            key="reveal"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.6, delay: 0.9 }}
                        >
                            <div className="flex items-center gap-3">
                                <p className="font-display text-title font-bold">
                                    {copy.reveal.title}
                                </p>
                                <m.span
                                    aria-hidden
                                    className="shrink-0"
                                    initial={{ opacity: 0, scale: 0.3, rotate: -20 }}
                                    animate={{ opacity: 1, scale: 1, rotate: 6 }}
                                    transition={{
                                        delay: 2.4,
                                        type: 'spring',
                                        stiffness: 240,
                                        damping: 12,
                                    }}
                                >
                                    <Kitty
                                        spot="gift"
                                        mood="happy"
                                        className="size-[clamp(5rem,13svh,7.5rem)]"
                                    />
                                </m.span>
                            </div>
                            {mode === 'flat' && (
                                <>
                                    <p className="mt-4 font-display text-[clamp(3rem,12vw,7rem)] leading-none font-extrabold text-marigold">
                                        {meta.recipientName}
                                    </p>
                                    <FlatBouquet />
                                </>
                            )}
                            <div className="mt-5 grid gap-2 text-lg text-mist">
                                {copy.reveal.lines.map((line, i) => (
                                    <m.p
                                        key={line}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, delay: 1.4 + i * 0.6 }}
                                        className={
                                            i === 1 ? 'font-hand text-3xl text-cream' : undefined
                                        }
                                    >
                                        {line}
                                    </m.p>
                                ))}
                            </div>
                            <Button variant="quiet" className="mt-6" onClick={rewrapGift}>
                                {copy.rewrap}
                            </Button>
                        </m.div>
                    )}
                </AnimatePresence>
            </div>
        </Section>
    );
}

/** A small drawn bouquet for when there's no 3D: stems draw themselves, then the flowers pop open. */
function FlatBouquet() {
    const stems = [
        { d: 'M60 118 C58 90 40 70 30 46', x: 30, y: 46, color: 'var(--color-rose)' },
        { d: 'M60 118 C60 86 62 60 60 30', x: 60, y: 30, color: 'var(--color-marigold)' },
        { d: 'M60 118 C64 92 82 72 92 50', x: 92, y: 50, color: 'var(--color-ember)' },
    ];
    return (
        <svg aria-hidden viewBox="0 0 120 125" className="mt-4 h-40 w-auto">
            {stems.map((stem, i) => (
                <g key={i}>
                    <m.path
                        d={stem.d}
                        fill="none"
                        stroke="#6f9a5e"
                        strokeWidth="3"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.2, delay: 1 + i * 0.25 }}
                    />
                    <m.g
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', delay: 2 + i * 0.25 }}
                        style={{ originX: `${stem.x}px`, originY: `${stem.y}px` }}
                    >
                        {Array.from({ length: 6 }, (_, k) => (
                            <ellipse
                                key={k}
                                cx={stem.x}
                                cy={stem.y - 8}
                                rx="5"
                                ry="9"
                                fill={stem.color}
                                transform={`rotate(${k * 60} ${stem.x} ${stem.y})`}
                            />
                        ))}
                        <circle cx={stem.x} cy={stem.y} r="5" fill="#ffd27a" />
                    </m.g>
                </g>
            ))}
        </svg>
    );
}
