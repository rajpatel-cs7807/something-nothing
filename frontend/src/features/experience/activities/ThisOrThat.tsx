import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';
import { ChoiceButton, Or } from './ChoiceButton';
import { thisOrThatVerdict } from './scoring';

type Side = 'a' | 'b';

/**
 * "This or that": quick pairs, one at a time, then a summary of the picks.
 *
 * The two buttons stay the same elements from round to round (only their
 * labels animate), so keyboard focus stays put while playing quickly.
 */
export function ThisOrThat() {
    const game = useContent().fun.thisOrThat;
    const [picks, setPicks] = useState<Side[]>([]);
    const round = picks.length;
    const pair = game.pairs[round];
    const done = !pair;
    const summaryRef = useFocusOn<HTMLHeadingElement>(done);
    const firstChoiceRef = useFocusOn<HTMLButtonElement>(done);

    if (!pair) {
        const chosen = picks.map((side, i) => game.pairs[i]![side]);
        const verdict = thisOrThatVerdict(chosen.map((option) => option.lean));
        return (
            <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <h4 ref={summaryRef} tabIndex={-1} className="font-semibold">
                    {game.summaryTitle}
                </h4>
                <ul className="mt-4 flex flex-wrap gap-2">
                    {chosen.map((option, i) => (
                        <li
                            key={game.pairs[i]!.id}
                            className="rounded-full bg-lavender/30 px-4 py-1.5 text-sm"
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
                <p className="mt-6 max-w-xl font-display text-2xl text-balance">
                    {game.verdicts[verdict]}
                </p>
                <Button className="mt-6" onClick={() => setPicks([])}>
                    {game.replay}
                </Button>
            </m.div>
        );
    }

    const choose = (side: Side) => setPicks((current) => [...current, side]);
    const label = (text: string) => (
        <AnimatePresence mode="wait" initial={false}>
            <m.span
                key={pair.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
            >
                {text}
            </m.span>
        </AnimatePresence>
    );

    return (
        <div>
            <p className="text-sm font-semibold text-ink-soft" aria-live="polite">
                {fillTemplate(game.progress, {
                    n: String(round + 1),
                    total: String(game.pairs.length),
                })}
                {/* Announces the new pair, since the focused button's label changes silently. */}
                <span className="sr-only">{`: ${pair.a.label} ${game.or} ${pair.b.label}`}</span>
            </p>
            {/* Progress ticks, one per pair. */}
            <div aria-hidden className="mt-3 flex gap-1">
                {game.pairs.map((p, i) => (
                    <span
                        key={p.id}
                        className={
                            'h-1 flex-1 rounded-full transition-colors duration-300 ' +
                            (i < round ? 'bg-lavender-deep' : 'bg-ink/10')
                        }
                    />
                ))}
            </div>
            <div className="mt-5 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <ChoiceButton ref={firstChoiceRef} onClick={() => choose('a')}>
                    {label(pair.a.label)}
                </ChoiceButton>
                <Or>{game.or}</Or>
                <ChoiceButton onClick={() => choose('b')}>{label(pair.b.label)}</ChoiceButton>
            </div>
        </div>
    );
}
