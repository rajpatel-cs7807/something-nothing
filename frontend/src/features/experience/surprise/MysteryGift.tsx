import { m } from 'motion/react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';

/** The side the gift tag is printed on: front, right, back, left. */
const TAG_FACE = 2;
/** Minimum sideways drag, in pixels, that counts as a turn. */
const DRAG_THRESHOLD = 30;
/** Half the box's edge; faces are pushed out by this much. */
const HALF = '7rem';

/** Which face (0–3) is towards the viewer after `turns` quarter turns. */
const faceAfter = (turns: number) => ((turns % 4) + 4) % 4;

/**
 * The mystery gift: a CSS 3D box to turn around until the gift tag shows,
 * then open.
 *
 * - The box is pure CSS 3D (no WebGL), so the text on it stays sharp. It turns with
 *   the buttons, the arrow keys (while a turn button has focus), or a sideways drag or swipe.
 * - Hints come one at a time. After the last one there's a plain "open it" button,
 *   so nobody gets stuck, and no private knowledge is needed.
 * - The box itself is decorative (`aria-hidden`); a live region reads out the side
 *   that's showing.
 */
export function MysteryGift() {
    const gift = useContent().surprise.mystery;
    const [turns, setTurns] = useState(0);
    const [found, setFound] = useState(false);
    const [hintsShown, setHintsShown] = useState(0);
    const [open, setOpen] = useState(false);
    /** Counts re-wraps, so focus can return to the box after each one. */
    const [wraps, setWraps] = useState(0);
    const dragStart = useRef<number | null>(null);
    const voucherRef = useFocusOn<HTMLHeadingElement>(open);
    const turnLeftRef = useFocusOn<HTMLButtonElement>(wraps);

    const face = faceAfter(turns);

    const turn = (by: 1 | -1) => {
        const next = turns + by;
        setTurns(next);
        if (faceAfter(next) === TAG_FACE) setFound(true);
    };
    // Turning left brings the box's right side into view, and vice versa.
    const turnLeft = () => turn(1);
    const turnRight = () => turn(-1);

    const rewrap = () => {
        setOpen(false);
        setTurns(0);
        setFound(false);
        setHintsShown(0);
        setWraps((n) => n + 1);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (open) return;
        if (event.key === 'ArrowLeft') turnLeft();
        else if (event.key === 'ArrowRight') turnRight();
        else return;
        event.preventDefault();
    };

    const onPointerDown = (event: PointerEvent) => {
        dragStart.current = event.clientX;
    };
    const onPointerUp = (event: PointerEvent) => {
        if (dragStart.current === null || open) return;
        const dx = event.clientX - dragStart.current;
        dragStart.current = null;
        if (dx > DRAG_THRESHOLD) turnRight();
        else if (dx < -DRAG_THRESHOLD) turnLeft();
    };

    const allHintsShown = hintsShown >= gift.hints.length;

    return (
        <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr]">
            {/* The stage: decorative, but it can be dragged or swiped to turn the box. */}
            <div
                aria-hidden
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                    dragStart.current = null;
                }}
                className="mx-auto grid size-72 cursor-grab touch-pan-y place-items-center rounded-3xl select-none active:cursor-grabbing"
                style={{ perspective: '900px' }}
            >
                <div
                    aria-hidden
                    style={{ transformStyle: 'preserve-3d', transform: 'rotateX(-16deg)' }}
                >
                    <m.div
                        className="relative size-56"
                        style={{ transformStyle: 'preserve-3d' }}
                        animate={{ rotateY: turns * -90 }}
                        transition={{ type: 'spring', stiffness: 140, damping: 18 }}
                    >
                        {gift.faces.map((text, i) => (
                            <BoxSide key={i} index={i} text={text} isTag={i === TAG_FACE} />
                        ))}
                        <m.div
                            className="absolute inset-0"
                            style={{ transformStyle: 'preserve-3d' }}
                            // Lifts and tilts rather than fading: opacity would flatten the lid's 3D.
                            animate={open ? { y: -120, rotateZ: -12 } : { y: 0, rotateZ: 0 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <Lid />
                        </m.div>
                    </m.div>
                </div>
            </div>

            <div>
                <p aria-live="polite" className="sr-only">
                    {open ? '' : fillTemplate(gift.facing, { side: gift.faces[face]! })}
                </p>

                {/* No exit animations here: the voucher must exist at once to take focus. */}
                {open ? (
                    <m.div
                        key="voucher"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.25, duration: 0.45 }}
                    >
                        <div className="relative max-w-md rotate-[-1deg] rounded-2xl border-2 border-dashed border-berry/40 bg-ivory p-6 shadow-lift">
                            <p className="text-xs font-semibold tracking-[0.3em] text-berry uppercase">
                                {gift.opened.eyebrow}
                            </p>
                            <h4
                                ref={voucherRef}
                                tabIndex={-1}
                                className="mt-2 font-display text-3xl text-balance"
                            >
                                {gift.opened.title}
                            </h4>
                            <p className="mt-3 text-ink-soft">{gift.opened.body}</p>
                            <p className="mt-4 text-sm font-semibold text-berry">
                                {gift.opened.note}
                            </p>
                        </div>
                        <Button variant="quiet" className="mt-6" onClick={rewrap}>
                            {gift.rewrap}
                        </Button>
                    </m.div>
                ) : (
                    <div key="puzzle">
                        <div className="flex flex-wrap gap-3">
                            <Button
                                ref={turnLeftRef}
                                variant="secondary"
                                onClick={turnLeft}
                                onKeyDown={onKeyDown}
                            >
                                <span aria-hidden>←</span> {gift.turnLeft}
                            </Button>
                            <Button variant="secondary" onClick={turnRight} onKeyDown={onKeyDown}>
                                {gift.turnRight} <span aria-hidden>→</span>
                            </Button>
                        </div>

                        {found && (
                            <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                                <Button className="mt-4" size="lg" onClick={() => setOpen(true)}>
                                    {gift.pull}
                                </Button>
                            </m.div>
                        )}

                        <div className="mt-8">
                            {hintsShown > 0 && (
                                <ol className="mb-4 grid gap-2 text-ink-soft">
                                    {gift.hints.slice(0, hintsShown).map((hint) => (
                                        <li key={hint} className="flex gap-2">
                                            <span aria-hidden className="text-berry">
                                                ✦
                                            </span>
                                            {hint}
                                        </li>
                                    ))}
                                </ol>
                            )}
                            {allHintsShown ? (
                                !found && (
                                    <Button variant="quiet" onClick={() => setOpen(true)}>
                                        {gift.openAnyway}
                                    </Button>
                                )
                            ) : (
                                <Button variant="quiet" onClick={() => setHintsShown((n) => n + 1)}>
                                    {hintsShown === 0 ? gift.hint : gift.moreHint}
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/** One side of the box: wrapping paper, a ribbon, and a little label. */
function BoxSide({ index, text, isTag }: { index: number; text: string; isTag: boolean }) {
    return (
        <div
            className="absolute inset-0 grid place-items-center overflow-hidden rounded-md bg-[linear-gradient(135deg,var(--color-blush),var(--color-rose))] ring-1 ring-ink/10"
            style={{
                transform: `rotateY(${index * 90}deg) translateZ(${HALF})`,
                backfaceVisibility: 'hidden',
            }}
        >
            {/* Ribbon. */}
            <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-berry/85" />
            <span
                className={
                    'relative mx-6 max-w-[11rem] rounded-sm px-3 py-2 text-center text-sm leading-snug shadow-paper ' +
                    (isTag
                        ? 'rotate-[-4deg] bg-ivory font-display text-base text-berry italic'
                        : 'bg-ivory/90 text-ink')
                }
            >
                {text}
            </span>
        </div>
    );
}

/** The lid, seen from slightly above, with a bow. */
function Lid() {
    return (
        <div
            className="absolute inset-0 rounded-md bg-[linear-gradient(135deg,var(--color-rose),var(--color-rose-deep))]"
            style={{ transform: `rotateX(90deg) translateZ(${HALF})` }}
        >
            <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-berry" />
            <span className="absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 bg-berry" />
            <span className="absolute top-1/2 left-1/2 size-12 -translate-1/2 rounded-full border-[6px] border-berry-deep bg-berry" />
        </div>
    );
}
