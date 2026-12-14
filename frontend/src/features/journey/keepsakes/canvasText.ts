/** Small helpers for setting type on a 2D canvas without clipping. */

export const FONTS = {
    display: '"Bricolage Grotesque Variable", "Arial Black", sans-serif',
    serif: '"Fraunces Variable", Georgia, serif',
    sans: '"Manrope Variable", "Segoe UI", sans-serif',
    hand: '"Caveat Variable", "Segoe Print", cursive',
} as const;

/** Waits until the fonts a drawing uses are ready, so the canvas doesn't fall back. */
export async function loadFonts(specs: string[]) {
    if (!('fonts' in document)) return;
    await Promise.all(specs.map((spec) => document.fonts.load(spec).catch(() => [])));
}

/** Breaks text into lines no wider than `maxWidth` with the context's current font. */
export function wrapLines(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > maxWidth) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }
    if (line) lines.push(line);
    return lines;
}

/**
 * Draws wrapped text and returns the y just below it. If it would need more
 * than `maxLines`, the font shrinks until it fits.
 */
export function drawWrapped(
    context: CanvasRenderingContext2D,
    text: string,
    options: {
        x: number;
        y: number;
        maxWidth: number;
        font: (size: number) => string;
        size: number;
        lineHeight: number;
        maxLines?: number;
    },
): number {
    const { x, y, maxWidth, font, lineHeight, maxLines = 99 } = options;
    let size = options.size;
    let lines: string[];
    do {
        context.font = font(size);
        lines = wrapLines(context, text, maxWidth);
        if (lines.length <= maxLines) break;
        size *= 0.92;
    } while (size > 8);

    context.textBaseline = 'alphabetic';
    lines.forEach((line, i) => context.fillText(line, x, y + size + i * size * lineHeight));
    return y + size + (lines.length - 1) * size * lineHeight + size * 0.35;
}

/** Shrinks a single line's font until it fits `maxWidth`; returns the size used. */
export function fitSize(
    context: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    font: (size: number) => string,
    size: number,
) {
    context.font = font(size);
    while (size > 8 && context.measureText(text).width > maxWidth) {
        size *= 0.95;
        context.font = font(size);
    }
    return size;
}

/** Draws text with extra space between letters (canvas letterSpacing isn't everywhere yet). */
export function drawTracked(
    context: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    tracking: number,
    align: 'left' | 'right' | 'center' = 'left',
) {
    const widths = [...text].map((ch) => context.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
    let cursor = align === 'left' ? x : align === 'right' ? x - total : x - total / 2;
    const previousAlign = context.textAlign;
    context.textAlign = 'left';
    [...text].forEach((ch, i) => {
        context.fillText(ch, cursor, y);
        cursor += widths[i]! + tracking;
    });
    context.textAlign = previousAlign;
}

/** A tiny seeded random generator, so a drawing looks the same every time. */
export function seeded(seed: number) {
    let state = seed >>> 0 || 1;
    return () => {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        return (state >>> 0) / 4294967296;
    };
}
