import { AnimatePresence, m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { useJourney } from '../JourneyProvider';
import { useStage, type JarKind } from '../stage';
import { Eyebrow, FadeIn, Section, Title } from './Section';

/** The compliment jar: tap the jar (or the button) and a chit comes out. */
export function JarSection() {
    const { jar: copy } = useContent();
    const { state } = useJourney();
    const { jarKind, setJarKind, jarPull, pullFromJar } = useStage();
    const kinds: { id: JarKind; label: string }[] = [
        { id: 'compliment', label: copy.compliment },
        { id: 'roast', label: copy.roast },
    ];

    return (
        <Section id="jar">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="jar-title">{copy.title}</Title>
            <FadeIn delay={0.2}>
                <p className="mt-6 text-lg text-mist">{copy.body}</p>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <div
                        role="group"
                        aria-label={copy.modeLabel}
                        className="inline-flex border-b border-cream/20"
                    >
                        {kinds.map((kind) => (
                            <button
                                key={kind.id}
                                type="button"
                                aria-pressed={jarKind === kind.id}
                                onClick={() => setJarKind(kind.id)}
                                className={cx(
                                    '-mb-px min-h-11 border-b-2 px-3 text-sm font-semibold transition-colors',
                                    jarKind === kind.id
                                        ? 'border-marigold text-cream'
                                        : 'border-transparent text-mist hover:text-cream',
                                )}
                            >
                                {kind.label}
                            </button>
                        ))}
                    </div>
                    <Button size="lg" onClick={pullFromJar}>
                        {jarPull ? copy.again : copy.pull}
                    </Button>
                </div>
            </FadeIn>

            <div aria-live="polite" className="mt-8 min-h-36">
                <AnimatePresence mode="wait">
                    {jarPull && (
                        <m.figure
                            key={jarPull.count}
                            initial={{ opacity: 0, y: 30, rotate: -4 }}
                            animate={{ opacity: 1, y: 0, rotate: jarPull.count % 2 ? -1.2 : 1 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className={cx(
                                'relative px-6 py-5 font-serif text-xl leading-snug italic shadow-[0_20px_40px_-20px_rgb(0_0_0/0.8)]',
                                jarPull.kind === 'roast'
                                    ? 'bg-ember text-night'
                                    : 'bg-cream text-night',
                            )}
                        >
                            <blockquote>{jarPull.text}</blockquote>
                        </m.figure>
                    )}
                </AnimatePresence>
            </div>

            <p className="mt-6 text-sm text-mist tabular-nums">
                {fillTemplate(copy.counter, {
                    compliments: String(state.compliments),
                    roasts: String(state.roasts),
                })}
                {jarKind === 'roast' && <span className="mt-1 block">{copy.roastNote}</span>}
            </p>
        </Section>
    );
}
