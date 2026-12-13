import type { LeanId } from '../../../content/ids';

export type Verdict = LeanId | 'even';

/** This or That: which way the picks leaned overall. A tie is "even". */
export function thisOrThatVerdict(leans: readonly LeanId[]): Verdict {
    const cosy = leans.filter((lean) => lean === 'cosy').length;
    const bold = leans.length - cosy;
    if (cosy === bold) return 'even';
    return cosy > bold ? 'cosy' : 'bold';
}

/**
 * Personality quiz: the archetype with the most answers wins.
 *
 * Ties go to whichever tied archetype was picked most recently, so the
 * result never quietly favours whichever archetype is listed first.
 * Returns `null` if there are no answers.
 */
export function quizResult(answers: readonly string[]): string | null {
    const counts = new Map<string, number>();
    for (const id of answers) counts.set(id, (counts.get(id) ?? 0) + 1);
    const best = Math.max(0, ...counts.values());
    for (let i = answers.length - 1; i >= 0; i--) {
        if (counts.get(answers[i]!) === best) return answers[i]!;
    }
    return null;
}
