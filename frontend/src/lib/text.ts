/** Replaces `{key}` placeholders: `fillTemplate('Hello, {name}.', { name: 'A' })`. */
export function fillTemplate(template: string, values: Record<string, string>): string {
    return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

export interface TextPart {
    text: string;
    highlighted: boolean;
}

/**
 * Splits `sentence` so that the letters of `word` are highlighted, in order,
 * at their earliest positions (case-insensitive). Used for the entry-screen clue.
 * Returns null if the sentence doesn't contain the word as a subsequence,
 * which a test checks so the clue can never silently break.
 */
export function highlightSubsequence(sentence: string, word: string): TextPart[] | null {
    const target = word.toLowerCase();
    const parts: TextPart[] = [];
    let next = 0;

    for (const char of sentence) {
        const isMatch = next < target.length && char.toLowerCase() === target[next];
        if (isMatch) next++;

        const last = parts.at(-1);
        // Plain text merges into one run; each highlighted letter stands alone.
        if (last && !isMatch && !last.highlighted) {
            last.text += char;
        } else {
            parts.push({ text: char, highlighted: isMatch });
        }
    }

    return next === target.length ? parts : null;
}
