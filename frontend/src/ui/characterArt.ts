/**
 * Character pictures dropped into `src/assets/characters/` replace the drawn cat.
 * A file is matched by name, most specific first:
 *   `<spot>-<mood>.png`  e.g. `jar-laugh.png`
 *   `<spot>.png`         e.g. `login.png`
 *   `<mood>.png`         e.g. `happy.png`
 * Spots: login, disclaimer, jar, voice, ending. Moods: idle, happy, laugh, shy,
 * sad, wave. PNG, WebP or GIF; transparent backgrounds look best.
 */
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

export function characterArt(spot: string | undefined, mood: string): string | undefined {
    return (spot && (byName.get(`${spot}-${mood}`) ?? byName.get(spot))) || byName.get(mood);
}
