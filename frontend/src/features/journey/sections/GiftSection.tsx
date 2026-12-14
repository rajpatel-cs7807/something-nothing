import { AnimatePresence, m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { Button } from '../../../ui/Button';
import { GIFT_PHASES } from '../giftPhases';
import { useStage } from '../stage';
import { useWorldMode } from '../worldMode';
import { Eyebrow, Section, Title } from './Section';

/** The mystery gift: three steps, then the reveal that the box was never the point. */
export function GiftSection() {
    const { gift: copy, meta } = useContent();
    const { giftPhase, advanceGift, rewrapGift } = useStage();
    const mode = useWorldMode();
    const step = copy.steps[GIFT_PHASES.indexOf(giftPhase)];

    return (
        <Section id="gift">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="gift-title">{copy.title}</Title>

            <div aria-live="polite" className="mt-8 min-h-56">
                <AnimatePresence mode="wait">
                    {step ? (
                        <m.div
                            key={giftPhase}
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -14 }}
                            transition={{ duration: 0.35 }}
                        >
                            <p className="font-serif text-2xl text-cream italic">{step.prompt}</p>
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
                        </m.div>
                    ) : (
                        <m.div
                            key="reveal"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.6, delay: 0.9 }}
                        >
                            <p className="font-display text-title font-bold">{copy.reveal.title}</p>
                            {mode === 'flat' && (
                                <p className="mt-4 font-display text-[clamp(3rem,12vw,7rem)] leading-none font-extrabold text-marigold">
                                    {meta.recipientName}
                                </p>
                            )}
                            <div className="mt-5 grid gap-2 text-lg text-mist">
                                {copy.reveal.lines.map((line, i) => (
                                    <m.p
                                        key={line}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, delay: 1.4 + i * 0.6 }}
                                        className={i === 1 ? 'text-cream' : undefined}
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
