import { useEffect, useMemo, useRef, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { downloadBlob } from '../../../lib/download';
import { Button } from '../../../ui/Button';
import { useJourney } from '../JourneyProvider';
import type { Certificate } from '../journeyState';
import {
    CERT_HEIGHT,
    CERT_WIDTH,
    drawCertificate,
    loadCertificateArt,
    loadCertificateFonts,
} from '../keepsakes/certificateArt';
import { certificateModel } from '../keepsakes/certificateModel';

const PREVIEW_SCALE = 0.4;

/** The finished certificate: a live preview (the same drawing as the PDF) and the download. */
export function CertificateView({ certificate }: { certificate: Certificate }) {
    const content = useContent();
    const { state } = useJourney();
    const copy = content.certificate;
    const model = useMemo(
        () => certificateModel(content, state, certificate),
        [content, state, certificate],
    );
    const canvas = useRef<HTMLCanvasElement>(null);
    const [status, setStatus] = useState<'idle' | 'working' | 'failed'>('idle');

    useEffect(() => {
        let cancelled = false;
        void Promise.all([loadCertificateArt(), loadCertificateFonts()]).then(([art]) => {
            const context = canvas.current?.getContext('2d');
            if (!cancelled && context) drawCertificate(context, model, PREVIEW_SCALE, art);
        });
        return () => {
            cancelled = true;
        };
    }, [model]);

    const download = async () => {
        setStatus('working');
        try {
            const { buildCertificatePdf } = await import('../keepsakes/certificatePdf');
            const pdf = await buildCertificatePdf(model);
            downloadBlob(pdf, `certificate-${model.id}.pdf`);
            track('keepsake', 'downloaded the certificate');
            setStatus('idle');
        } catch (error) {
            console.error('Certificate PDF failed', error);
            setStatus('failed');
        }
    };

    return (
        <figure className="mt-12">
            <canvas
                ref={canvas}
                width={Math.round(CERT_WIDTH * PREVIEW_SCALE)}
                height={Math.round(CERT_HEIGHT * PREVIEW_SCALE)}
                role="img"
                aria-label={`${copy.previewLabel}: ${model.smallTitle} ${model.largeTitle}, ${model.name}. ${model.titles.join(', ')}. ${model.achievements.join(' ')}`}
                className="block h-auto w-full shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)]"
            />
            <figcaption className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button size="lg" onClick={download} disabled={status === 'working'}>
                    {status === 'working' ? copy.downloading : copy.download}
                </Button>
                <span className="text-sm text-mist">{copy.printNote}</span>
            </figcaption>
            {status === 'failed' && (
                <p role="alert" className="mt-3 text-ember">
                    {copy.failed}
                </p>
            )}
        </figure>
    );
}
