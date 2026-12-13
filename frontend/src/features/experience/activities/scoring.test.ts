import { describe, expect, it } from 'vitest';

import { quizResult, thisOrThatVerdict } from './scoring';

describe('thisOrThatVerdict', () => {
    it('follows the majority', () => {
        expect(thisOrThatVerdict(['cosy', 'cosy', 'bold'])).toBe('cosy');
        expect(thisOrThatVerdict(['bold', 'cosy', 'bold'])).toBe('bold');
    });

    it('calls a tie (or no picks) even', () => {
        expect(thisOrThatVerdict(['cosy', 'bold'])).toBe('even');
        expect(thisOrThatVerdict([])).toBe('even');
    });
});

describe('quizResult', () => {
    it('picks the archetype with the most answers', () => {
        expect(quizResult(['a', 'b', 'a', 'c', 'a'])).toBe('a');
    });

    it('breaks a tie in favour of the most recent of the tied answers', () => {
        expect(quizResult(['a', 'b', 'a', 'b'])).toBe('b');
        expect(quizResult(['b', 'a', 'a', 'b', 'c'])).toBe('b');
    });

    it('does not favour whichever archetype is listed first', () => {
        // Every archetype once: the last answer wins, not the first in the list.
        expect(quizResult(['a', 'b', 'c', 'd'])).toBe('d');
    });

    it('returns null without answers', () => {
        expect(quizResult([])).toBeNull();
    });
});
