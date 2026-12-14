import { PDFDocument } from 'pdf-lib';

import { renderCertificateImage } from './certificateArt';
import type { CertificateModel } from './certificateModel';

/** A4 landscape, in PDF points. */
const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = 595.28;

/**
 * The certificate as a one-page A4 PDF. The page is the 300 dpi drawing from
 * `certificateArt`, so it prints sharp and uses the site's own fonts. This
 * module (and pdf-lib) is only loaded when she presses download.
 */
export async function buildCertificatePdf(model: CertificateModel): Promise<Blob> {
    const image = await renderCertificateImage(model);
    const pdf = await PDFDocument.create();
    pdf.setTitle(`${model.smallTitle} ${model.largeTitle}: ${model.name}`);
    pdf.setAuthor(model.signoff);
    pdf.setCreator('Something Nothing');
    pdf.setProducer('Something Nothing');

    const jpeg = await pdf.embedJpg(await image.arrayBuffer());
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    page.drawImage(jpeg, { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT });

    const bytes = await pdf.save();
    return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
