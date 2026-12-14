import { AnimatePresence, m } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { Button } from '../../../ui/Button';
import { Kitty } from '../../../ui/Kitty';
import { Confetti } from '../../../ui/Confetti';
import { useJourney } from '../JourneyProvider';
import { achievements } from '../keepsakes/achievements';
import { CertificateView } from './CertificateView';
import { HoldToSeal } from './HoldToSeal';
import { Eyebrow, FadeIn, Section, Title } from './Section';

/** How far into the press each achievement unlocks. */
const THRESHOLDS = [0.22, 0.5, 0.78];

/**
 * Instead of a quiz, a small ceremony: she presses and holds the seal, and
 * her achievements (from what she actually did on the way) unlock one by one
 * as it fills. When it's sealed: confetti, a final achievement, and the
 * certificate, whose number comes from the server.
 */
export function CeremonySection() {
    const content = useContent();
    const copy = content.ceremony;
    const { state, update, certificate, issueCertificate } = useJourney();
    const [issue, setIssue] = useState<'idle' | 'working' | 'failed'>('idle');
    const [unlocked, setUnlocked] = useState(state.sealed ? THRESHOLDS.length + 1 : 0);
    const [celebrating, setCelebrating] = useState(false);
    const asked = useRef(false);
    const list = useMemo(() => achievements(content, state), [content, state]);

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
        setUnlocked(THRESHOLDS.length + 1);
        setCelebrating(true);
        update((s) => ({ ...s, sealed: true }));
        requestNumber();
    }, [update, requestNumber]);

    // Unlocked achievements stay unlocked, even if she lets go for a moment.
    const onProgress = useCallback((progress: number) => {
        const reached = THRESHOLDS.filter((t) => progress >= t).length;
        setUnlocked((current) => Math.max(current, reached));
    }, []);

    const stopCelebrating = useCallback(() => setCelebrating(false), []);

    // Sealed on another visit (or device) but no number here yet: fetch it quietly, once.
    useEffect(() => {
        if (!state.sealed || certificate || asked.current) return;
        asked.current = true;
        issueCertificate().catch(() => setIssue('failed'));
    }, [state.sealed, certificate, issueCertificate]);

    const shown = [...list, content.achievements.final].slice(
        0,
        state.sealed ? THRESHOLDS.length + 1 : unlocked,
    );

    return (
        <Section
            id="ceremony"
            layout="flow"
            className="pt-[clamp(6rem,22svh,12rem)] max-lg:pt-[44svh]"
        >
            <div className="grid gap-8 lg:max-w-[min(36rem,44vw)]">
                <div>
                    <Eyebrow>{copy.eyebrow}</Eyebrow>
                    <Title id="ceremony-title">{copy.title}</Title>
                    <FadeIn delay={0.2}>
                        <p className="mt-5 text-lg text-mist">{copy.body}</p>
                    </FadeIn>
                </div>

                <div className="flex flex-wrap items-start gap-x-8 gap-y-6" aria-live="polite">
                    {!state.sealed ? (
                        <div className="flex items-end gap-2">
                            <HoldToSeal
                                label={copy.hold}
                                holdingLabel={copy.holding}
                                onSealed={seal}
                                onProgress={onProgress}
                            />
                            {/* A drumroll while she holds. */}
                            <Kitty
                                spot="ceremony"
                                mood="idle"
                                className="-ml-3 size-[clamp(4rem,10svh,5.5rem)] shrink-0"
                            />
                        </div>
                    ) : (
                        <div className="flex max-w-[11rem] flex-col items-start gap-1">
                            <Kitty
                                spot="ceremony"
                                mood="happy"
                                className="size-[clamp(5rem,13svh,7rem)]"
                            />
                            <p className="font-hand text-3xl leading-tight text-cream">
                                {copy.done}
                            </p>
                        </div>
                    )}
                    <ol className="grid min-w-0 flex-1 basis-60 gap-2">
                        <AnimatePresence initial={false}>
                            {shown.map((text, i) => (
                                <m.li
                                    key={text}
                                    initial={{ opacity: 0, x: -16, scale: 0.9 }}
                                    animate={{ opacity: 1, x: 0, scale: 1 }}
                                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                                    className="flex items-center gap-3 rounded-2xl border border-cream/15 bg-dusk/80 px-4 py-2.5 backdrop-blur"
                                >
                                    <span
                                        aria-hidden
                                        className="grid size-8 shrink-0 place-items-center rounded-full bg-marigold text-sm text-night"
                                    >
                                        {i === THRESHOLDS.length ? '🏆' : '★'}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-[0.65rem] font-bold tracking-[0.2em] text-marigold uppercase">
                                            {copy.unlocked}
                                        </span>
                                        <span className="block text-sm leading-snug">{text}</span>
                                    </span>
                                </m.li>
                            ))}
                        </AnimatePresence>
                    </ol>
                </div>

                {issue === 'working' && <p className="text-sm text-mist">{copy.issuing}</p>}
                {issue === 'failed' && (
                    <div role="alert">
                        <p className="text-ember">{copy.issueFailed}</p>
                        <Button variant="quiet" className="mt-2" onClick={requestNumber}>
                            {copy.retry}
                        </Button>
                    </div>
                )}
            </div>

            {state.sealed && certificate && (
                <m.div
                    initial={{ opacity: 0, y: 40, rotate: -2, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.3 }}
                    className="max-w-4xl"
                >
                    <CertificateView certificate={certificate} />
                </m.div>
            )}
            {celebrating && <Confetti onDone={stopCelebrating} />}
        </Section>
    );
}
