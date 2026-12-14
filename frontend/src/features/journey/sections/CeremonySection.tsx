import { useCallback, useEffect, useRef, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { Button } from '../../../ui/Button';
import { useJourney } from '../JourneyProvider';
import { CertificateView } from './CertificateView';
import { HoldToSeal } from './HoldToSeal';
import { Eyebrow, FadeIn, Section, Title } from './Section';

/**
 * Instead of a quiz, a small ritual: she presses the seal herself. Sealing
 * asks the server for her certificate number, then the certificate appears.
 */
export function CeremonySection() {
    const { ceremony: copy } = useContent();
    const { state, update, certificate, issueCertificate } = useJourney();
    const [issue, setIssue] = useState<'idle' | 'working' | 'failed'>('idle');
    const asked = useRef(false);

    const requestNumber = useCallback(() => {
        setIssue('working');
        issueCertificate()
            .then(() => setIssue('idle'))
            .catch((error: unknown) => {
                console.error('Certificate number failed', error);
                setIssue('failed');
            });
    }, [issueCertificate]);

    const seal = useCallback(() => {
        asked.current = true;
        update((s) => ({ ...s, sealed: true }));
        requestNumber();
    }, [update, requestNumber]);

    // Sealed on another visit (or device) but no number here yet: fetch it quietly, once.
    useEffect(() => {
        if (!state.sealed || certificate || asked.current) return;
        asked.current = true;
        issueCertificate().catch(() => setIssue('failed'));
    }, [state.sealed, certificate, issueCertificate]);

    return (
        <Section id="ceremony" layout="flow" className="max-lg:pt-[48svh] lg:min-h-[130svh]">
            <div className="max-w-xl lg:max-w-[min(36rem,44vw)]">
                <Eyebrow>{copy.eyebrow}</Eyebrow>
                <Title id="ceremony-title">{copy.title}</Title>
                <FadeIn delay={0.2}>
                    <p className="mt-6 text-lg text-mist">{copy.body}</p>
                    <div className="mt-10" aria-live="polite">
                        {!state.sealed ? (
                            <HoldToSeal
                                label={copy.hold}
                                holdingLabel={copy.holding}
                                onSealed={seal}
                            />
                        ) : (
                            <p className="font-serif text-2xl text-cream italic">{copy.done}</p>
                        )}
                        {issue === 'working' && (
                            <p className="mt-3 text-sm text-mist">{copy.issuing}</p>
                        )}
                        {issue === 'failed' && (
                            <div role="alert" className="mt-3">
                                <p className="text-ember">{copy.issueFailed}</p>
                                <Button variant="quiet" className="mt-2" onClick={requestNumber}>
                                    {copy.retry}
                                </Button>
                            </div>
                        )}
                    </div>
                </FadeIn>
            </div>
            {state.sealed && certificate && (
                <div className="max-w-4xl">
                    <CertificateView certificate={certificate} />
                </div>
            )}
        </Section>
    );
}
