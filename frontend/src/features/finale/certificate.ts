import type { SiteContent } from '../../content/schema';
import type { Certificate } from '../../lib/progress';

/**
 * Everything printed on the certificate, worked out once and shared by the
 * on-screen preview and the PDF, so the two can't drift apart.
 */
export interface CertificateModel {
    smallTitle: string;
    largeTitle: string;
    presented: string;
    name: string;
    body: string;
    terms: string;
    dateLabel: string;
    date: string;
    issuerLabel: string;
    issuer: string;
    idLabel: string;
    id: string;
    seal: string;
}

export const CERTIFICATE_FILE_NAME = 'certificate-of-best-friendship.pdf';

/** "13 December 2026": unambiguous wherever it's read. */
export function formatIssueDate(iso: string): string {
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(iso));
}

export function certificateModel(content: SiteContent, certificate: Certificate): CertificateModel {
    const copy = content.finale.certificate;
    return {
        smallTitle: copy.smallTitle,
        largeTitle: copy.largeTitle,
        presented: copy.presented,
        name: content.meta.recipientName,
        body: copy.body,
        terms: copy.terms,
        dateLabel: copy.dateLabel,
        date: formatIssueDate(certificate.issuedAt),
        issuerLabel: copy.issuerLabel,
        issuer: content.meta.signature,
        idLabel: copy.idLabel,
        id: certificate.id,
        seal: copy.seal,
    };
}
