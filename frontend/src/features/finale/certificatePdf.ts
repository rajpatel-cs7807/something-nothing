/**
 * Draws the certificate as a real, vector A4 PDF with pdf-lib.
 *
 * - It uses the PDF standard fonts (Times and Helvetica), which every PDF viewer has
 *   built in. Nothing is embedded, so the file is tiny and renders the same on desktop
 *   and mobile viewers.
 * - The text is real text: selectable, searchable and sharp when printed.
 *
 * This module is imported only when she presses "Download PDF", so pdf-lib never
 * weighs on page load.
 */
import {
    PDFDocument,
    StandardFonts,
    degrees,
    rgb,
    setCharacterSpacing,
    type PDFFont,
    type PDFPage,
} from 'pdf-lib';

import type { CertificateModel } from './certificate';

/** A4 landscape, in PDF points. */
export const PAGE_WIDTH = 841.89;
export const PAGE_HEIGHT = 595.28;

const hex = (value: string) => {
    const n = parseInt(value.slice(1), 16);
    return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

// The site palette (see styles/index.css).
const IVORY = hex('#fbf6ee');
const BLUSH = hex('#efd3cb');
const ROSE = hex('#c48a8a');
const BERRY = hex('#7a2e45');
const INK = hex('#3a1621');
const INK_SOFT = hex('#6e4e56');

/**
 * The standard fonts only cover the WinAnsi character set. Typographic quotes,
 * dashes and bullets are in it; anything else (emoji, for example) is dropped
 * rather than breaking the download.
 */
/** Typographic quotes, en and em dashes, bullet and ellipsis: all in WinAnsi. */
const WIN_ANSI_EXTRAS = [0x2018, 0x2019, 0x201c, 0x201d, 0x2013, 0x2014, 0x2022, 0x2026];

export function pdfSafe(text: string): string {
    return [...text.normalize('NFC')]
        .filter((char) => {
            const code = char.codePointAt(0)!;
            return (
                (code >= 0x20 && code <= 0x7e) ||
                (code >= 0xa0 && code <= 0xff) ||
                WIN_ANSI_EXTRAS.includes(code)
            );
        })
        .join('');
}

interface TextStyle {
    font: PDFFont;
    size: number;
    color: ReturnType<typeof rgb>;
    /** Extra space between letters, in points. */
    tracking?: number;
}

function textWidth(text: string, { font, size, tracking = 0 }: TextStyle) {
    return font.widthOfTextAtSize(text, size) + tracking * Math.max(0, text.length - 1);
}

/** Draws one line centred on `cx`. */
function centred(page: PDFPage, raw: string, cx: number, y: number, style: TextStyle) {
    const text = pdfSafe(raw);
    const x = cx - textWidth(text, style) / 2;
    if (style.tracking) page.pushOperators(setCharacterSpacing(style.tracking));
    page.drawText(text, { x, y, font: style.font, size: style.size, color: style.color });
    if (style.tracking) page.pushOperators(setCharacterSpacing(0));
}

/** Greedy word wrap using real font metrics. */
export function wrap(text: string, maxWidth: number, style: TextStyle): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of pdfSafe(text).split(/\s+/).filter(Boolean)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && textWidth(candidate, style) > maxWidth) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }
    if (line) lines.push(line);
    return lines;
}

/** A small diamond ornament centred on (x, y). */
function diamond(page: PDFPage, x: number, y: number, r: number, color = ROSE) {
    page.drawSvgPath(`M 0 ${-r} L ${r} 0 L 0 ${r} L ${-r} 0 Z`, { x, y, color });
}

/** The round seal, with its text running around the edge. */
function seal(page: PDFPage, cx: number, cy: number, text: string, fonts: Fonts) {
    page.drawCircle({ x: cx, y: cy, size: 46, color: BERRY });
    page.drawCircle({ x: cx, y: cy, size: 41, borderColor: BLUSH, borderWidth: 0.6 });
    page.drawCircle({ x: cx, y: cy, size: 27, borderColor: BLUSH, borderWidth: 0.6 });

    const chars = [...pdfSafe(text)];
    const size = 6.4;
    const radius = 31.5;
    chars.forEach((char, i) => {
        // Clockwise from the top; each letter is turned to face outwards.
        const angle = Math.PI / 2 - (i / chars.length) * Math.PI * 2;
        const width = fonts.sansBold.widthOfTextAtSize(char, size);
        // Step back half a letter along the baseline so each letter is centred on its spot.
        const x = cx + radius * Math.cos(angle) - (width / 2) * Math.sin(angle);
        const y = cy + radius * Math.sin(angle) + (width / 2) * Math.cos(angle);
        page.drawText(char, {
            x,
            y,
            size,
            font: fonts.sansBold,
            color: IVORY,
            rotate: degrees((angle * 180) / Math.PI - 90),
        });
    });
    centred(page, 'SN', cx, cy - 7, { font: fonts.serifBoldItalic, size: 20, color: IVORY });
}

interface Fonts {
    serif: PDFFont;
    serifItalic: PDFFont;
    serifBoldItalic: PDFFont;
    sans: PDFFont;
    sansBold: PDFFont;
}

export async function buildCertificatePdf(model: CertificateModel): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    pdf.setTitle(pdfSafe(`${model.smallTitle} ${model.largeTitle}`));
    pdf.setSubject(pdfSafe(`${model.smallTitle} ${model.largeTitle}: ${model.name}`));
    pdf.setAuthor(pdfSafe(model.issuer));
    pdf.setCreator('Something Nothing');
    pdf.setProducer('Something Nothing');
    pdf.setCreationDate(new Date());

    const fonts: Fonts = {
        serif: await pdf.embedFont(StandardFonts.TimesRoman),
        serifItalic: await pdf.embedFont(StandardFonts.TimesRomanItalic),
        serifBoldItalic: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
        sans: await pdf.embedFont(StandardFonts.Helvetica),
        sansBold: await pdf.embedFont(StandardFonts.HelveticaBold),
    };

    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const cx = PAGE_WIDTH / 2;

    // Paper and a restrained double frame with corner ornaments.
    page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: IVORY });
    page.drawRectangle({
        x: 24,
        y: 24,
        width: PAGE_WIDTH - 48,
        height: PAGE_HEIGHT - 48,
        borderColor: BERRY,
        borderWidth: 1.4,
    });
    page.drawRectangle({
        x: 32,
        y: 32,
        width: PAGE_WIDTH - 64,
        height: PAGE_HEIGHT - 64,
        borderColor: ROSE,
        borderWidth: 0.5,
    });
    for (const [x, y] of [
        [32, 32],
        [PAGE_WIDTH - 32, 32],
        [32, PAGE_HEIGHT - 32],
        [PAGE_WIDTH - 32, PAGE_HEIGHT - 32],
    ] as const) {
        diamond(page, x, y, 5, BERRY);
    }

    // Title.
    centred(page, model.smallTitle.toUpperCase(), cx, 492, {
        font: fonts.sans,
        size: 11,
        color: BERRY,
        tracking: 4,
    });
    centred(page, model.largeTitle, cx, 438, {
        font: fonts.serifItalic,
        size: 54,
        color: BERRY,
    });
    page.drawLine({
        start: { x: cx - 110, y: 416 },
        end: { x: cx - 12, y: 416 },
        thickness: 0.6,
        color: ROSE,
    });
    page.drawLine({
        start: { x: cx + 12, y: 416 },
        end: { x: cx + 110, y: 416 },
        thickness: 0.6,
        color: ROSE,
    });
    diamond(page, cx, 416, 4);

    // Recipient.
    centred(page, model.presented, cx, 380, { font: fonts.serifItalic, size: 16, color: INK_SOFT });
    centred(page, model.name, cx, 318, { font: fonts.serifBoldItalic, size: 60, color: INK });
    page.drawLine({
        start: { x: cx - 170, y: 304 },
        end: { x: cx + 170, y: 304 },
        thickness: 0.6,
        color: ROSE,
    });

    // Citation.
    const bodyStyle = { font: fonts.serif, size: 15, color: INK };
    wrap(model.body, 540, bodyStyle).forEach((line, i) => {
        centred(page, line, cx, 272 - i * 22, bodyStyle);
    });

    // Date (left), seal (centre), issuer (right).
    const footY = 124;
    const columns = [
        { x: 200, value: model.date, label: model.dateLabel, font: fonts.serif, size: 15 },
        {
            x: PAGE_WIDTH - 200,
            value: model.issuer,
            label: model.issuerLabel,
            font: fonts.serifItalic,
            size: 24,
        },
    ];
    for (const column of columns) {
        centred(page, column.value, column.x, footY + 8, {
            font: column.font,
            size: column.size,
            color: INK,
        });
        page.drawLine({
            start: { x: column.x - 95, y: footY },
            end: { x: column.x + 95, y: footY },
            thickness: 0.6,
            color: INK_SOFT,
        });
        centred(page, column.label.toUpperCase(), column.x, footY - 16, {
            font: fonts.sans,
            size: 7.5,
            color: INK_SOFT,
            tracking: 2,
        });
    }
    seal(page, cx, footY + 4, model.seal, fonts);

    // Small print.
    centred(page, model.terms, cx, 56, { font: fonts.serifItalic, size: 10, color: INK_SOFT });
    centred(page, `${model.idLabel.toUpperCase()} ${model.id}`, cx, 42, {
        font: fonts.sans,
        size: 7.5,
        color: INK_SOFT,
        tracking: 1.5,
    });

    return pdf.save();
}
