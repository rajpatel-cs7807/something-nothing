import type { StickerId } from '../../../content/ids';

/**
 * Original artwork for the Surprise Room, drawn in code.
 *
 * Nothing here is an image file: shapes are generated as SVG path data, which
 * renders inline on the page *and* feeds `Path2D` for the canvas exports. So
 * what she sees is exactly what she downloads, at any resolution, and no
 * private asset ever sits at a public URL.
 */

export const FONTS = {
    display: '"Fraunces Variable", Georgia, serif',
    sans: '"Manrope Variable", system-ui, sans-serif',
} as const;

export const COLORS = {
    ivory: '#FBF6EE',
    cream: '#F2E8D9',
    blush: '#EFD3CB',
    rose: '#C48A8A',
    roseDeep: '#9E5F63',
    berry: '#7A2E45',
    ink: '#3A1621',
    lavender: '#B9AAD4',
    lavenderDeep: '#6A5A8C',
} as const;

// ---------------------------------------------------------------- shapes (200×200 box)

const fmt = (n: number) => Number(n.toFixed(2));

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
    return [
        `M${x + r} ${y}`,
        `H${x + w - r}`,
        `A${r} ${r} 0 0 1 ${x + w} ${y + r}`,
        `V${y + h - r}`,
        `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
        `H${x + r}`,
        `A${r} ${r} 0 0 1 ${x} ${y + h - r}`,
        `V${y + r}`,
        `A${r} ${r} 0 0 1 ${x + r} ${y}`,
        'Z',
    ].join(' ');
}

/** A circle whose edge alternates between two radii: starbursts and scalloped seals. */
function radialStar(points: number, outer: number, inner: number, smooth: boolean): string {
    const cx = 100;
    const cy = 100;
    const steps = points * 2;
    const at = (i: number, r: number) => {
        const angle = (i / steps) * Math.PI * 2 - Math.PI / 2;
        return [fmt(cx + Math.cos(angle) * r), fmt(cy + Math.sin(angle) * r)] as const;
    };
    let d = `M${at(0, outer).join(' ')}`;
    for (let i = 1; i <= steps; i++) {
        const r = i % 2 === 0 ? outer : inner;
        if (smooth) {
            // Curve through a control point pushed outward: gives scallops.
            const [qx, qy] = at(i - 0.5, i % 2 === 0 ? outer + 6 : inner + 10);
            d += ` Q${qx} ${qy} ${at(i, r).join(' ')}`;
        } else {
            d += ` L${at(i, r).join(' ')}`;
        }
    }
    return `${d} Z`;
}

const SHAPES = {
    /** Admission ticket with a notch in each side. */
    ticket: () =>
        'M22 48 H178 A12 12 0 0 1 190 60 V86 A14 14 0 0 0 190 114 V140 A12 12 0 0 1 178 152 ' +
        'H22 A12 12 0 0 1 10 140 V114 A14 14 0 0 0 10 86 V60 A12 12 0 0 1 22 48 Z',
    /** Round rubber stamp. */
    stamp: () => 'M100 12 A88 88 0 1 1 99.99 12 Z',
    /** Scalloped seal of approval. */
    seal: () => radialStar(16, 88, 78, true),
    /** Luggage-style tag. */
    tag: () => roundedRect(8, 50, 184, 100, 22),
    /** Speech bubble with a tail at bottom left. */
    bubble: () =>
        'M34 30 H166 A24 24 0 0 1 190 54 V122 A24 24 0 0 1 166 146 H78 L46 176 L52 146 H34 ' +
        'A24 24 0 0 1 10 122 V54 A24 24 0 0 1 34 30 Z',
    /** Sunburst. */
    burst: () => radialStar(14, 94, 76, false),
} as const;

export interface StickerStyle {
    shape: keyof typeof SHAPES;
    fill: string;
    ink: string;
    font: keyof typeof FONTS;
    /** Font size in the 200×200 box. */
    size: number;
    italic: boolean;
    /** Slight tilt, in degrees, for a hand-placed look. */
    tilt: number;
    /** Optional inner ring (stamps and seals). */
    ring?: boolean;
}

export const STICKER_STYLES: Record<StickerId, StickerStyle> = {
    main: {
        shape: 'ticket',
        fill: COLORS.berry,
        ink: COLORS.ivory,
        font: 'display',
        size: 30,
        italic: true,
        tilt: -6,
    },
    unbothered: {
        shape: 'stamp',
        fill: COLORS.lavender,
        ink: COLORS.ink,
        font: 'sans',
        size: 19,
        italic: false,
        tilt: 8,
        ring: true,
    },
    delightful: {
        shape: 'seal',
        fill: COLORS.blush,
        ink: COLORS.berry,
        font: 'display',
        size: 25,
        italic: true,
        tilt: -4,
        ring: true,
    },
    ooo: {
        shape: 'tag',
        fill: COLORS.cream,
        ink: COLORS.ink,
        font: 'sans',
        size: 17,
        italic: false,
        tilt: 5,
    },
    snack: {
        shape: 'bubble',
        fill: COLORS.rose,
        ink: COLORS.ivory,
        font: 'display',
        size: 30,
        italic: true,
        tilt: -3,
    },
    something: {
        shape: 'burst',
        fill: COLORS.ink,
        ink: COLORS.blush,
        font: 'display',
        size: 22,
        italic: true,
        tilt: 6,
    },
};

export function stickerPath(id: StickerId): string {
    return SHAPES[STICKER_STYLES[id].shape]();
}

/** Baseline y for each text line, vertically centred on the shape. */
export function stickerLineYs(id: StickerId, lineCount: number): number[] {
    const { size, shape } = STICKER_STYLES[id];
    const centre = shape === 'bubble' ? 92 : 100;
    const lineHeight = size * 1.12;
    const first = centre - ((lineCount - 1) * lineHeight) / 2 + size * 0.35;
    return Array.from({ length: lineCount }, (_, i) => first + i * lineHeight);
}

export function fontString(style: StickerStyle, size = style.size) {
    return `${style.italic ? 'italic ' : ''}${style.font === 'sans' ? 800 : 600} ${size}px ${FONTS[style.font]}`;
}

// ---------------------------------------------------------------- canvas helpers

/** Make sure the web fonts are ready before drawing text onto a canvas. */
async function fontsReady() {
    if (!document.fonts) return;
    await Promise.all([
        document.fonts.load(`italic 600 40px ${FONTS.display}`),
        document.fonts.load(`600 40px ${FONTS.display}`),
        document.fonts.load(`800 40px ${FONTS.sans}`),
    ]).catch(() => {});
}

function createCanvas(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser');
    return { canvas, ctx };
}

/** Saves a canvas as a PNG download. */
export async function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not create the image');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing the memory.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Splits text into lines that fit `maxWidth` at the context's current font. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }
    if (line) lines.push(line);
    return lines;
}

/** Soft colour blooms + two thin curves: the shared backdrop for wallpaper and card. */
function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, COLORS.ivory);
    base.addColorStop(1, COLORS.cream);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const bloom = (x: number, y: number, r: number, color: string, alpha: number) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'transparent');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
    };
    const m = Math.max(w, h);
    bloom(w * 0.15, h * 0.18, m * 0.45, COLORS.blush, 0.9);
    bloom(w * 0.9, h * 0.3, m * 0.35, COLORS.lavender, 0.55);
    bloom(w * 0.7, h * 0.92, m * 0.45, COLORS.rose, 0.35);

    ctx.strokeStyle = COLORS.berry;
    ctx.lineWidth = Math.max(2, m * 0.0015);
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(-w * 0.05, h * 0.66);
    ctx.bezierCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.82, w * 1.05, h * 0.6);
    ctx.stroke();
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.moveTo(-w * 0.05, h * 0.4);
    ctx.bezierCurveTo(w * 0.35, h * 0.3, w * 0.6, h * 0.5, w * 1.05, h * 0.34);
    ctx.stroke();
    ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- exports

export type WallpaperSize = 'phone' | 'desktop';

const WALLPAPER_SIZES: Record<WallpaperSize, [number, number]> = {
    phone: [1179, 2556],
    desktop: [2560, 1440],
};

export async function renderWallpaper(size: WallpaperSize, text: string) {
    await fontsReady();
    const [w, h] = WALLPAPER_SIZES[size];
    const { canvas, ctx } = createCanvas(w, h);
    paintBackdrop(ctx, w, h);

    ctx.fillStyle = COLORS.berry;
    if (size === 'phone') {
        // Lower half, so the clock and notifications sit on clean background.
        ctx.font = `italic 600 ${Math.round(w * 0.085)}px ${FONTS.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(text, w / 2, h * 0.74);
    } else {
        ctx.font = `italic 600 ${Math.round(h * 0.07)}px ${FONTS.display}`;
        ctx.textAlign = 'left';
        ctx.fillText(text, w * 0.07, h * 0.86);
    }
    return canvas;
}

export async function renderCard(front: string, back: string) {
    await fontsReady();
    const [w, h] = [2000, 1250];
    const { canvas, ctx } = createCanvas(w, h);
    const half = w / 2;

    // Left: the cover.
    ctx.fillStyle = COLORS.berry;
    ctx.fillRect(0, 0, half, h);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = COLORS.blush;
    ctx.beginPath();
    ctx.arc(half * 0.8, h * 0.22, h * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.ivory;
    ctx.font = `italic 600 92px ${FONTS.display}`;
    ctx.textAlign = 'left';
    wrapText(ctx, front, half - 240).forEach((line, i) => {
        ctx.fillText(line, 120, h * 0.6 + i * 108);
    });

    // Right: the inside.
    ctx.save();
    ctx.translate(half, 0);
    paintBackdrop(ctx, half, h);
    ctx.fillStyle = COLORS.ink;
    ctx.font = `500 52px ${FONTS.display}`;
    wrapText(ctx, back, half - 240).forEach((line, i) => {
        ctx.fillText(line, 120, 260 + i * 76);
    });
    ctx.restore();
    return canvas;
}

export async function renderSticker(id: StickerId, lines: readonly string[]) {
    await fontsReady();
    const scale = 3; // 200 → 600 px
    const { canvas, ctx } = createCanvas(200 * scale, 200 * scale);
    const style = STICKER_STYLES[id];
    ctx.scale(scale, scale);

    // Tilt around the centre, inset a little so the white border isn't clipped.
    ctx.translate(100, 100);
    ctx.rotate((style.tilt * Math.PI) / 180);
    ctx.scale(0.9, 0.9);
    ctx.translate(-100, -100);

    const path = new Path2D(stickerPath(id));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLORS.ivory;
    ctx.lineWidth = 10; // the classic die-cut sticker border
    ctx.stroke(path);
    ctx.fillStyle = style.fill;
    ctx.fill(path);

    if (style.ring) {
        ctx.strokeStyle = style.ink;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(100, 100, 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
    }

    ctx.fillStyle = style.ink;
    ctx.textAlign = 'center';
    stickerLineYs(id, lines.length).forEach((y, i) => {
        const line = lines[i]!;
        // Shrink to fit if an edited label runs long.
        let size = style.size;
        ctx.font = fontString(style, size);
        while (size > 10 && ctx.measureText(line).width > 160) {
            size -= 1;
            ctx.font = fontString(style, size);
        }
        ctx.fillText(line, 100, y);
    });
    return canvas;
}
