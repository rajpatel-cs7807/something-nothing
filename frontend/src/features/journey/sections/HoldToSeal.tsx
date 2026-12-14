import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { cx } from '../../../lib/cx';
import { useStage } from '../stage';

const HOLD_MS = 1600;
const RING = 2 * Math.PI * 46;

/**
 * Press and hold to seal. Holding fills the ring (and lowers the 3D stamp);
 * letting go early lets it ease back. Keyboard users hold Space or Enter the
 * same way. Progress is written to `sealPress` so the 3D world can follow it.
 */
export function HoldToSeal({
    label,
    holdingLabel,
    onSealed,
}: {
    label: string;
    holdingLabel: string;
    onSealed: () => void;
}) {
    const { sealPress } = useStage();
    const [holding, setHolding] = useState(false);
    const [progress, setProgress] = useState(0);
    const frame = useRef(0);
    const done = useRef(false);
    const onSealedRef = useRef(onSealed);

    useEffect(() => {
        onSealedRef.current = onSealed;
    }, [onSealed]);

    useEffect(() => {
        let last = performance.now();
        const tick = (now: number) => {
            const step = (now - last) / HOLD_MS;
            last = now;
            const next = Math.min(
                1,
                Math.max(0, sealPress.current + (holding ? step : -step * 1.5)),
            );
            sealPress.current = next;
            setProgress(next);
            if (next >= 1 && !done.current) {
                done.current = true;
                onSealedRef.current();
                return;
            }
            if (holding || next > 0) frame.current = requestAnimationFrame(tick);
        };
        frame.current = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame.current);
    }, [holding, sealPress]);

    const onKey = (event: KeyboardEvent, down: boolean) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!down || !event.repeat) setHolding(down);
    };

    return (
        <>
            <button
                type="button"
                onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setHolding(true);
                }}
                onPointerUp={() => setHolding(false)}
                onPointerCancel={() => setHolding(false)}
                onKeyDown={(event) => onKey(event, true)}
                onKeyUp={(event) => onKey(event, false)}
                onBlur={() => setHolding(false)}
                onContextMenu={(event) => event.preventDefault()}
                aria-describedby="seal-progress"
                className="group relative grid size-36 touch-none place-items-center rounded-full select-none"
            >
                <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                    <circle
                        cx="50"
                        cy="50"
                        r="46"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-cream/20"
                    />
                    <circle
                        cx="50"
                        cy="50"
                        r="46"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={RING}
                        strokeDashoffset={RING * (1 - progress)}
                        className="text-marigold"
                    />
                </svg>
                <span
                    className={cx(
                        'grid size-28 place-items-center rounded-full bg-[#b3263e] px-3 text-center text-sm leading-tight font-bold text-cream transition-transform duration-200',
                        holding && 'scale-95',
                    )}
                >
                    {holding ? holdingLabel : label}
                </span>
            </button>
            <span id="seal-progress" className="sr-only">
                {Math.round(progress * 100)}%
            </span>
        </>
    );
}
