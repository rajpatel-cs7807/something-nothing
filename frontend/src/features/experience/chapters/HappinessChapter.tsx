import { AnimatePresence, m } from 'motion/react';
import { useId, useState } from 'react';

import { useProgress } from '../../../app/ProgressProvider';
import { useContent } from '../../../content/ContentProvider';
import { formatChapterNumber } from '../../../lib/format';
import { shuffledAvoidingFirst } from '../../../lib/random';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';

/**
 * Chapter 2: the Happiness Department issues memos one at a time.
 * "One more" moves through the deck, "Shuffle" reorders it, and "Keep this one"
 * saves a memo to her device so it's there next visit.
 */
export function HappinessChapter() {
    const { happiness } = useContent();
    const { notes, labels } = happiness;
    const { progress, toggleFavouriteNote } = useProgress();

    const [order, setOrder] = useState(() => notes.map((note) => note.id));
    const [position, setPosition] = useState(0);
    const [showKept, setShowKept] = useState(false);
    const keptListId = useId();

    const currentId = order[position]!;
    const current = notes.find((note) => note.id === currentId)!;
    const isKept = progress.favouriteNotes.includes(current.id);
    const kept = notes.filter((note) => progress.favouriteNotes.includes(note.id));
    const indexInDeck = notes.indexOf(current) + 1;

    return (
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-start">
            <div className="max-w-md">
                <p className="text-lg text-ink-soft">{happiness.intro}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                    <Button onClick={() => setPosition((p) => (p + 1) % order.length)}>
                        {labels.oneMore}
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => {
                            setOrder(
                                shuffledAvoidingFirst(
                                    notes.map((note) => note.id),
                                    currentId,
                                ),
                            );
                            setPosition(0);
                        }}
                    >
                        {labels.shuffle}
                    </Button>
                    <Button
                        variant="secondary"
                        aria-pressed={isKept}
                        onClick={() => toggleFavouriteNote(current.id)}
                    >
                        <span aria-hidden>{isKept ? '♥' : '♡'}</span>
                        {isKept ? labels.saved : labels.save}
                    </Button>
                </div>

                <Button
                    variant="quiet"
                    className="mt-8"
                    aria-expanded={showKept}
                    aria-controls={keptListId}
                    onClick={() => setShowKept((shown) => !shown)}
                >
                    {showKept
                        ? labels.hideSaved
                        : fillTemplate(labels.showSaved, { count: String(kept.length) })}
                </Button>
                {showKept && (
                    <div id={keptListId} className="mt-4">
                        {kept.length === 0 ? (
                            <p className="text-sm text-ink-soft">{labels.noneSaved}</p>
                        ) : (
                            <ul className="grid gap-2">
                                {kept.map((note) => (
                                    <li
                                        key={note.id}
                                        className="rounded-2xl border border-ink/10 bg-ivory/70 px-4 py-3 text-sm"
                                    >
                                        {note.text}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            {/* The memo. Announced politely when it changes. */}
            <div aria-live="polite" className="relative min-h-80">
                <AnimatePresence mode="popLayout" initial={false}>
                    <m.article
                        key={`${current.id}-${position}`}
                        initial={{ opacity: 0, y: 30, rotate: 2 }}
                        animate={{ opacity: 1, y: 0, rotate: -1 }}
                        exit={{ opacity: 0, y: -24, rotate: -4 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="relative rounded-[24px] border border-ink/10 bg-ivory p-8 shadow-lift sm:p-10"
                    >
                        <header className="flex items-center justify-between border-b border-dashed border-ink/15 pb-4 text-xs font-semibold tracking-[0.2em] text-ink-soft uppercase">
                            <span>
                                {fillTemplate(labels.counter, {
                                    n: formatChapterNumber(indexInDeck),
                                    total: String(notes.length),
                                })}
                            </span>
                            {isKept && (
                                <span aria-hidden className="text-berry">
                                    ♥
                                </span>
                            )}
                        </header>
                        <p className="mt-8 font-display text-2xl leading-snug text-balance sm:text-3xl">
                            {current.text}
                        </p>
                        <span
                            aria-hidden
                            className="absolute right-6 bottom-6 rotate-[-8deg] rounded-md border-2 border-berry/50 px-3 py-1 text-xs font-bold tracking-[0.25em] text-berry/70 uppercase"
                        >
                            {labels.stamp}
                        </span>
                    </m.article>
                </AnimatePresence>
            </div>
        </div>
    );
}
