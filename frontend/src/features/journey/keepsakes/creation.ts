import type { ArtPalette } from '../../../theme/themes';
import type { Sky } from '../journeyState';
import { drawTracked, fitSize, FONTS, loadFonts, seeded } from './canvasText';
import { drawConstellation } from './constellation';

/** A 4:5 art print: sharp on a phone, and prints well up to about A4. */
const WIDTH = 2400;
const HEIGHT = 3000;
const CX = WIDTH / 2;
const CY = 1330;
const RING = 930;

export interface CreationText {
    heading: string;
    name: string;
    credit: string;
    date: string;
    /** What each star said about her, in the order she caught them. */
    labels?: readonly string[];
}

/**
 * Her constellation as a small piece of art, in the colours of her theme: a
 * glowing sky inside a star-chart ring, the name she gave it underneath, and
 * who discovered it. Drawn from scratch rather than captured from the page.
 */
export async function renderCreation(
    sky: Sky,
    text: CreationText,
    palette: ArtPalette,
): Promise<Blob> {
    await loadFonts([
        `italic 400 160px ${FONTS.serif}`,
        `700 44px ${FONTS.sans}`,
        `600 120px ${FONTS.hand}`,
    ]);

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;
    const random = seeded(sky.stars.reduce((sum, s) => sum + s.x * 1000 + s.y * 7, 17));

    // The sky: a vertical gradient with soft clouds of colour.
    const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, palette.top);
    gradient.addColorStop(1, palette.bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 5; i++) {
        const x = CX + (random() - 0.5) * WIDTH * 0.9;
        const y = CY + (random() - 0.5) * HEIGHT * 0.6;
        const r = 500 + random() * 700;
        const haze = context.createRadialGradient(x, y, 0, x, y, r);
        haze.addColorStop(0, palette.haze);
        haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = haze;
        context.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Background stars, plus a few four-pointed sparkles.
    for (let i = 0; i < 900; i++) {
        context.fillStyle = `rgba(${palette.backgroundStars}, ${0.12 + random() * 0.5})`;
        context.beginPath();
        context.arc(random() * WIDTH, random() * HEIGHT, 0.8 + random() * 2.6, 0, Math.PI * 2);
        context.fill();
    }
    context.fillStyle = `rgba(${palette.backgroundStars}, 0.75)`;
    for (let i = 0; i < 14; i++)
        sparkle(context, random() * WIDTH, random() * HEIGHT, 10 + random() * 18);

    chartRing(context, palette);

    drawConstellation(
        context,
        sky.stars,
        { x: CX - RING * 0.62, y: CY - RING * 0.5, width: RING * 1.24, height: RING },
        { line: palette.line, star: palette.star, glow: palette.glow, scale: 2.6 },
        text.labels && {
            text: text.labels,
            font: `600 64px ${FONTS.hand}`,
            color: palette.soft,
        },
    );

    // Heading, name, credit and date.
    context.textAlign = 'center';
    context.fillStyle = palette.soft;
    context.font = `700 44px ${FONTS.sans}`;
    drawTracked(context, text.heading.toUpperCase(), CX, 230, 18, 'center');

    context.fillStyle = palette.text;
    const size = fitSize(
        context,
        text.name,
        WIDTH - 360,
        (s) => `italic 400 ${s}px ${FONTS.serif}`,
        170,
    );
    context.font = `italic 400 ${size}px ${FONTS.serif}`;
    context.fillText(text.name, CX, CY + RING + 330);

    context.fillStyle = palette.soft;
    context.font = `600 112px ${FONTS.hand}`;
    context.fillText(text.credit, CX, CY + RING + 490);

    context.globalAlpha = 0.7;
    context.fillStyle = palette.text;
    context.font = `700 34px ${FONTS.sans}`;
    drawTracked(
        context,
        `${text.date.toUpperCase()}  ·  SOMETHING NOTHING`,
        CX,
        HEIGHT - 130,
        10,
        'center',
    );
    context.globalAlpha = 1;

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Image failed'))),
            'image/png',
        ),
    );
}

/** A thin star-chart ring with tick marks, framing the constellation. */
function chartRing(context: CanvasRenderingContext2D, palette: ArtPalette) {
    context.save();
    context.strokeStyle = palette.line;
    context.globalAlpha = 0.45;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(CX, CY, RING, 0, Math.PI * 2);
    context.stroke();

    context.lineWidth = 2;
    context.setLineDash([6, 18]);
    context.beginPath();
    context.arc(CX, CY, RING - 60, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    for (let i = 0; i < 72; i++) {
        const angle = (i / 72) * Math.PI * 2;
        const long = i % 6 === 0;
        const inner = RING - (long ? 34 : 16);
        context.lineWidth = long ? 4 : 2;
        context.beginPath();
        context.moveTo(CX + Math.cos(angle) * inner, CY + Math.sin(angle) * inner);
        context.lineTo(CX + Math.cos(angle) * RING, CY + Math.sin(angle) * RING);
        context.stroke();
    }
    context.restore();
}

function sparkle(context: CanvasRenderingContext2D, x: number, y: number, r: number) {
    context.beginPath();
    context.moveTo(x, y - r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.quadraticCurveTo(x, y, x, y + r);
    context.quadraticCurveTo(x, y, x - r, y);
    context.quadraticCurveTo(x, y, x, y - r);
    context.fill();
}
