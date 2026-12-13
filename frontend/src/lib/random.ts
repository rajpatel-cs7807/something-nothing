/** A source of numbers in [0, 1). Injectable so tests can be deterministic. */
export type Random = () => number;

/** Returns a shuffled copy (Fisher–Yates). The input is not modified. */
export function shuffled<T>(items: readonly T[], random: Random = Math.random): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
}

/**
 * Shuffles, but never lets the item that is currently showing come up first,
 * so pressing "Shuffle" always visibly changes something.
 */
export function shuffledAvoidingFirst<T>(
    items: readonly T[],
    current: T,
    random: Random = Math.random,
): T[] {
    const result = shuffled(items, random);
    if (result.length > 1 && result[0] === current) {
        [result[0], result[1]] = [result[1]!, result[0]!];
    }
    return result;
}

/**
 * A shuffled deck of item indexes, dealt one at a time. Every item comes up
 * once before any repeats, and a fresh shuffle never starts with the card
 * that was just showing.
 */
export interface Deck {
    order: number[];
    /** Index into `order` of the card currently showing. */
    position: number;
}

/** The item index currently showing. */
export const currentCard = (deck: Deck) => deck.order[deck.position]!;

/**
 * Deals the next card. Starts a new deck when there is none yet, when every
 * card has been dealt, or when the number of items has changed.
 */
export function drawCard(deck: Deck | null, size: number, random: Random = Math.random): Deck {
    if (deck && deck.order.length === size && deck.position < size - 1) {
        return { order: deck.order, position: deck.position + 1 };
    }
    const indexes = Array.from({ length: size }, (_, i) => i);
    const previous = deck && deck.order.length === size ? currentCard(deck) : -1;
    return { order: shuffledAvoidingFirst(indexes, previous, random), position: 0 };
}
