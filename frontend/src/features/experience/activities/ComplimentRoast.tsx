import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { currentCard, drawCard, type Deck } from '../../../lib/random';
import { Button } from '../../../ui/Button';

type Mode = 'compliment' | 'roast';
const MODES: Mode[] = ['compliment', 'roast'];

/**
 * Compliment or gentle roast: pick a mode, then reveal one at a time.
 * Each mode keeps its own shuffled deck, so switching back and forth
 * doesn't lose your place or cause repeats.
 */
export function ComplimentRoast() {
    const game = useContent().fun.complimentRoast;
    const [mode, setMode] = useState<Mode>('compliment');
    const [decks, setDecks] = useState<Record<Mode, Deck | null>>({
        compliment: null,
        roast: null,
    });

    const lines = mode === 'compliment' ? game.compliments : game.roasts;
    const deck = decks[mode];
    const line = deck ? lines[currentCard(deck)] : undefined;

    const reveal = () =>
        setDecks((current) => ({ ...current, [mode]: drawCard(current[mode], lines.length) }));

    return (
        <div>
            <fieldset>
                <legend className="font-semibold">{game.modeLabel}</legend>
                <div className="mt-3 inline-flex rounded-full border border-ink/10 bg-cream p-1">
                    {MODES.map((value) => (
                        <label
                            key={value}
                            className={cx(
                                'cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors duration-200',
                                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-berry',
                                mode === value ? 'bg-berry text-ivory' : 'text-ink hover:bg-ivory',
                            )}
                        >
                            <input
                                type="radio"
                                name="compliment-roast-mode"
                                value={value}
                                checked={mode === value}
                                onChange={() => setMode(value)}
                                className="sr-only"
                            />
                            {value === 'compliment' ? game.compliment : game.roast}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div aria-live="polite" className="mt-6 min-h-32">
                <AnimatePresence mode="wait" initial={false}>
                    {line && (
                        <m.figure
                            key={`${mode}-${line}`}
                            initial={{ opacity: 0, y: 14, rotate: mode === 'roast' ? 1 : -1 }}
                            animate={{ opacity: 1, y: 0, rotate: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.28 }}
                            className={cx(
                                'max-w-xl rounded-3xl px-6 py-5',
                                mode === 'compliment' ? 'bg-blush/60' : 'bg-lavender/30',
                            )}
                        >
                            <blockquote className="font-display text-xl text-balance">
                                {line}
                            </blockquote>
                            {mode === 'roast' && (
                                <figcaption className="mt-3 text-xs text-ink-soft">
                                    {game.roastNote}
                                </figcaption>
                            )}
                        </m.figure>
                    )}
                </AnimatePresence>
            </div>

            <Button className="mt-4" onClick={reveal}>
                {line ? game.another : game.reveal}
            </Button>
        </div>
    );
}
