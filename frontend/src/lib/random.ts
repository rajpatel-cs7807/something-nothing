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
