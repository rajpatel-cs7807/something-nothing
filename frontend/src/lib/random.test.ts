import { describe, expect, it } from 'vitest';

import { currentCard, drawCard, shuffled, shuffledAvoidingFirst, type Deck } from './random';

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

describe('drawCard', () => {
    /** Draws `count` cards in a row and returns the item indexes dealt. */
    const deal = (size: number, count: number, random?: () => number) => {
        let deck: Deck | null = null;
        const dealt: number[] = [];
        for (let i = 0; i < count; i++) {
            deck = drawCard(deck, size, random);
            dealt.push(currentCard(deck));
        }
        return dealt;
    };

    it('deals every item once before any repeats', () => {
        const dealt = deal(5, 5);
        expect([...dealt].sort()).toEqual([0, 1, 2, 3, 4]);
    });

    it('never repeats the last card across a reshuffle', () => {
        for (let run = 0; run < 50; run++) {
            const dealt = deal(3, 30);
            dealt.slice(1).forEach((card, i) => expect(card).not.toBe(dealt[i]));
        }
    });

    it('keeps dealing the only card when there is just one', () => {
        expect(deal(1, 3)).toEqual([0, 0, 0]);
    });

    it('starts over when the number of items changes', () => {
        const deck = drawCard(drawCard(null, 4), 4);
        const fresh = drawCard(deck, 2);
        expect(fresh.position).toBe(0);
        expect(fresh.order).toHaveLength(2);
    });
});
