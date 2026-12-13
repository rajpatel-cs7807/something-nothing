import { m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../content/ContentProvider';
import { cx } from '../../lib/cx';
import { fillTemplate } from '../../lib/text';
import { useFocusOn } from '../../lib/useFocusOn';
import { Button } from '../../ui/Button';

/** Picks a message at random, avoiding the one just shown. */
function pickMessage(messages: readonly string[], last: string | null): string {
    const options = messages.length > 1 ? messages.filter((m) => m !== last) : messages;
    return options[Math.floor(Math.random() * options.length)]!;
}

/**
 * The final challenge: a few multiple-choice questions about things shown on
 * the site. It's a victory lap, not an exam:
 * - wrong answers are crossed out and she can try again
 * - each question has a hint and can be skipped
 * - the whole challenge can be skipped
 * - only first-try answers count towards the score, and every score gets the certificate
 */
export function Challenge({ onDone }: { onDone: () => void }) {
    const copy = useContent().finale.challenge;
    const [index, setIndex] = useState(0);
    const [wrong, setWrong] = useState<number[]>([]);
    const [solved, setSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [score, setScore] = useState(0);

    const question = copy.questions[index];
    const total = copy.questions.length;
    const headingRef = useFocusOn<HTMLHeadingElement>(index);
    const nextRef = useFocusOn<HTMLButtonElement>(solved);
    // The hint button disappears once pressed, so focus moves to the hint itself.
    const hintRef = useFocusOn<HTMLParagraphElement>(showHint);

    const goNext = () => {
        setIndex((i) => i + 1);
        setWrong([]);
        setSolved(false);
        setShowHint(false);
        setFeedback(null);
    };

    const choose = (option: number) => {
        if (!question || solved) return;
        if (option === question.answer) {
            setSolved(true);
            if (wrong.length === 0) setScore((s) => s + 1);
            setFeedback(pickMessage(copy.correct, feedback));
        } else {
            setWrong((current) => [...current, option]);
            setFeedback(pickMessage(copy.wrong, feedback));
        }
    };

    if (!question) {
        const template = score === total ? copy.results.perfect : copy.results.other;
        return (
            <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <h2
                    ref={headingRef}
                    tabIndex={-1}
                    className="font-display text-3xl text-balance sm:text-4xl"
                >
                    {fillTemplate(template, { score: String(score), total: String(total) })}
                </h2>
                <Button className="mt-8" size="lg" onClick={onDone}>
                    {copy.continue} <span aria-hidden>→</span>
                </Button>
            </m.div>
        );
    }

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm font-semibold text-ink-soft">
                    {fillTemplate(copy.progress, { n: String(index + 1), total: String(total) })}
                </p>
                <Button variant="quiet" onClick={onDone}>
                    {copy.skipAll}
                </Button>
            </div>

            <m.div
                key={question.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-6"
            >
                <h2
                    ref={headingRef}
                    tabIndex={-1}
                    className="font-display text-3xl text-balance sm:text-4xl"
                >
                    {question.prompt}
                </h2>

                <div
                    role="group"
                    aria-label={question.prompt}
                    className="mt-8 grid gap-3 sm:grid-cols-2"
                >
                    {question.options.map((option, i) => {
                        const isWrong = wrong.includes(i);
                        const isRight = solved && i === question.answer;
                        return (
                            <button
                                key={option}
                                type="button"
                                disabled={isWrong || (solved && !isRight)}
                                aria-pressed={isRight || undefined}
                                onClick={() => choose(i)}
                                className={cx(
                                    'flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-5 py-3 text-left font-semibold',
                                    'transition-[background-color,border-color,color,opacity,transform] duration-200 ease-soft',
                                    isRight
                                        ? 'border-berry bg-berry text-ivory'
                                        : isWrong
                                          ? 'border-ink/10 bg-transparent text-ink-soft line-through opacity-60'
                                          : 'border-ink/10 bg-ivory shadow-paper hover:-translate-y-0.5 hover:border-berry/40 active:scale-[0.98] disabled:opacity-50',
                                )}
                            >
                                {option}
                                {isRight && <span aria-hidden>✓</span>}
                                {isWrong && <span aria-hidden>✗</span>}
                            </button>
                        );
                    })}
                </div>

                <p aria-live="polite" className="mt-6 min-h-7 text-lg text-berry-deep">
                    {feedback}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    {solved ? (
                        <Button ref={nextRef} onClick={goNext}>
                            {index + 1 < total ? copy.next : copy.finish}
                        </Button>
                    ) : (
                        <>
                            {!showHint && (
                                <Button variant="secondary" onClick={() => setShowHint(true)}>
                                    {copy.hint}
                                </Button>
                            )}
                            <Button variant="quiet" onClick={goNext}>
                                {copy.skipQuestion}
                            </Button>
                        </>
                    )}
                </div>
                {showHint && !solved && (
                    <p
                        ref={hintRef}
                        tabIndex={-1}
                        className="mt-4 max-w-xl rounded-2xl bg-lavender/25 px-5 py-3 text-ink"
                    >
                        <span aria-hidden className="mr-2 text-lavender-deep">
                            ✦
                        </span>
                        {question.hint}
                    </p>
                )}
            </m.div>
        </div>
    );
}
