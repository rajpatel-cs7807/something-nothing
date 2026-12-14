import { drawTracked, drawWrapped, fitSize, FONTS, loadFonts, seeded } from './canvasText';

const WIDTH = 1800;
const HEIGHT = 820;
const INK = '#2b1f3a';
const PINK = '#e2557f';
const LILAC = '#8a63d2';

export interface CouponText {
    label: string;
    title: string;
    body: string;
    fine: string;
    /** Who it's for, printed on the stub. */
    name: string;
}

const display = (size: number) => `800 ${size}px ${FONTS.display}`;
const sans = (size: number, weight = 600) => `${weight} ${size}px ${FONTS.sans}`;
const hand = (size: number) => `700 ${size}px ${FONTS.hand}`;

/**
 * The treat coupon from the sky game, as a PNG ticket: a pastel stub with a
 * perforated edge, the coupon's words and her name.
 */
export async function renderCoupon(text: CouponText): Promise<Blob> {
    await loadFonts([display(120), sans(40), sans(40, 800), hand(90)]);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas');

    // The ticket, with round bites out of both sides like a real coupon.
    const gradient = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, '#ffe3ee');
    gradient.addColorStop(1, '#e9defe');
    context.fillStyle = '#fbf6ff';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = gradient;
    context.beginPath();
    context.roundRect(40, 40, WIDTH - 80, HEIGHT - 80, 60);
    context.fill();
    context.globalCompositeOperation = 'destination-out';
    for (const x of [40, WIDTH - 40]) {
        context.beginPath();
        context.arc(x, HEIGHT / 2, 70, 0, Math.PI * 2);
        context.fill();
    }
    context.globalCompositeOperation = 'source-over';

    // Confetti.
    const random = seeded(3);
    for (let i = 0; i < 40; i++) {
        context.globalAlpha = 0.25;
        context.fillStyle = [PINK, LILAC, '#f0a63a'][i % 3]!;
        context.beginPath();
        context.arc(
            80 + random() * (WIDTH - 160),
            80 + random() * (HEIGHT - 160),
            6 + random() * 8,
            0,
            Math.PI * 2,
        );
        context.fill();
    }
    context.globalAlpha = 1;

    // The stub, behind a dashed tear line.
    const stub = WIDTH - 470;
    context.strokeStyle = INK;
    context.lineWidth = 6;
    context.setLineDash([22, 18]);
    context.beginPath();
    context.moveTo(stub, 90);
    context.lineTo(stub, HEIGHT - 90);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = PINK;
    context.font = sans(36, 800);
    drawTracked(context, text.label.toUpperCase(), 150, 170, 8);

    context.fillStyle = INK;
    const titleSize = fitSize(context, text.title, stub - 260, display, 130);
    context.font = display(titleSize);
    context.fillText(text.title, 150, 170 + titleSize * 1.05);

    context.fillStyle = INK;
    const y = drawWrapped(context, text.body, {
        x: 150,
        y: 200 + titleSize * 1.1,
        maxWidth: stub - 260,
        font: (s) => sans(s, 600),
        size: 48,
        lineHeight: 1.3,
        maxLines: 3,
    });
    context.fillStyle = LILAC;
    drawWrapped(context, text.fine, {
        x: 150,
        y: y + 20,
        maxWidth: stub - 260,
        font: (s) => `italic 400 ${s}px ${FONTS.serif}`,
        size: 34,
        lineHeight: 1.3,
        maxLines: 2,
    });

    // The stub: a big ticket number and her name, by hand.
    context.textAlign = 'center';
    context.fillStyle = PINK;
    context.font = display(150);
    context.fillText('🎟️', stub + 235, 360);
    context.fillStyle = INK;
    context.font = sans(30, 800);
    drawTracked(context, 'ADMIT ONE', stub + 235, 460, 8, 'center');
    context.fillStyle = PINK;
    const nameSize = fitSize(context, text.name, 360, hand, 90);
    context.font = hand(nameSize);
    context.fillText(text.name, stub + 235, 580);

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Coupon failed'))),
            'image/png',
        ),
    );
}
