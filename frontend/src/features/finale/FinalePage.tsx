import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { useProgress } from '../../app/ProgressProvider';
import { useContent } from '../../content/ContentProvider';
import { CHAPTER_IDS } from '../../content/ids';
import { cx } from '../../lib/cx';
import { Button, ButtonLink } from '../../ui/Button';
import { Container } from '../../ui/Container';
import { Afterparty } from './Afterparty';
import { CertificateStep } from './CertificateStep';
import { Challenge } from './Challenge';

type Step = 'challenge' | 'certificate' | 'afterparty' | 'closing';
const STEPS = ['challenge', 'certificate', 'afterparty'] as const;

/**
 * The ending, at `/finale`: challenge → certificate → afterparty → closing.
 *
 * - It opens once all six chapters are done.
 * - Progress is saved: a return visit skips what's already done, and the certificate
 *   keeps its number and date.
 * - Each step change moves focus to the new heading and scrolls to the top.
 */
export function FinalePage() {
    const { finale } = useContent();
    const { progress, completeChallenge, finishFinale } = useProgress();
    const [step, setStep] = useState<Step>(() =>
        progress.finaleDone ? 'closing' : progress.challengeDone ? 'certificate' : 'challenge',
    );
    const [sent, setSent] = useState(false);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const previousStep = useRef(step);

    useEffect(() => {
        if (previousStep.current === step) return;
        previousStep.current = step;
        window.scrollTo({ top: 0 });
        headingRef.current?.focus({ preventScroll: true });
    }, [step]);

    const allChaptersDone = progress.completedChapters.length === CHAPTER_IDS.length;

    if (!allChaptersDone) {
        return (
            <main id="main" className="grid min-h-dvh place-items-center py-20">
                <Container width="text" className="text-center">
                    <h1 className="text-display">{finale.locked.title}</h1>
                    <p className="mt-4 text-lg text-ink-soft">{finale.locked.body}</p>
                    <ButtonLink to="/space" className="mt-8">
                        {finale.locked.back}
                    </ButtonLink>
                </Container>
            </main>
        );
    }

    const currentIndex = step === 'closing' ? STEPS.length : STEPS.indexOf(step);

    return (
        <main
            id="main"
            className="min-h-dvh bg-[radial-gradient(ellipse_at_top,var(--color-blush),transparent_60%)] pb-24"
        >
            <Container className="flex flex-wrap items-center justify-between gap-4 py-6">
                <Link
                    to="/space"
                    className="text-sm font-semibold text-berry underline-offset-4 hover:underline"
                >
                    <span aria-hidden>←</span> {finale.closing.toSite}
                </Link>
                <nav aria-label={finale.steps.label}>
                    <ol className="flex flex-wrap gap-2 text-xs font-semibold">
                        {STEPS.map((id, i) => (
                            <li
                                key={id}
                                aria-current={i === currentIndex ? 'step' : undefined}
                                className={cx(
                                    'rounded-full px-3 py-1.5',
                                    i === currentIndex
                                        ? 'bg-berry text-ivory'
                                        : i < currentIndex
                                          ? 'bg-ivory/80 text-berry'
                                          : 'bg-ivory/40 text-ink-soft',
                                )}
                            >
                                {i < currentIndex && <span aria-hidden>✓ </span>}
                                {finale.steps[id]}
                            </li>
                        ))}
                    </ol>
                </nav>
            </Container>

            <Container width={step === 'certificate' ? 'wide' : 'text'} className="pt-10 sm:pt-16">
                {step === 'challenge' && (
                    <>
                        <h1 ref={headingRef} tabIndex={-1} className="text-display">
                            {finale.challenge.title}
                        </h1>
                        <p className="mt-4 mb-12 max-w-xl text-lg text-ink-soft">
                            {finale.challenge.intro}
                        </p>
                        <Challenge
                            onDone={() => {
                                completeChallenge();
                                setStep('certificate');
                            }}
                        />
                    </>
                )}

                {step === 'certificate' && progress.certificate && (
                    <CertificateStep
                        certificate={progress.certificate}
                        headingRef={headingRef}
                        onContinue={() => setStep('afterparty')}
                    />
                )}

                {step === 'afterparty' && (
                    <Afterparty
                        headingRef={headingRef}
                        onDone={(wasSent) => {
                            setSent(wasSent);
                            finishFinale();
                            setStep('closing');
                        }}
                    />
                )}

                {step === 'closing' && (
                    <div className="py-10 text-center">
                        {sent && (
                            <p role="status" className="mb-8 text-sm font-semibold text-berry">
                                ✓ {finale.closing.sent}
                            </p>
                        )}
                        <h1
                            ref={headingRef}
                            tabIndex={-1}
                            className="mx-auto max-w-xl font-display text-3xl leading-snug text-balance sm:text-4xl"
                        >
                            {finale.closing.text}
                        </h1>
                        <div className="mt-12 flex flex-wrap justify-center gap-3">
                            {progress.certificate && (
                                <Button variant="secondary" onClick={() => setStep('certificate')}>
                                    {finale.closing.again}
                                </Button>
                            )}
                            <ButtonLink to="/space" variant="quiet">
                                {finale.closing.toSite}
                            </ButtonLink>
                        </div>
                    </div>
                )}
            </Container>
        </main>
    );
}
