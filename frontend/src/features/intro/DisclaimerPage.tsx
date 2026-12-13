import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router';

import { useContent } from '../../content/ContentProvider';
import { Button } from '../../ui/Button';
import { Container } from '../../ui/Container';
import { Eyebrow } from '../../ui/Eyebrow';
import { Reveal } from '../../ui/Reveal';

/** Prefetches the welcome scene's 3D chunk while she reads, so it's ready on arrival. */
const prefetchWelcomeScene = () => void import('./PaperScene').catch(() => {});

/**
 * The expectation-lowering disclaimer: a few self-aware lines, one playful
 * slider, and a single button forward. Never blocks progress.
 */
export function DisclaimerPage() {
    const { disclaimer } = useContent().intro;
    const navigate = useNavigate();
    const sliderId = useId();
    const [level, setLevel] = useState(disclaimer.slider.initial);
    const current = disclaimer.slider.levels[level] ?? disclaimer.slider.levels[0]!;

    useEffect(prefetchWelcomeScene, []);

    return (
        <main id="main" className="grid min-h-dvh items-center py-20">
            <Container width="text">
                <Reveal>
                    <Eyebrow className="text-berry">{disclaimer.eyebrow}</Eyebrow>
                    <h1 className="mt-6 text-title">{disclaimer.title}</h1>
                </Reveal>

                <div className="mt-8 grid gap-5 text-lg leading-relaxed text-ink-soft">
                    {disclaimer.paragraphs.map((paragraph, i) => (
                        <Reveal key={paragraph} delay={0.1 + i * 0.08}>
                            <p>{paragraph}</p>
                        </Reveal>
                    ))}
                </div>

                <Reveal delay={0.4}>
                    <div className="mt-12 rounded-[28px] border border-ink/10 bg-cream/60 p-6 shadow-paper sm:p-8">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <label htmlFor={sliderId} className="text-sm font-semibold">
                                {disclaimer.slider.label}
                            </label>
                            <span className="font-display text-xl text-berry italic">
                                {current.label}
                            </span>
                        </div>
                        <input
                            id={sliderId}
                            type="range"
                            min={0}
                            max={disclaimer.slider.levels.length - 1}
                            step={1}
                            value={level}
                            onChange={(e) => setLevel(Number(e.target.value))}
                            aria-valuetext={current.label}
                            className="mt-5 h-11 w-full cursor-pointer accent-berry"
                        />
                        {/* Polite live region: the response is read out as the slider moves. */}
                        <p aria-live="polite" className="mt-3 min-h-14 text-ink">
                            <AnimatePresence mode="wait" initial={false}>
                                <m.span
                                    key={level}
                                    className="block"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    {current.response}
                                </m.span>
                            </AnimatePresence>
                        </p>
                    </div>
                </Reveal>

                <Reveal delay={0.5}>
                    <div className="mt-10 flex flex-col items-start gap-5">
                        <Button size="lg" onClick={() => navigate('/hello/welcome')}>
                            {disclaimer.continue}
                        </Button>
                        <p className="max-w-md text-sm text-ink-soft">{disclaimer.footnote}</p>
                    </div>
                </Reveal>
            </Container>
        </main>
    );
}
