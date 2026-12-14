import { AnimatePresence, m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { useJourney } from '../JourneyProvider';
import { MOOD_LIGHT } from '../world/palette';
import { Eyebrow, FadeIn, Section, Title } from './Section';

/** Vibe check: her pick recolours the orb and the light across the world. */
export function Mood() {
    const { mood: copy } = useContent();
    const { state, update } = useJourney();
    const picked = copy.options.find((option) => option.id === state.mood);

    return (
        <Section id="mood">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="mood-title">{copy.title}</Title>
            <FadeIn delay={0.2}>
                <p className="mt-6 text-lg text-mist">{copy.body}</p>
                <div
                    className="mt-8 flex flex-wrap gap-3"
                    role="group"
                    aria-labelledby="mood-title"
                >
                    {copy.options.map((option) => {
                        const active = option.id === state.mood;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => update((s) => ({ ...s, mood: option.id }))}
                                className={cx(
                                    'group inline-flex min-h-12 items-center gap-3 rounded-full border px-5 text-sm font-semibold transition-colors duration-200',
                                    active
                                        ? 'border-cream bg-cream text-night'
                                        : 'border-cream/25 text-cream hover:border-cream/70',
                                )}
                            >
                                <span
                                    aria-hidden
                                    className="size-2.5 rounded-full"
                                    style={{ backgroundColor: MOOD_LIGHT[option.id] }}
                                />
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </FadeIn>
            <div aria-live="polite" className="mt-8 min-h-16">
                <AnimatePresence mode="wait">
                    {picked && (
                        <m.p
                            key={picked.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.35 }}
                            className="font-serif text-2xl text-cream italic"
                        >
                            {picked.reply}
                        </m.p>
                    )}
                </AnimatePresence>
            </div>
        </Section>
    );
}
