import { describe, expect, it } from 'vitest';

import { shuffled, shuffledAvoidingFirst } from './random';

/** Deterministic sequence of "random" numbers for repeatable tests. */
const sequence = (...values: number[]) => {
    let i = 0;
    return () => values[i++ % values.length]!;
};

describe('shuffled', () => {
    it('keeps every item exactly once and leaves the input alone', () => {
        const input = [1, 2, 3, 4, 5];
        const result = shuffled(input, sequence(0.9, 0.1, 0.5, 0.3));
        expect([...result].sort()).toEqual(input);
        expect(input).toEqual([1, 2, 3, 4, 5]);
    });

    it('handles empty and single-item lists', () => {
        expect(shuffled([])).toEqual([]);
        expect(shuffled(['only'])).toEqual(['only']);
    });
});

describe('shuffledAvoidingFirst', () => {
    it('never starts with the current item', () => {
        // A random source of 0.999… keeps every item in place, so "a" would come first.
        const result = shuffledAvoidingFirst(['a', 'b', 'c'], 'a', () => 0.999);
        expect(result[0]).not.toBe('a');
        expect([...result].sort()).toEqual(['a', 'b', 'c']);
    });

    it('cannot avoid it with a single item', () => {
        expect(shuffledAvoidingFirst(['a'], 'a')).toEqual(['a']);
    });
});
