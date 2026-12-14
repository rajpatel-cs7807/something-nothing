/**
 * Character pictures dropped into `src/assets/characters/` replace the drawn cat.
 * A file is matched by name, most specific first:
 *   `<spot>-<mood>.png`  e.g. `jar-laugh.png`
 *   `<spot>.png`         e.g. `login.png`
 *   `<mood>.png`         e.g. `happy.png`
 * Moods: idle, happy, laugh, shy, sad, wave. PNG, WebP or GIF; transparent
 * backgrounds look best (animated WebP stickers work well).
 */
export type CharacterSpot =
    | 'login'
    | 'disclaimer'
    | 'theme'
    | 'arrival'
    | 'jar'
    | 'sky'
    | 'gift'
    | 'note'
    | 'ceremony'
    | 'voice'
    | 'ending';

const files = import.meta.glob<string>('../assets/characters/*.{png,webp,gif}', {
    eager: true,
    query: '?url',
    import: 'default',
});

const byName = new Map(
    Object.entries(files).map(([path, url]) => [
        path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')).toLowerCase(),
        url,
    ]),
);

/**
 * The picture for a spot and mood. With `fallback` off only the exact
 * `<spot>-<mood>` file counts, so a caller can try a specific pose first.
 */
export function characterArt(
    spot: CharacterSpot | undefined,
    mood: string,
    fallback = true,
): string | undefined {
    if (!fallback) return spot ? byName.get(`${spot}-${mood}`) : undefined;
    return (spot && (byName.get(`${spot}-${mood}`) ?? byName.get(spot))) || byName.get(mood);
}
