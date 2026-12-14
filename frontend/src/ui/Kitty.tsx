import { m } from 'motion/react';

import { cx } from '../lib/cx';
import { characterArt, type CharacterSpot } from './characterArt';

export type KittyMood = 'idle' | 'happy' | 'laugh' | 'shy' | 'sad' | 'wave';

const FUR = {
    cream: { fur: '#fff6ea', belly: '#ffffff', ear: '#f6b6c4' },
    grey: { fur: '#9a90a8', belly: '#d9d2e2', ear: '#f2a7b5' },
} as const;

const LINE = '#2b2131';
const BLUSH = '#ff8fa8';

/**
 * The little companion who reacts to what she does. Where a sticker for the spot
 * and mood exists in `assets/characters` it shows that (popping in afresh whenever
 * the expression changes, so she notices); otherwise a small SVG cat that blinks,
 * flicks its tail and changes its face. Purely decorative: hidden from screen
 * readers, and any text it "says" belongs next to it.
 */
export function Kitty({
    mood = 'idle',
    fur = 'cream',
    spot,
    pose,
    className,
}: {
    mood?: KittyMood;
    fur?: keyof typeof FUR;
    /** Where it sits, so a picture in `assets/characters` can take its place. */
    spot?: CharacterSpot;
    /**
     * A moment more specific than the mood (`untie`, `skipped`, `reward`, ...).
     * The picture `<spot>-<pose>` is tried first; the drawn cat ignores it.
     */
    pose?: string;
    className?: string;
}) {
    const art = (pose && characterArt(spot, pose, false)) || characterArt(spot, mood);
    if (art) {
        // Two layers: the outer one does a little idle wiggle now and then, the
        // picture pops in afresh whenever the expression changes.
        return (
            <m.span
                aria-hidden
                className={cx('pointer-events-none inline-block select-none', className)}
                animate={{ rotate: [0, -5, 4, -2, 0], y: [0, -4, 0, -2, 0] }}
                transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    repeatDelay: 2.4,
                    ease: 'easeInOut',
                }}
            >
                <m.img
                    key={art}
                    src={art}
                    alt=""
                    draggable={false}
                    initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 14 }}
                    className="block size-full object-contain drop-shadow-[0_8px_14px_rgb(0_0_0/0.22)]"
                />
            </m.span>
        );
    }

    const colors = FUR[fur];
    const closedEyes = mood === 'happy' || mood === 'laugh' || mood === 'wave';

    return (
        <svg
            aria-hidden
            viewBox="0 0 120 120"
            className={cx(
                'overflow-visible drop-shadow-[0_6px_10px_rgb(0_0_0/0.25)]',
                mood === 'laugh' && 'motion-safe:animate-[wiggle_0.5s_ease-in-out_3]',
                className,
            )}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {/* Tail, behind the body. */}
            <g className="origin-[86px_96px] motion-safe:animate-[tail_2.4s_ease-in-out_infinite]">
                <path d="M86 98 C106 96 112 78 104 66" fill="none" stroke={LINE} strokeWidth="11" />
                <path
                    d="M86 98 C106 96 112 78 104 66"
                    fill="none"
                    stroke={colors.fur}
                    strokeWidth="6.5"
                />
            </g>

            {/* Body and belly. */}
            <ellipse
                cx="60"
                cy="90"
                rx="31"
                ry="24"
                fill={colors.fur}
                stroke={LINE}
                strokeWidth="2.6"
            />
            <ellipse cx="60" cy="95" rx="17" ry="14" fill={colors.belly} opacity="0.9" />

            {/* Ears. */}
            {[-1, 1].map((side) => (
                <g key={side} transform={`translate(${60 + side * 22} 30) scale(${side} 1)`}>
                    <path
                        d="M-12 8 L-4 -16 L12 2 Z"
                        fill={colors.fur}
                        stroke={LINE}
                        strokeWidth="2.6"
                    />
                    <path d="M-6 3 L-3 -8 L5 1 Z" fill={colors.ear} />
                </g>
            ))}

            {/* Head. */}
            <ellipse
                cx="60"
                cy="52"
                rx="36"
                ry="29"
                fill={colors.fur}
                stroke={LINE}
                strokeWidth="2.6"
            />

            {/* Cheeks: always a little pink, very pink when shy. */}
            <ellipse
                cx="36"
                cy="61"
                rx="7"
                ry="4.5"
                fill={BLUSH}
                opacity={mood === 'shy' ? 0.85 : 0.4}
            />
            <ellipse
                cx="84"
                cy="61"
                rx="7"
                ry="4.5"
                fill={BLUSH}
                opacity={mood === 'shy' ? 0.85 : 0.4}
            />

            {/* Eyes. */}
            {closedEyes ? (
                <g fill="none" stroke={LINE} strokeWidth="2.8">
                    <path d="M40 52 Q46 45 52 52" />
                    <path d="M68 52 Q74 45 80 52" />
                </g>
            ) : mood === 'shy' ? (
                <g fill="none" stroke={LINE} strokeWidth="2.8">
                    <path d="M41 51 Q46 56 51 51" />
                    <path d="M69 51 Q74 56 79 51" />
                </g>
            ) : (
                <g className="origin-[60px_52px] motion-safe:animate-[blink_4.5s_infinite]">
                    <ellipse cx="46" cy="51" rx="4.6" ry="5.6" fill={LINE} />
                    <ellipse cx="74" cy="51" rx="4.6" ry="5.6" fill={LINE} />
                    <circle cx="47.6" cy="48.8" r="1.6" fill="#fff" />
                    <circle cx="75.6" cy="48.8" r="1.6" fill="#fff" />
                </g>
            )}
            {mood === 'sad' && (
                <g fill="none" stroke={LINE} strokeWidth="2.2">
                    <path d="M40 41 L50 44" />
                    <path d="M80 41 L70 44" />
                </g>
            )}

            {/* Nose and mouth. */}
            <path
                d="M57.5 58 L62.5 58 L60 61 Z"
                fill={colors.ear}
                stroke={LINE}
                strokeWidth="1.6"
            />
            {mood === 'laugh' ? (
                <path d="M51 64 Q60 76 69 64 Z" fill="#b23a52" stroke={LINE} strokeWidth="2.2" />
            ) : mood === 'sad' ? (
                <path d="M54 68 Q60 63 66 68" fill="none" stroke={LINE} strokeWidth="2.2" />
            ) : (
                <path
                    d="M53 63 Q56.5 67 60 63 Q63.5 67 67 63"
                    fill="none"
                    stroke={LINE}
                    strokeWidth="2.2"
                />
            )}

            {/* Whiskers. */}
            <g stroke={LINE} strokeWidth="1.4" opacity="0.7">
                <path d="M22 56 L33 58" />
                <path d="M22 63 L33 62" />
                <path d="M98 56 L87 58" />
                <path d="M98 63 L87 62" />
            </g>

            {/* Paws: one waves hello when it's that kind of moment. */}
            <ellipse
                cx="46"
                cy="110"
                rx="9"
                ry="6"
                fill={colors.fur}
                stroke={LINE}
                strokeWidth="2.4"
            />
            {mood === 'wave' ? (
                <g className="origin-[82px_88px] motion-safe:animate-[wiggle_0.9s_ease-in-out_infinite]">
                    <ellipse
                        cx="90"
                        cy="74"
                        rx="7.5"
                        ry="9.5"
                        fill={colors.fur}
                        stroke={LINE}
                        strokeWidth="2.4"
                    />
                </g>
            ) : (
                <ellipse
                    cx="74"
                    cy="110"
                    rx="9"
                    ry="6"
                    fill={colors.fur}
                    stroke={LINE}
                    strokeWidth="2.4"
                />
            )}

            {/* A happy little sparkle, or a tear of laughter. */}
            {mood === 'happy' && (
                <path
                    d="M100 26 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z"
                    fill="#ffc857"
                    stroke={LINE}
                    strokeWidth="1.4"
                />
            )}
            {mood === 'laugh' && (
                <path
                    d="M84 48 q4 6 0 9 q-4 -3 0 -9 Z"
                    fill="#8fd3ff"
                    stroke={LINE}
                    strokeWidth="1.2"
                />
            )}
        </svg>
    );
}
