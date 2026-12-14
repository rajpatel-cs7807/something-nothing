/**
 * Samples points that fill a word, by drawing it on a hidden canvas and
 * keeping the lit pixels. Returns x/y pairs centred on the origin, scaled so the
 * word is `width` units wide. Used to make particles spell her name.
 */
export async function sampleTextPoints(
    word: string,
    count: number,
    width: number,
    fontFamily: string,
): Promise<Float32Array> {
    const font = `800 160px ${fontFamily}`;
    try {
        await document.fonts?.load(font, word);
    } catch {
        // The fallback font in the family list still draws the word.
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return new Float32Array(0);

    context.font = font;
    const measured = Math.ceil(context.measureText(word).width) + 40;
    canvas.width = measured;
    canvas.height = 220;
    context.font = font;
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    context.fillText(word, 20, canvas.height / 2);

    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const lit: number[] = [];
    for (let y = 0; y < canvas.height; y += 2) {
        for (let x = 0; x < canvas.width; x += 2) {
            if (data[(y * canvas.width + x) * 4 + 3]! > 128) lit.push(x, y);
        }
    }
    if (lit.length === 0) return new Float32Array(0);

    const scale = width / canvas.width;
    const points = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
        const pick = Math.floor(Math.random() * (lit.length / 2)) * 2;
        points[i * 2] = (lit[pick]! - canvas.width / 2 + Math.random() * 2) * scale;
        points[i * 2 + 1] = -(lit[pick + 1]! - canvas.height / 2 + Math.random() * 2) * scale;
    }
    return points;
}
