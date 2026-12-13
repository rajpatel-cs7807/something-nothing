import { describe, expect, it } from 'vitest';

import { fillTemplate, highlightSubsequence } from './text';

describe('fillTemplate', () => {
    it('fills known placeholders and leaves unknown ones visible', () => {
        expect(fillTemplate('Hi {name}, {mystery}', { name: 'You' })).toBe('Hi You, {mystery}');
    });
});

describe('highlightSubsequence', () => {
    const highlighted = (parts: ReturnType<typeof highlightSubsequence>) =>
        parts
            ?.filter((p) => p.highlighted)
            .map((p) => p.text)
            .join('');

    it('highlights the letters of the word in order', () => {
        const parts = highlightSubsequence('Ice cream at night', 'cat');
        expect(highlighted(parts)).toBe('cat');
    });

    it('is case-insensitive but keeps the original casing', () => {
        expect(highlighted(highlightSubsequence('Cool Air Today', 'cat'))).toBe('CAT');
    });

    it('preserves the full sentence', () => {
        const sentence = 'The page is on your side.';
        const parts = highlightSubsequence(sentence, 'pony');
        expect(parts?.map((p) => p.text).join('')).toBe(sentence);
    });

    it('returns null when the word cannot be found in order', () => {
        expect(highlightSubsequence('abc', 'cba')).toBeNull();
    });
});
