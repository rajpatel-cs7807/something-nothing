import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';
import { ChoiceButton, Or } from './ChoiceButton';

type Side = 'a' | 'b';

/**
 * "Would you rather": one dilemma at a time. Choosing shows a playful
 * response; the choice can still be changed before moving on.
 */
export function WouldYouRather() {
    const game = useContent().fun.wouldYouRather;
    const [index, setIndex] = useState(0);
    const [choice, setChoice] = useState<Side | null>(null);
    const question = game.questions[index];
    const done = !question;
    const finishedRef = useFocusOn<HTMLParagraphElement>(done);
    const firstChoiceRef = useFocusOn<HTMLButtonElement>(done);

    if (!question) {
        return (
            <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <p
                    ref={finishedRef}
                    tabIndex={-1}
                    className="max-w-xl font-display text-2xl text-balance"
                >
                    {game.finished}
                </p>
                <Button
                    className="mt-6"
                    onClick={() => {
                        setIndex(0);
                        setChoice(null);
                    }}
                >
                    {game.restart}
                </Button>
            </m.div>
        );
    }

    const next = () => {
        setIndex((i) => i + 1);
        setChoice(null);
    };
    const label = (text: string) => (
        <AnimatePresence mode="wait" initial={false}>
            <m.span
                key={question.id}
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
                    n: String(index + 1),
                    total: String(game.questions.length),
                })}
                <span className="sr-only">
                    {`: ${question.a.label} ${game.or} ${question.b.label}`}
                </span>
            </p>
            <div className="mt-5 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <ChoiceButton
                    ref={firstChoiceRef}
                    aria-pressed={choice === 'a'}
                    onClick={() => setChoice('a')}
                >
                    {label(question.a.label)}
                </ChoiceButton>
                <Or>{game.or}</Or>
                <ChoiceButton aria-pressed={choice === 'b'} onClick={() => setChoice('b')}>
                    {label(question.b.label)}
                </ChoiceButton>
            </div>

            <div aria-live="polite" className="mt-6 min-h-24">
                <AnimatePresence mode="wait" initial={false}>
                    {choice && (
                        <m.div
                            key={`${question.id}-${choice}`}
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.25 }}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-lavender/30 px-5 py-4"
                        >
                            <p className="max-w-xl">{question[choice].response}</p>
                            <Button variant="secondary" onClick={next}>
                                {game.next}
                            </Button>
                        </m.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
