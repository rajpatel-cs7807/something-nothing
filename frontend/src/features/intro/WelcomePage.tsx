import { m, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { useProgress } from '../../app/ProgressProvider';
import { useContent } from '../../content/ContentProvider';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';
import { Eyebrow } from '../../ui/Eyebrow';
import { WelcomeBackdrop } from './WelcomeBackdrop';

const EASE = [0.22, 1, 0.36, 1] as const;

// Timeline, in seconds. The greeting types in letter by letter, then the lines, then Enter.
const T = { eyebrow: 0.3, greeting: 0.7, letter: 0.045, lines: 2.1, line: 0.35, enter: 3.0 };

/**
 * Short, skippable welcome: a letter-by-letter greeting over the paper backdrop.
 * No sound. With reduced motion (or after Skip) everything appears at once.
 */
export function WelcomePage() {
    const { meta, intro } = useContent();
    const { welcome } = intro;
    const navigate = useNavigate();
    const { markIntroSeen } = useProgress();
    const reducedMotion = useReducedMotion();
    const [skipped, setSkipped] = useState(false);
    const instant = skipped || Boolean(reducedMotion);
    const [timelineDone, setTimelineDone] = useState(false);
    const enterReady = instant || timelineDone;
    const enterRef = useRef<HTMLButtonElement>(null);

    const greeting = fillTemplate(welcome.greeting, { name: meta.recipientName });

    // Reveal the Enter button when the timeline finishes (unless already instant).
    useEffect(() => {
        if (instant) return;
        const timer = window.setTimeout(() => setTimelineDone(true), T.enter * 1000);
        return () => window.clearTimeout(timer);
    }, [instant]);

    // Skipping removes the Skip button, so hand keyboard focus to Enter.
    useEffect(() => {
        if (skipped) enterRef.current?.focus();
    }, [skipped]);

    const enter = () => {
        markIntroSeen();
        navigate('/space');
    };

    /** Motion props for one timeline step; `false` initial = render in final state. */
    const step = (
        delay: number,
        from: Record<string, number | string> = { opacity: 0, y: 14 },
    ) => ({
        initial: instant ? false : from,
        animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
        transition: { duration: 0.8, delay, ease: EASE },
    });

    return (
        <main
            id="main"
            className="relative isolate grid min-h-dvh place-items-center overflow-hidden"
        >
            <WelcomeBackdrop />

            {!enterReady && (
                <button
                    type="button"
                    onClick={() => setSkipped(true)}
                    className="absolute top-5 right-5 z-10 min-h-11 rounded-full px-4 text-sm font-medium text-ink-soft hover:text-berry"
                >
                    {welcome.skip}
                </button>
            )}

            {/* Re-keyed on skip so every element re-mounts in its final state. */}
            <div key={instant ? 'instant' : 'play'} className="relative z-10 px-6 text-center">
                <m.div {...step(T.eyebrow)}>
                    <Eyebrow className="justify-center text-berry">{welcome.eyebrow}</Eyebrow>
                </m.div>

                <h1 className="mt-6 text-display">
                    <span className="sr-only">{greeting}</span>
                    <span aria-hidden>
                        {[...greeting].map((char, i) => (
                            <m.span
                                key={i}
                                className="inline-block whitespace-pre"
                                {...step(T.greeting + i * T.letter, {
                                    opacity: 0,
                                    y: 22,
                                    filter: 'blur(8px)',
                                })}
                            >
                                {char}
                            </m.span>
                        ))}
                    </span>
                </h1>

                <div className="mx-auto mt-8 grid max-w-xl gap-2 text-lg text-ink-soft">
                    {welcome.lines.map((line, i) => (
                        <m.p key={line} {...step(T.lines + i * T.line)}>
                            {line}
                        </m.p>
                    ))}
                </div>

                <div className="mt-12 min-h-14">
                    {enterReady && (
                        <m.div
                            initial={instant ? false : { opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.6, ease: EASE }}
                        >
                            <Button ref={enterRef} size="lg" onClick={enter}>
                                {welcome.enter}
                            </Button>
                        </m.div>
                    )}
                </div>
            </div>
        </main>
    );
}
