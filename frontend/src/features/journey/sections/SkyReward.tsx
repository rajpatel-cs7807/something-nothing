import { AnimatePresence, m } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { downloadBlob } from '../../../lib/download';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { Kitty } from '../../../ui/Kitty';
import { MIN_STARS } from '../journeyState';
import { traitsFor } from '../sky';
import { useStage } from '../stage';

/** "Kind, funny and a little dramatic". */
function listOf(words: readonly string[], and: string): string {
    const lower = words.map((word) => word.charAt(0).toLowerCase() + word.slice(1));
    if (lower.length <= 1) return lower.join('');
    return `${lower.slice(0, -1).join(', ')} ${and} ${lower.at(-1)}`;
}

/**
 * What the sky game is for. Once she has caught a few stars she can ask what
 * they say: the stars gather into a heart in the 3D sky, and a card flips open
 * with a reading made from her stars, a rank, a secret line and a treat coupon
 * she can keep.
 */
export function SkyReward({ caught }: { caught: number }) {
    const { sky, meta } = useContent();
    const copy = sky.reward;
    const { revealSky } = useStage();
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const ready = caught >= MIN_STARS;

    const rank = copy.ranks[caught < 6 ? 0 : caught < 10 ? 1 : 2]!;
    const reading = fillTemplate(copy.reading, {
        traits: listOf(traitsFor(sky.traits, caught), copy.and),
    });

    const ask = () => {
        revealSky();
        setOpen(true);
    };

    const saveCoupon = async () => {
        setSaving(true);
        try {
            const { renderCoupon } = await import('../keepsakes/coupon');
            const blob = await renderCoupon({ ...copy.coupon, name: meta.recipientName });
            downloadBlob(blob, 'treat-coupon.png');
            track('keepsake', 'saved the treat coupon');
        } catch (error) {
            console.error('Coupon failed', error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mt-5">
            <div className="flex flex-wrap items-center gap-3">
                <m.span
                    className="inline-block"
                    animate={ready && !open ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                    transition={{ duration: 1.4, repeat: ready && !open ? Infinity : 0 }}
                >
                    <Button variant="secondary" disabled={!ready} onClick={ask}>
                        {copy.ask}
                    </Button>
                </m.span>
                {!ready && (
                    <span className="text-sm text-mist">
                        {fillTemplate(copy.locked, { min: String(MIN_STARS) })}
                    </span>
                )}
            </div>

            <AnimatePresence>
                {open && ready && (
                    <m.div
                        key={caught}
                        role="status"
                        initial={{ opacity: 0, rotateX: -70, y: 30 }}
                        animate={{ opacity: 1, rotateX: 0, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ type: 'spring', stiffness: 140, damping: 16, delay: 0.6 }}
                        style={{ transformPerspective: 900, transformOrigin: 'top center' }}
                        className="relative mt-5 max-w-xl overflow-hidden rounded-[1.75rem] border border-marigold/30 bg-dusk/85 p-[clamp(1.1rem,3vw,1.75rem)] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] backdrop-blur"
                    >
                        <div className="flex items-start gap-3">
                            <div className="min-w-0 flex-1">
                                <p className="font-hand text-3xl leading-tight text-cream">
                                    {copy.title}
                                </p>
                                <Line delay={0.9}>
                                    <p className="mt-2 text-cream/90">{reading}</p>
                                </Line>
                            </div>
                            <Kitty
                                spot="sky"
                                pose="reward"
                                mood="happy"
                                className="size-[clamp(4rem,10svh,5.5rem)] shrink-0"
                            />
                        </div>

                        <Line delay={1.2}>
                            <p className="mt-3 text-xs font-bold tracking-[0.2em] text-marigold uppercase">
                                {copy.rankLabel}
                            </p>
                            <m.p
                                initial={{ scale: 0.6, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                    delay: 1.35,
                                    type: 'spring',
                                    stiffness: 300,
                                    damping: 12,
                                }}
                                className="mt-1 inline-block rounded-full bg-marigold px-4 py-1 font-display text-lg font-bold text-night"
                            >
                                {rank}
                            </m.p>
                        </Line>

                        <Line delay={1.6}>
                            <p className="mt-4 text-sm text-mist">{copy.secretLabel}</p>
                            <p className="mt-1 font-hand text-2xl leading-snug text-cream">
                                {copy.secret}
                            </p>
                        </Line>

                        {/* The coupon: a little ticket with bites out of its sides. */}
                        <m.div
                            initial={{ opacity: 0, y: 24, rotate: -4 }}
                            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
                            transition={{ delay: 2.1, type: 'spring', stiffness: 160, damping: 14 }}
                            className="relative mt-5 rounded-2xl border-2 border-dashed border-marigold/60 bg-[linear-gradient(120deg,color-mix(in_oklab,var(--color-rose)_22%,transparent),color-mix(in_oklab,var(--color-marigold)_18%,transparent))] px-6 py-4"
                        >
                            <span
                                aria-hidden
                                className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-dusk"
                            />
                            <span
                                aria-hidden
                                className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-dusk"
                            />
                            <p className="text-[0.7rem] font-bold tracking-[0.2em] text-rose uppercase">
                                {copy.coupon.label}
                            </p>
                            <p className="mt-1 font-display text-2xl font-bold text-cream">
                                {copy.coupon.title}
                            </p>
                            <p className="mt-1 text-sm text-cream/90">{copy.coupon.body}</p>
                            <p className="mt-1 font-serif text-xs text-mist italic">
                                {copy.coupon.fine}
                            </p>
                            <Button
                                variant="quiet"
                                className="mt-2"
                                disabled={saving}
                                onClick={saveCoupon}
                            >
                                {copy.coupon.save}
                            </Button>
                        </m.div>
                    </m.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function Line({ delay, children }: { delay: number; children: ReactNode }) {
    return (
        <m.div
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay, duration: 0.6 }}
        >
            {children}
        </m.div>
    );
}
