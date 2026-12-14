import { characterArt } from '../../../ui/characterArt';
import { drawTracked, drawWrapped, fitSize, FONTS, loadFonts, seeded } from './canvasText';
import type { CertificateModel } from './certificateModel';
import { drawConstellation } from './constellation';

/** A4 landscape at 300 dpi. Everything below is laid out in these units. */
export const CERT_WIDTH = 3508;
export const CERT_HEIGHT = 2480;

const INK = '#2b1f3a';
const SOFT = '#6b5a7e';
const PINK = '#e2557f';
const PINK_SOFT = '#ffd3e2';
const LILAC = '#8a63d2';
const GOLD = '#f0a63a';
const PILLS = ['#ffe1ec', '#ebe2ff', '#fff0c7', '#dff5ea'];

const CENTER = CERT_WIDTH / 2;

const serif = (size: number) => `italic 400 ${size}px ${FONTS.serif}`;
const display = (size: number) => `800 ${size}px ${FONTS.display}`;
const sans = (size: number, weight = 500) => `${weight} ${size}px ${FONTS.sans}`;
const hand = (size: number) => `700 ${size}px ${FONTS.hand}`;

/** Sticker pictures drawn onto the certificate, when they're available. */
export interface CertificateArt {
    /** Her side: drawn beside the title. */
    left?: CanvasImageSource;
    /** The sender's side: drawn on the other side. */
    right?: CanvasImageSource;
}

/** Makes sure the certificate's fonts are loaded before drawing. */
export function loadCertificateFonts() {
    return loadFonts([serif(100), display(300), sans(50), sans(44, 700), sans(44, 800), hand(150)]);
}

function loadImage(url: string | undefined): Promise<HTMLImageElement | undefined> {
    if (!url) return Promise.resolve(undefined);
    return new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(undefined);
        image.src = url;
    });
}

/** Loads the sticker pictures for the certificate (missing ones are simply left out). */
export async function loadCertificateArt(): Promise<CertificateArt> {
    const [left, right] = await Promise.all([
        loadImage(characterArt('ceremony', 'happy', false)),
        loadImage(characterArt('ceremony', 'idle')),
    ]);
    return { left, right };
}

/**
 * Draws the certificate. The same drawing is used for the on-screen preview
 * (at a smaller `scale`) and for the PDF, so what she sees is what she prints.
 */
export function drawCertificate(
    context: CanvasRenderingContext2D,
    model: CertificateModel,
    scale = 1,
    art: CertificateArt = {},
) {
    context.save();
    context.scale(scale, scale);
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';

    paper(context);
    banner(context, model.eyebrow.toUpperCase());

    // The title, with a soft pink layer behind it for a puffy, sticker-like look.
    context.textAlign = 'center';
    context.fillStyle = LILAC;
    context.font = hand(150);
    context.fillText(model.smallTitle, CENTER, 590);
    const titleSize = fitSize(context, model.largeTitle, 2100, display, 280);
    context.font = display(titleSize);
    const titleY = 590 + titleSize * 0.92;
    context.fillStyle = PINK_SOFT;
    context.fillText(model.largeTitle, CENTER + 14, titleY + 14);
    context.fillStyle = INK;
    context.fillText(model.largeTitle, CENTER, titleY);

    context.fillStyle = SOFT;
    let y = drawWrapped(context, model.tagline, {
        x: CENTER,
        y: titleY + 45,
        maxWidth: 2200,
        font: serif,
        size: 56,
        lineHeight: 1.2,
        maxLines: 1,
    });

    // Who it's for: her name, by hand, with a wiggly underline.
    context.fillStyle = SOFT;
    y = drawWrapped(context, model.presented, {
        x: CENTER,
        y: y + 40,
        maxWidth: 2200,
        font: (s) => sans(s, 600),
        size: 46,
        lineHeight: 1.3,
        maxLines: 1,
    });
    const nameSize = fitSize(context, model.name, 1700, hand, 240);
    context.font = hand(nameSize);
    context.fillStyle = PINK;
    context.fillText(model.name, CENTER, y + nameSize * 0.8);
    const nameWidth = context.measureText(model.name).width;
    squiggle(context, CENTER - nameWidth / 2 - 30, y + nameSize * 0.93, nameWidth + 60);
    y += nameSize * 0.93 + 30;

    context.fillStyle = INK;
    y = drawWrapped(context, model.certifiedAs, {
        x: CENTER,
        y,
        maxWidth: 2200,
        font: (s) => sans(s, 600),
        size: 46,
        lineHeight: 1.3,
        maxLines: 1,
    });
    pills(context, model.titles, y + 16);

    stamp(context, model.stamp, 2860, 1180);
    if (art.left) sticker(context, art.left, 230, 400, 460, -0.08);
    if (art.right) sticker(context, art.right, 2830, 420, 420, 0.08);

    cards(context, model);
    footer(context, model);
    seal(context, model.seal, CERT_WIDTH - 380, CERT_HEIGHT - 360, 125);

    context.restore();
}

/** Pastel paper with confetti, a bold rounded frame and a stitched inner border. */
function paper(context: CanvasRenderingContext2D) {
    const gradient = context.createLinearGradient(0, 0, CERT_WIDTH, CERT_HEIGHT);
    gradient.addColorStop(0, '#fff5fa');
    gradient.addColorStop(0.55, '#fbf4ff');
    gradient.addColorStop(1, '#efe7ff');
    context.fillStyle = gradient;
    context.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

    // Confetti: little hearts, stars and dots, seeded so every copy matches.
    const random = seeded(11);
    const colors = [PINK, LILAC, GOLD, '#59b98d', '#6aa7e8'];
    for (let i = 0; i < 140; i++) {
        const x = 170 + random() * (CERT_WIDTH - 340);
        const yy = 170 + random() * (CERT_HEIGHT - 340);
        const size = 14 + random() * 26;
        context.globalAlpha = 0.14 + random() * 0.14;
        context.fillStyle = colors[i % colors.length]!;
        const kind = i % 3;
        if (kind === 0) heart(context, x, yy, size);
        else if (kind === 1) star(context, x, yy, size * 0.8);
        else {
            context.beginPath();
            context.arc(x, yy, size * 0.3, 0, Math.PI * 2);
            context.fill();
        }
    }
    context.globalAlpha = 1;

    context.strokeStyle = INK;
    context.lineWidth = 12;
    roundRect(context, 90, 90, CERT_WIDTH - 180, CERT_HEIGHT - 180, 90);
    context.stroke();
    context.strokeStyle = PINK;
    context.lineWidth = 6;
    context.setLineDash([30, 22]);
    roundRect(context, 140, 140, CERT_WIDTH - 280, CERT_HEIGHT - 280, 60);
    context.stroke();
    context.setLineDash([]);

    // A heart on each corner of the frame.
    context.fillStyle = PINK;
    for (const [x, yy] of [
        [140, 140],
        [CERT_WIDTH - 140, 140],
        [140, CERT_HEIGHT - 140],
        [CERT_WIDTH - 140, CERT_HEIGHT - 140],
    ] as const) {
        heart(context, x, yy, 70);
    }
}

/** A ribbon banner across the top, with folded tails. */
function banner(context: CanvasRenderingContext2D, text: string) {
    const width = 1500;
    const height = 120;
    const top = 220;
    const left = CENTER - width / 2;

    context.fillStyle = '#c93d68';
    for (const side of [-1, 1]) {
        const outer = side < 0 ? left - 150 : left + width + 150;
        const inner = side < 0 ? left + 40 : left + width - 40;
        context.beginPath();
        context.moveTo(inner, top + 30);
        context.lineTo(outer, top + 30);
        context.lineTo(outer - side * 60, top + 30 + height / 2);
        context.lineTo(outer, top + 30 + height);
        context.lineTo(inner, top + 30 + height);
        context.closePath();
        context.fill();
    }
    context.fillStyle = PINK;
    roundRect(context, left, top, width, height, 26);
    context.fill();

    context.fillStyle = '#ffffff';
    context.font = sans(46, 800);
    drawTracked(context, text, CENTER, top + height / 2 + 16, 16, 'center');
}

/** Her official titles as round, pastel badges in a row. */
function pills(context: CanvasRenderingContext2D, titles: readonly string[], top: number) {
    let size = 60;
    const padding = 60;
    const gap = 40;
    let widths: number[];
    do {
        context.font = display(size);
        widths = titles.map((title) => context.measureText(title).width + padding * 2);
        if (widths.reduce((a, b) => a + b, 0) + gap * (titles.length - 1) <= 2900) break;
        size *= 0.94;
    } while (size > 20);

    const total = widths.reduce((a, b) => a + b, 0) + gap * (titles.length - 1);
    let x = CENTER - total / 2;
    const height = size * 1.9;
    titles.forEach((title, i) => {
        const width = widths[i]!;
        context.fillStyle = PILLS[i % PILLS.length]!;
        roundRect(context, x, top, width, height, height / 2);
        context.fill();
        context.strokeStyle = INK;
        context.lineWidth = 5;
        context.stroke();
        context.fillStyle = INK;
        context.textAlign = 'center';
        context.font = display(size);
        context.fillText(title, x + width / 2, top + height / 2 + size * 0.36);
        x += width + gap;
    });
}

/** Three cards along the bottom: what she unlocked, her official stats, her sky. */
function cards(context: CanvasRenderingContext2D, model: CertificateModel) {
    const top = 1740;
    const height = 360;

    // What she unlocked.
    card(context, 240, top, 1000, height, model.achievementsTitle, PILLS[0]!);
    context.textAlign = 'left';
    let y = top + 10;
    for (const line of model.achievements.slice(0, 4)) {
        context.fillStyle = PINK;
        heart(context, 292, y + 32, 26);
        context.fillStyle = INK;
        y =
            drawWrapped(context, line, {
                x: 330,
                y,
                maxWidth: 870,
                font: (s) => sans(s, 600),
                size: 34,
                lineHeight: 1.2,
                maxLines: 2,
            }) + 10;
    }

    // Official stats, with little meters.
    card(context, 1290, top, 1000, height, model.statsTitle, PILLS[1]!);
    const rows = model.stats.slice(0, 4);
    const rowHeight = (height - 20) / Math.max(rows.length, 1);
    rows.forEach((stat, i) => {
        const rowTop = top + 10 + i * rowHeight;
        context.textAlign = 'left';
        context.fillStyle = INK;
        context.font = sans(34, 700);
        context.fillText(stat.label, 1340, rowTop + 34);
        context.textAlign = 'right';
        context.fillStyle = LILAC;
        const valueSize = fitSize(context, stat.value, 500, hand, 46);
        context.font = hand(valueSize);
        context.fillText(stat.value, 2240, rowTop + 36);

        const barTop = rowTop + 48;
        context.fillStyle = 'rgba(43, 31, 58, 0.1)';
        roundRect(context, 1340, barTop, 900, 14, 7);
        context.fill();
        const fill = context.createLinearGradient(1340, 0, 2240, 0);
        fill.addColorStop(0, PINK);
        fill.addColorStop(1, LILAC);
        context.fillStyle = fill;
        roundRect(context, 1340, barTop, Math.max(14, 900 * stat.level), 14, 7);
        context.fill();
    });

    // Her constellation, if she made one; otherwise a sprinkle of stars.
    const x = 2340;
    const width = 920;
    context.fillStyle = INK;
    roundRect(context, x, top - 30, width, height + 30, 44);
    context.fill();
    if (model.stars.length > 0) {
        drawConstellation(
            context,
            model.stars,
            { x: x + 90, y: top + 20, width: width - 180, height: height - 70 },
            { line: GOLD, star: '#fff5fa', glow: 'rgba(255, 170, 200, 0.55)', scale: 1.3 },
        );
    } else {
        const random = seeded(5);
        context.fillStyle = '#fff5fa';
        for (let i = 0; i < 26; i++) {
            star(
                context,
                x + 60 + random() * (width - 120),
                top + random() * (height - 40),
                8 + random() * 14,
            );
        }
    }
}

function card(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    tint: string,
) {
    context.fillStyle = 'rgba(255, 255, 255, 0.78)';
    roundRect(context, x, y - 30, width, height + 30, 44);
    context.fill();
    context.strokeStyle = INK;
    context.lineWidth = 5;
    context.stroke();

    // The label sits on the card's top edge, like a tab.
    context.font = sans(32, 800);
    const text = label.toUpperCase();
    const textWidth = context.measureText(text).width + 9 * (text.length - 1);
    const labelWidth = Math.min(width - 80, textWidth + 70);
    context.fillStyle = tint;
    roundRect(context, x + 40, y - 62, labelWidth, 62, 31);
    context.fill();
    context.stroke();
    context.fillStyle = INK;
    drawTracked(context, text, x + 40 + labelWidth / 2, y - 20, 9, 'center');
}

function footer(context: CanvasRenderingContext2D, model: CertificateModel) {
    const y = 2200;
    context.textAlign = 'left';
    context.fillStyle = SOFT;
    context.font = sans(30, 700);
    drawTracked(context, model.dateLabel.toUpperCase(), 260, y, 8);
    context.fillStyle = INK;
    context.font = sans(46, 600);
    context.fillText(model.date, 260, y + 62);

    context.fillStyle = SOFT;
    context.font = sans(30, 700);
    drawTracked(context, model.idLabel.toUpperCase(), 1000, y, 8);
    context.fillStyle = INK;
    context.font = sans(46, 600);
    context.fillText(model.id, 1000, y + 62);

    // Signed by hand.
    context.textAlign = 'center';
    context.fillStyle = PINK;
    const size = fitSize(context, model.signoff, 900, hand, 110);
    context.font = hand(size);
    context.fillText(model.signoff, 2300, y + 60);

    context.fillStyle = SOFT;
    const fine = fitSize(context, model.finePrint, 2600, serif, 32);
    context.font = serif(fine);
    context.fillText(model.finePrint, CENTER, CERT_HEIGHT - 168);
}

/** A rubber "approved" stamp, a bit crooked, as if pressed by hand. */
function stamp(context: CanvasRenderingContext2D, text: string, x: number, y: number) {
    context.save();
    context.translate(x, y);
    context.rotate(-0.2);
    context.globalAlpha = 0.8;
    context.strokeStyle = '#d8314f';
    context.fillStyle = '#d8314f';
    context.font = display(96);
    const width = context.measureText(text).width + 100;
    context.lineWidth = 11;
    roundRect(context, -width / 2, -86, width, 172, 28);
    context.stroke();
    context.lineWidth = 4;
    roundRect(context, -width / 2 + 20, -66, width - 40, 132, 18);
    context.stroke();
    context.textAlign = 'center';
    context.fillText(text, 0, 34);
    context.restore();
}

/** A sticker picture with a soft shadow, slightly tilted. */
function sticker(
    context: CanvasRenderingContext2D,
    image: CanvasImageSource,
    x: number,
    y: number,
    size: number,
    rotation: number,
) {
    context.save();
    context.translate(x + size / 2, y + size / 2);
    context.rotate(rotation);
    context.shadowColor = 'rgba(43, 31, 58, 0.25)';
    context.shadowBlur = 40;
    context.shadowOffsetY = 18;
    context.drawImage(image, -size / 2, -size / 2, size, size);
    context.restore();
}

/** A wiggly hand-drawn underline. */
function squiggle(context: CanvasRenderingContext2D, x: number, y: number, width: number) {
    context.strokeStyle = GOLD;
    context.lineWidth = 12;
    context.lineCap = 'round';
    context.beginPath();
    for (let i = 0; i <= 60; i++) {
        const px = x + (i / 60) * width;
        const py = y + Math.sin((i / 60) * Math.PI * 7) * 12;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
    }
    context.stroke();
}

/** A heart centred on (x, y), about `size` across, point down. */
function heart(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
    const k = size / 26;
    context.beginPath();
    context.moveTo(x, y + 10 * k);
    context.bezierCurveTo(x - 2 * k, y + 12 * k, x - 14 * k, y + 6 * k, x - 12 * k, y - 4 * k);
    context.bezierCurveTo(x - 10 * k, y - 12 * k, x - 2 * k, y - 12 * k, x, y - 5 * k);
    context.bezierCurveTo(x + 2 * k, y - 12 * k, x + 10 * k, y - 12 * k, x + 12 * k, y - 4 * k);
    context.bezierCurveTo(x + 14 * k, y + 6 * k, x + 2 * k, y + 12 * k, x, y + 10 * k);
    context.fill();
}

function star(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
    context.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.45;
        const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
        context.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    context.closePath();
    context.fill();
}

function roundRect(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
}

/** A wax seal with a heart in the middle and words around the rim. */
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

    context.fillStyle = '#c9365c';
    context.beginPath();
    // A slightly lumpy edge, like real wax.
    for (let i = 0; i <= 48; i++) {
        const angle = (i / 48) * Math.PI * 2;
        const r = radius * (1 + Math.sin(i * 2.7) * 0.025 + Math.cos(i * 1.3) * 0.02);
        context.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    context.fill();

    context.strokeStyle = 'rgba(255, 220, 230, 0.65)';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = 'rgba(255, 232, 240, 0.95)';
    heart(context, 0, 0, radius * 0.7);

    context.textAlign = 'center';
    context.textBaseline = 'middle';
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
    const [art] = await Promise.all([loadCertificateArt(), loadCertificateFonts()]);
    const canvas = document.createElement('canvas');
    canvas.width = CERT_WIDTH;
    canvas.height = CERT_HEIGHT;
    drawCertificate(canvas.getContext('2d')!, model, 1, art);
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Certificate render failed'))),
            'image/jpeg',
            0.93,
        ),
    );
}
