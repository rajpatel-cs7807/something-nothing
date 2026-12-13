import { m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';
import { useFocusOn } from '../../../lib/useFocusOn';
import { Button } from '../../../ui/Button';
import { ChoiceButton } from './ChoiceButton';
import { quizResult } from './scoring';

/**
 * A short, clearly fictional "which archetype are you" quiz.
 * Each answer counts towards one archetype; see `quizResult` for scoring.
 */
export function PersonalityQuiz() {
    const quiz = useContent().fun.quiz;
    const [answers, setAnswers] = useState<string[]>([]);
    const question = quiz.questions[answers.length];
    // Focus follows the question (or the result) as the quiz moves on.
    const headingRef = useFocusOn<HTMLHeadingElement>(answers.length);

    const disclaimer = <p className="text-sm text-ink-soft italic">{quiz.disclaimer}</p>;

    if (!question) {
        const id = quizResult(answers);
        const result = quiz.archetypes.find((archetype) => archetype.id === id)!;
        return (
            <m.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl bg-lavender/25 p-6 sm:p-8"
            >
                <p className="text-xs font-semibold tracking-[0.2em] text-lavender-deep uppercase">
                    {quiz.resultEyebrow}
                </p>
                <h4
                    ref={headingRef}
                    tabIndex={-1}
                    className="mt-2 font-display text-4xl text-balance"
                >
                    {result.title}
                </h4>
                <p className="mt-4 max-w-xl text-lg">{result.description}</p>
                <div className="mt-6">{disclaimer}</div>
                <Button className="mt-6" onClick={() => setAnswers([])}>
                    {quiz.retake}
                </Button>
            </m.div>
        );
    }

    const n = answers.length + 1;
    const total = quiz.questions.length;

    return (
        <div>
            {disclaimer}
            <div className="mt-6 flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-ink-soft">
                    {fillTemplate(quiz.progress, { n: String(n), total: String(total) })}
                </p>
                {answers.length > 0 && (
                    <Button variant="quiet" onClick={() => setAnswers((a) => a.slice(0, -1))}>
                        {quiz.back}
                    </Button>
                )}
            </div>
            <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-ink/10">
                <div
                    className="h-full rounded-full bg-lavender-deep transition-[width] duration-300 ease-soft"
                    style={{ width: `${(answers.length / total) * 100}%` }}
                />
            </div>

            {/* Keyed so each question animates in. There's no exit animation, so the new
                heading exists straight away and can take focus. */}
            <m.fieldset
                key={question.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-6"
            >
                <legend className="contents">
                    <h4
                        ref={headingRef}
                        tabIndex={-1}
                        className="font-display text-2xl text-balance"
                    >
                        {question.prompt}
                    </h4>
                </legend>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {question.options.map((option) => (
                        <ChoiceButton
                            key={option.label}
                            onClick={() => setAnswers((a) => [...a, option.archetype])}
                        >
                            {option.label}
                        </ChoiceButton>
                    ))}
                </div>
            </m.fieldset>
        </div>
    );
}
