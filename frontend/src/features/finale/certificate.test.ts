import { PDFDocument, PDFPage } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';

import { siteContentSchema } from '../../content/schema';
import { realContent } from '../../test/mockApi';
import { certificateModel, formatIssueDate } from './certificate';
import { buildCertificatePdf, PAGE_HEIGHT, PAGE_WIDTH, pdfSafe } from './certificatePdf';

const content = siteContentSchema.parse(realContent);
const certificate = { id: 'SN-2026-7KQ4-M9XD', issuedAt: '2026-12-13T10:00:00.000Z' };
const model = certificateModel(content, certificate);

describe('certificate content', () => {
    it('names her, is signed Sisis, and carries the date and number', () => {
        expect(model.name).toBe(content.meta.recipientName);
        expect(model.issuer).toBe('Sisis');
        expect(model.date).toBe('13 December 2026');
        expect(model.id).toBe(certificate.id);
        expect(`${model.smallTitle} ${model.largeTitle}`).toBe('Certificate of Best Friendship');
    });

    it('formats the date the same in every time zone', () => {
        expect(formatIssueDate('2026-12-31T23:30:00.000Z')).toBe('31 December 2026');
    });
});

describe('certificate PDF', () => {
    it('is a real one-page A4 landscape PDF with the certificate text in it', async () => {
        const drawn: string[] = [];
        const drawText = PDFPage.prototype.drawText;
        vi.spyOn(PDFPage.prototype, 'drawText').mockImplementation(function (
            this: PDFPage,
            text,
            options,
        ) {
            drawn.push(text);
            return drawText.call(this, text, options);
        });

        const bytes = await buildCertificatePdf(model);

        expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
        const pdf = await PDFDocument.load(bytes);
        expect(pdf.getPageCount()).toBe(1);
        const { width, height } = pdf.getPage(0).getSize();
        expect(width).toBeCloseTo(PAGE_WIDTH);
        expect(height).toBeCloseTo(PAGE_HEIGHT);
        expect(pdf.getTitle()).toBe('Certificate of Best Friendship');

        const text = drawn.join(' ');
        for (const part of [model.name, model.date, model.issuer, model.id, model.largeTitle]) {
            expect(text).toContain(part);
        }
        // The citation is wrapped across lines, but all of it is there.
        expect(text.replace(/\s+/g, ' ')).toContain(model.body);
    });

    it('keeps typographic punctuation and drops what the PDF fonts cannot show', () => {
        expect(pdfSafe('It’s “fine” – really… 🎉')).toBe('It’s “fine” – really… ');
        expect(pdfSafe('Café')).toBe('Café');
    });
});
