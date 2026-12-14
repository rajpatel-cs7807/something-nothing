import { drawTracked, drawWrapped, fitSize, FONTS, loadFonts, seeded } from './canvasText';
import type { CertificateModel } from './certificateModel';
import { drawConstellation } from './constellation';

/** A4 landscape at 300 dpi. Everything below is laid out in these units. */
export const CERT_WIDTH = 3508;
export const CERT_HEIGHT = 2480;

const PAPER = '#f6efe4';
const INK = '#1a1422';
const SOFT = '#5d5266';
const ACCENT = '#b8431f'; // a print-safe, darker marigold-ember
const GOLD = '#e09a2b';

const LEFT = 260;
const LEFT_WIDTH = 1900;
const RIGHT = 2380;
const RIGHT_WIDTH = 870;

const serif = (size: number) => `italic 400 ${size}px ${FONTS.serif}`;
const display = (size: number) => `800 ${size}px ${FONTS.display}`;
const sans = (size: number, weight = 500) => `${weight} ${size}px ${FONTS.sans}`;
const hand = (size: number) => `600 ${size}px ${FONTS.hand}`;

/** Makes sure the certificate's fonts are loaded before drawing. */
export function loadCertificateFonts() {
    return loadFonts([serif(100), display(300), sans(50), sans(44, 700), hand(150)]);
}

/**
 * Draws the certificate. The same drawing is used for the on-screen preview
 * (at a smaller `scale`) and for the PDF, so what she sees is what she prints.
 */
export function drawCertificate(
    context: CanvasRenderingContext2D,
    model: CertificateModel,
    scale = 1,
) {
    context.save();
    context.scale(scale, scale);
    context.textAlign = 'left';

    paper(context);

    // Header: brand on the left, certificate number on the right.
    context.fillStyle = ACCENT;
    context.font = sans(42, 800);
    drawTracked(context, model.eyebrow.toUpperCase(), LEFT, 300, 14);
    context.fillStyle = SOFT;
    context.font = sans(40, 600);
    drawTracked(
        context,
        `${model.idLabel.toUpperCase()}  ${model.id}`,
        CERT_WIDTH - LEFT,
        300,
        6,
        'right',
    );

    // Title block.
    context.fillStyle = INK;
    context.font = serif(120);
    context.fillText(model.smallTitle, LEFT, 540);
    const titleSize = fitSize(context, model.largeTitle, LEFT_WIDTH, display, 330);
    context.font = display(titleSize);
    context.fillText(model.largeTitle, LEFT - titleSize * 0.04, 540 + titleSize * 0.95);
    let y = 540 + titleSize * 0.95;

    context.fillStyle = SOFT;
    y = drawWrapped(context, model.tagline, {
        x: LEFT,
        y: y + 20,
        maxWidth: LEFT_WIDTH,
        font: serif,
        size: 68,
        lineHeight: 1.2,
        maxLines: 1,
    });

    // Who it's for.
    context.fillStyle = SOFT;
    y = drawWrapped(context, model.presented, {
        x: LEFT,
        y: y + 90,
        maxWidth: LEFT_WIDTH,
        font: (s) => sans(s, 600),
        size: 50,
        lineHeight: 1.3,
        maxLines: 1,
    });
    context.fillStyle = ACCENT;
    const nameSize = fitSize(context, model.name, LEFT_WIDTH, serif, 290);
    context.font = serif(nameSize);
    context.fillText(model.name, LEFT - 6, y + nameSize * 0.82);
    y += nameSize * 0.82;

    context.fillStyle = INK;
    y = drawWrapped(context, model.certifiedAs, {
        x: LEFT,
        y: y + 30,
        maxWidth: LEFT_WIDTH,
        font: (s) => sans(s, 600),
        size: 54,
        lineHeight: 1.3,
        maxLines: 1,
    });

    // Her official titles, each with a small star.
    let titleY = y + 30;
    for (const title of model.titles) {
        context.fillStyle = GOLD;
        context.font = display(56);
        context.fillText('✦', LEFT, titleY + 70);
        context.fillStyle = INK;
        titleY = drawWrapped(context, title, {
            x: LEFT + 100,
            y: titleY,
            maxWidth: LEFT_WIDTH - 140,
            font: display,
            size: 80,
            lineHeight: 1.1,
            maxLines: 1,
        });
        titleY += 18;
    }

    findings(context, model);
    footer(context, model);
    seal(context, model.seal, CERT_WIDTH - 470, CERT_HEIGHT - 450, 185);

    context.restore();
}

function paper(context: CanvasRenderingContext2D) {
    context.fillStyle = PAPER;
    context.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

    // Faint fibres, seeded so every copy looks identical.
    const random = seeded(7);
    context.strokeStyle = 'rgba(90, 70, 50, 0.05)';
    context.lineWidth = 2;
    for (let i = 0; i < 900; i++) {
        const x = random() * CERT_WIDTH;
        const yy = random() * CERT_HEIGHT;
        const angle = random() * Math.PI;
        context.beginPath();
        context.moveTo(x, yy);
        context.lineTo(x + Math.cos(angle) * 26, yy + Math.sin(angle) * 26);
        context.stroke();
    }

    context.strokeStyle = INK;
    context.lineWidth = 14;
    context.strokeRect(110, 110, CERT_WIDTH - 220, CERT_HEIGHT - 220);
    context.strokeStyle = GOLD;
    context.lineWidth = 4;
    context.strokeRect(150, 150, CERT_WIDTH - 300, CERT_HEIGHT - 300);
}

function findings(context: CanvasRenderingContext2D, model: CertificateModel) {
    context.fillStyle = ACCENT;
    context.font = sans(40, 800);
    drawTracked(context, model.achievementsTitle.toUpperCase(), RIGHT, 540, 10);
    context.fillStyle = INK;
    context.fillRect(RIGHT, 575, RIGHT_WIDTH, 4);

    let y = 620;
    model.achievements.forEach((line, i) => {
        context.fillStyle = GOLD;
        context.font = display(46);
        context.fillText(String(i + 1).padStart(2, '0'), RIGHT, y + 50);
        context.fillStyle = INK;
        y =
            drawWrapped(context, line, {
                x: RIGHT + 110,
                y,
                maxWidth: RIGHT_WIDTH - 110,
                font: (s) => sans(s, 500),
                size: 46,
                lineHeight: 1.32,
                maxLines: 3,
            }) + 40;
    });

    if (model.stars.length > 0) {
        const top = Math.max(y + 20, 1330);
        const height = 1700 - top;
        if (height > 220) {
            context.fillStyle = INK;
            context.fillRect(RIGHT, top, RIGHT_WIDTH, height);
            drawConstellation(
                context,
                model.stars,
                { x: RIGHT + 90, y: top + 70, width: RIGHT_WIDTH - 180, height: height - 140 },
                { line: GOLD, star: PAPER, glow: 'rgba(255, 200, 120, 0.5)', scale: 1.4 },
            );
        }
    }
}

function footer(context: CanvasRenderingContext2D, model: CertificateModel) {
    const labelY = 2110;
    context.fillStyle = INK;
    context.fillRect(LEFT, labelY - 70, 1950, 3);

    context.fillStyle = SOFT;
    context.font = sans(36, 700);
    drawTracked(context, model.dateLabel.toUpperCase(), LEFT, labelY, 8);

    context.fillStyle = INK;
    context.font = sans(62, 600);
    context.fillText(model.date, LEFT, labelY + 100);
    // Signed by hand.
    context.fillStyle = ACCENT;
    const size = fitSize(context, model.signoff, 1000, hand, 150);
    context.font = hand(size);
    context.fillText(model.signoff, LEFT + 900, labelY + 105);
}

/** A wax seal with words around the rim. */
function seal(
    context: CanvasRenderingContext2D,
    rim: string,
    x: number,
    y: number,
    radius: number,
) {
    context.save();
    context.translate(x, y);
    context.rotate(-0.14);

    context.fillStyle = '#b3263e';
    context.beginPath();
    // A slightly lumpy edge, like real wax.
    for (let i = 0; i <= 48; i++) {
        const angle = (i / 48) * Math.PI * 2;
        const r = radius * (1 + Math.sin(i * 2.7) * 0.025 + Math.cos(i * 1.3) * 0.02);
        context.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    context.fill();

    context.strokeStyle = 'rgba(255, 220, 210, 0.65)';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = 'rgba(255, 228, 220, 0.9)';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = display(radius * 0.62);
    context.fillText('SN', 0, radius * 0.04);

    context.font = sans(radius * 0.13, 800);
    const letters = [...rim];
    letters.forEach((letter, i) => {
        const angle = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
        context.save();
        context.rotate(angle);
        context.translate(0, -radius * 0.73);
        context.fillText(letter, 0, 0);
        context.restore();
    });
    context.restore();
}

/** Renders the full-size certificate to a JPEG (for the PDF). */
export async function renderCertificateImage(model: CertificateModel): Promise<Blob> {
    await loadCertificateFonts();
    const canvas = document.createElement('canvas');
    canvas.width = CERT_WIDTH;
    canvas.height = CERT_HEIGHT;
    drawCertificate(canvas.getContext('2d')!, model);
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Certificate render failed'))),
            'image/jpeg',
            0.93,
        ),
    );
}
