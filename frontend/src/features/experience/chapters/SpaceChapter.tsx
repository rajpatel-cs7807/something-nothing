import { AnimatePresence, m } from 'motion/react';

import { useProgress } from '../../../app/ProgressProvider';
import { useContent } from '../../../content/ContentProvider';
import type { MoodId } from '../../../content/ids';
import { cx } from '../../../lib/cx';
import { nextChapter } from '../../../lib/progress';
import { scrollToId } from '../../../lib/scroll';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';

/** Each mood tints the orb with its own pair of palette colours. */
const MOOD_TINTS: Record<MoodId | 'none', [string, string]> = {
    none: ['#F2E8D9', '#EFD3CB'],
    good: ['#EFD3CB', '#C48A8A'],
    break: ['#B9AAD4', '#F2E8D9'],
    browsing: ['#F2E8D9', '#B9AAD4'],
    surprise: ['#C48A8A', '#7A2E45'],
};

/**
 * Chapter 1: a warm welcome and a mood picker. The mood only changes a colour
 * and a line of copy; it assumes nothing about her.
 */
export function SpaceChapter() {
    const { space, ui, chapters } = useContent();
    const { progress, setMood } = useProgress();
    const selected = space.moods.find((mood) => mood.id === progress.mood) ?? null;
    const [from, to] = MOOD_TINTS[selected?.id ?? 'none'];

    // Returning visitor with unfinished chapters further down: offer a shortcut.
    const resumeId = nextChapter(progress);
    const resume =
        progress.completedChapters.length > 0 && resumeId && resumeId !== 'space'
            ? chapters.find((chapter) => chapter.id === resumeId)
            : undefined;

    return (
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
                {resume && (
                    <div className="mb-10 flex flex-wrap items-center gap-3 rounded-2xl border border-berry/20 bg-blush/30 px-5 py-4">
                        <p className="text-sm">{ui.welcomeBack}</p>
                        <Button
                            variant="secondary"
                            onClick={() => scrollToId(`chapter-${resume.id}`)}
                        >
                            {fillTemplate(ui.jumpTo, { title: resume.title })}
                        </Button>
                    </div>
                )}

                <div className="grid max-w-xl gap-4 text-lg leading-relaxed text-ink-soft">
                    {space.body.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>

                <fieldset className="mt-12">
                    <legend className="font-display text-2xl">{space.moodPrompt}</legend>
                    <div className="mt-5 flex flex-wrap gap-3">
                        {space.moods.map((mood) => (
                            <label
                                key={mood.id}
                                className={cx(
                                    'cursor-pointer rounded-full border px-5 py-3 text-sm font-medium transition-colors',
                                    'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-berry',
                                    progress.mood === mood.id
                                        ? 'border-berry bg-berry text-ivory'
                                        : 'border-ink/15 bg-ivory hover:border-berry/50',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="mood"
                                    value={mood.id}
                                    checked={progress.mood === mood.id}
                                    onChange={() => setMood(mood.id)}
                                    className="sr-only"
                                />
                                {mood.label}
                            </label>
                        ))}
                    </div>
                    <p aria-live="polite" className="mt-6 min-h-14 max-w-md text-lg">
                        <AnimatePresence mode="wait" initial={false}>
                            {selected && (
                                <m.span
                                    key={selected.id}
                                    className="block"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    {selected.response}
                                </m.span>
                            )}
                        </AnimatePresence>
                    </p>
                </fieldset>
            </div>

            {/* Decorative mood orb: two soft gradients that shift colour with the mood. */}
            <div aria-hidden className="relative mx-auto aspect-square w-full max-w-sm">
                <div
                    className="absolute inset-0 rounded-full blur-2xl transition-[background] duration-1000"
                    style={{ background: `radial-gradient(circle at 35% 35%, ${from}, ${to})` }}
                />
                <div
                    className="absolute inset-[18%] animate-drift rounded-full opacity-80 mix-blend-multiply transition-[background] duration-1000"
                    style={{
                        background: `radial-gradient(circle at 60% 40%, ${to}, transparent 70%)`,
                    }}
                />
                <div className="absolute inset-[30%] rounded-full border border-ivory/60" />
            </div>
        </div>
    );
}
