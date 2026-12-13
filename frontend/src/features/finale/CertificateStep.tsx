import { useState } from 'react';

import { useContent } from '../../content/ContentProvider';
import { downloadBlob } from '../../lib/download';
import type { Certificate } from '../../lib/progress';
import { Button } from '../../ui/Button';
import { Eyebrow } from '../../ui/Eyebrow';
import { CERTIFICATE_FILE_NAME, certificateModel } from './certificate';
import { CertificatePreview } from './CertificatePreview';

/** Shows the certificate, offers it as a PDF, then moves on to the afterparty. */
export function CertificateStep({
    certificate,
    headingRef,
    onContinue,
}: {
    certificate: Certificate;
    headingRef: React.Ref<HTMLHeadingElement>;
    onContinue: () => void;
}) {
    const content = useContent();
    const copy = content.finale.certificate;
    const model = certificateModel(content, certificate);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const download = async () => {
        setBusy(true);
        setFailed(false);
        try {
            // Loaded on demand: the PDF library is only needed at this moment.
            const { buildCertificatePdf } = await import('./certificatePdf');
            const bytes = await buildCertificatePdf(model);
            downloadBlob(
                new Blob([bytes as BlobPart], { type: 'application/pdf' }),
                CERTIFICATE_FILE_NAME,
            );
        } catch (error) {
            console.error('Certificate PDF failed', error);
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <Eyebrow className="text-berry">{copy.eyebrow}</Eyebrow>
            <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-display text-balance">
                {copy.title}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-ink-soft">{copy.lead}</p>

            <figure className="mt-10">
                <CertificatePreview model={model} />
            </figure>

            <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button size="lg" onClick={download} disabled={busy} aria-busy={busy}>
                    {busy ? copy.downloading : copy.download}
                </Button>
                <p className="text-sm text-ink-soft">{copy.printNote}</p>
            </div>
            <p role="alert" className="mt-3 min-h-6 text-sm text-berry-deep">
                {failed ? copy.failed : ''}
            </p>

            <Button variant="secondary" className="mt-6" onClick={onContinue}>
                {copy.continue} <span aria-hidden>→</span>
            </Button>
        </div>
    );
}
