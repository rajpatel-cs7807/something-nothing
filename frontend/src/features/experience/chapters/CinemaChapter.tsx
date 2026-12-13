import { AnimatePresence, m, useInView } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { Button } from '../../../ui/Button';

/** How long each frame of a scene stays on screen. */
export const FRAME_MS = 2600;

/** Three entrance styles, cycled per frame so a scene doesn't feel mechanical. */
const FRAME_STYLES = [
    { initial: { opacity: 0, filter: 'blur(10px)' }, animate: { opacity: 1, filter: 'blur(0px)' } },
    { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 } },
    { initial: { opacity: 0, scale: 1.08 }, animate: { opacity: 1, scale: 1 } },
] as const;

/**
 * Chapter 4: the Mini Cinema. Each "feature" is a short sequence of animated
 * typography, entirely original, with no video files.
 *
 * - Nothing plays until she presses Play; there is no sound.
 * - Playback pauses automatically while the screen is scrolled out of view.
 * - A transcript gives the full text at any time (captions, in effect).
 */
export function CinemaChapter() {
    const { cinema } = useContent();
    const { scenes, labels } = cinema;
    const [sceneIndex, setSceneIndex] = useState(0);
    // -1 = poster (not started), 0..n-1 = frame showing, n = ended.
    const [frame, setFrame] = useState(-1);
    const [playing, setPlaying] = useState(false);
    const [showTranscript, setShowTranscript] = useState(false);
    const screenRef = useRef<HTMLDivElement>(null);
    const inView = useInView(screenRef, { amount: 0.4 });
    const transcriptId = useId();

    const scene = scenes[sceneIndex]!;
    const ended = frame >= scene.frames.length;
    const running = playing && inView && !ended;

    // Advance one frame at a time while running.
    useEffect(() => {
        if (!running) return;
        const timer = window.setTimeout(() => {
            const next = frame + 1;
            setFrame(next);
            if (next >= scene.frames.length) setPlaying(false);
        }, FRAME_MS);
        return () => window.clearTimeout(timer);
    }, [running, frame, scene.frames.length]);

    const play = () => {
        if (frame === -1 || ended) setFrame(0);
        setPlaying(true);
    };

    const chooseScene = (index: number) => {
        setSceneIndex(index);
        setFrame(-1);
        setPlaying(false);
    };

    return (
        <div>
            <p className="max-w-xl text-lg text-ivory/75">{cinema.intro}</p>

            {/* The screen. */}
            <div
                ref={screenRef}
                className="relative mt-10 aspect-[4/3] overflow-hidden rounded-[20px] bg-[#1f0b12] shadow-[0_0_80px_-10px_rgb(239_211_203/0.25)] ring-1 ring-ivory/10 sm:aspect-video"
            >
                {/* Soft projector glow. */}
                <div
                    aria-hidden
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgb(239_211_203/0.14),transparent_65%)]"
                />
                <div
                    aria-live="polite"
                    className="relative grid size-full place-items-center px-8 text-center"
                >
                    <AnimatePresence mode="wait">
                        {frame === -1 ? (
                            <m.div
                                key="poster"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            >
                                <p className="text-xs font-semibold tracking-[0.3em] text-blush uppercase">
                                    {labels.nowShowing}
                                </p>
                                <p className="mt-4 font-display text-4xl text-ivory italic sm:text-6xl">
                                    {scene.title}
                                </p>
                                <p className="mt-3 text-sm text-ivory/60">{scene.runtime}</p>
                            </m.div>
                        ) : ended ? (
                            <m.p
                                key="ended"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="font-display text-3xl text-blush italic"
                            >
                                {labels.ended}
                            </m.p>
                        ) : (
                            <m.p
                                key={`${scene.id}-${frame}`}
                                {...FRAME_STYLES[frame % FRAME_STYLES.length]}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                className={cx(
                                    'max-w-3xl font-display text-ivory',
                                    frame === 0 ? 'text-5xl sm:text-7xl' : 'text-3xl sm:text-5xl',
                                )}
                            >
                                {scene.frames[frame]}
                            </m.p>
                        )}
                    </AnimatePresence>
                </div>

                {/* Progress ticks, one per frame. */}
                <div aria-hidden className="absolute inset-x-8 bottom-5 flex gap-1.5">
                    {scene.frames.map((_, i) => (
                        <span
                            key={i}
                            className={cx(
                                'h-0.5 flex-1 rounded-full transition-colors duration-500',
                                i <= frame ? 'bg-blush' : 'bg-ivory/15',
                            )}
                        />
                    ))}
                </div>
            </div>

            {/* Controls. */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
                {ended ? (
                    <Button onClick={play}>{labels.replay}</Button>
                ) : playing ? (
                    <Button onClick={() => setPlaying(false)}>{labels.pause}</Button>
                ) : (
                    <Button onClick={play}>{labels.play}</Button>
                )}
                <Button
                    variant="quiet"
                    className="text-blush"
                    aria-expanded={showTranscript}
                    aria-controls={transcriptId}
                    onClick={() => setShowTranscript((shown) => !shown)}
                >
                    {showTranscript ? labels.hideTranscript : labels.transcript}
                </Button>
            </div>

            {showTranscript && (
                <ol
                    id={transcriptId}
                    aria-label={labels.transcript}
                    className="mt-4 grid max-w-xl list-inside list-decimal gap-1 text-ivory/80"
                >
                    {scene.frames.map((line, i) => (
                        <li key={i}>{line}</li>
                    ))}
                </ol>
            )}

            {/* Scene picker. */}
            <ul className="mt-10 grid gap-3 sm:grid-cols-3">
                {scenes.map((s, i) => (
                    <li key={s.id}>
                        <button
                            type="button"
                            aria-pressed={i === sceneIndex}
                            onClick={() => chooseScene(i)}
                            className={cx(
                                'w-full rounded-2xl border px-5 py-4 text-left transition-colors',
                                i === sceneIndex
                                    ? 'border-blush/60 bg-ivory/10'
                                    : 'border-ivory/15 hover:border-ivory/40',
                            )}
                        >
                            <span className="block font-display text-lg text-ivory italic">
                                {s.title}
                            </span>
                            <span className="text-sm text-ivory/60">{s.runtime}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
