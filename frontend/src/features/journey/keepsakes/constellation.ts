import type { Star } from '../journeyState';

/**
 * Draws her constellation into a box, keeping its shape: the stars' own
 * bounding box is scaled evenly to fit. Lines join stars in the order placed.
 */
export function drawConstellation(
    context: CanvasRenderingContext2D,
    stars: readonly Star[],
    box: { x: number; y: number; width: number; height: number },
    style: { line: string; star: string; glow: string; scale: number },
    /** Optional words written beside the stars, in order. */
    labels?: { text: readonly string[]; font: string; color: string },
) {
    if (stars.length === 0) return;
    const xs = stars.map((s) => s.x);
    const ys = stars.map((s) => s.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const spanX = Math.max(Math.max(...xs) - minX, 0.05);
    const spanY = Math.max(Math.max(...ys) - minY, 0.05);
    // The board is 16:10, so x units are wider than y units.
    const unit = Math.min(box.width / (spanX * 1.6), box.height / spanY);
    const offsetX = box.x + (box.width - spanX * 1.6 * unit) / 2;
    const offsetY = box.y + (box.height - spanY * unit) / 2;
    const points = stars.map(
        (s) => [offsetX + (s.x - minX) * 1.6 * unit, offsetY + (s.y - minY) * unit] as const,
    );

    context.save();
    context.strokeStyle = style.line;
    context.lineWidth = 3 * style.scale;
    context.lineJoin = 'round';
    context.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
    context.stroke();

    for (const [x, y] of points) {
        const glow = context.createRadialGradient(x, y, 0, x, y, 34 * style.scale);
        glow.addColorStop(0, style.glow);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        context.fillStyle = glow;
        context.fillRect(
            x - 34 * style.scale,
            y - 34 * style.scale,
            68 * style.scale,
            68 * style.scale,
        );
        context.fillStyle = style.star;
        context.beginPath();
        context.arc(x, y, 7 * style.scale, 0, Math.PI * 2);
        context.fill();
    }

    if (labels) {
        context.font = labels.font;
        context.fillStyle = labels.color;
        context.textBaseline = 'middle';
        points.forEach(([x, y], i) => {
            const word = labels.text[i];
            if (!word) return;
            // Written to the side with more room, so words stay inside the picture.
            const right = x < box.x + box.width * 0.62;
            context.textAlign = right ? 'left' : 'right';
            context.fillText(word, x + (right ? 1 : -1) * 22 * style.scale, y - 12 * style.scale);
        });
    }
    context.restore();
}
