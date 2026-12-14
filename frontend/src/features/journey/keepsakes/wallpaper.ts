import type { Sky } from '../journeyState';
import { drawTracked, fitSize, FONTS, loadFonts, seeded } from './canvasText';
import { drawConstellation } from './constellation';

/** Tall enough for current large phones; smaller screens just scale it down. */
const WIDTH = 1290;
const HEIGHT = 2796;

/**
 * Her constellation as a phone wallpaper. The top third stays quiet so the lock
 * screen clock has room; the constellation and its name sit below it.
 */
export async function renderWallpaper(sky: Sky, title: string, credit: string): Promise<Blob> {
    await loadFonts([`italic 400 90px ${FONTS.serif}`, `700 30px ${FONTS.sans}`]);

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;

    context.fillStyle = '#0c0a12';
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // A warm haze behind where the constellation sits.
    const haze = context.createRadialGradient(
        WIDTH / 2,
        HEIGHT * 0.6,
        0,
        WIDTH / 2,
        HEIGHT * 0.6,
        WIDTH,
    );
    haze.addColorStop(0, 'rgba(255, 181, 71, 0.16)');
    haze.addColorStop(1, 'rgba(12, 10, 18, 0)');
    context.fillStyle = haze;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // Background stars, the same every time for the same constellation.
    const random = seeded(sky.stars.reduce((sum, s) => sum + s.x * 1000 + s.y * 7, 17));
    for (let i = 0; i < 520; i++) {
        context.fillStyle = `rgba(246, 239, 228, ${0.15 + random() * 0.55})`;
        context.beginPath();
        context.arc(random() * WIDTH, random() * HEIGHT, 0.6 + random() * 2.2, 0, Math.PI * 2);
        context.fill();
    }

    drawConstellation(
        context,
        sky.stars,
        { x: 130, y: HEIGHT * 0.4, width: WIDTH - 260, height: HEIGHT * 0.34 },
        {
            line: 'rgba(255, 181, 71, 0.85)',
            star: '#fff6e8',
            glow: 'rgba(255, 200, 120, 0.55)',
            scale: 1.6,
        },
    );

    context.fillStyle = '#f6efe4';
    context.textAlign = 'center';
    const size = fitSize(
        context,
        title,
        WIDTH - 200,
        (s) => `italic 400 ${s}px ${FONTS.serif}`,
        92,
    );
    context.font = `italic 400 ${size}px ${FONTS.serif}`;
    context.fillText(title, WIDTH / 2, HEIGHT * 0.83);

    context.font = `700 30px ${FONTS.sans}`;
    context.fillStyle = '#ffb547';
    drawTracked(context, credit.toUpperCase(), WIDTH / 2, HEIGHT * 0.83 + 80, 9, 'center');

    context.fillStyle = 'rgba(183, 174, 191, 0.6)';
    context.font = `700 22px ${FONTS.sans}`;
    drawTracked(context, 'SOMETHING NOTHING', WIDTH / 2, HEIGHT - 120, 10, 'center');

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Wallpaper failed'))),
            'image/png',
        ),
    );
}
