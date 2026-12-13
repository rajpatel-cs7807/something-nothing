import type { ReactNode } from 'react';

import type { Chapter } from '../../content/schema';
import { cx } from '../../lib/cx';
import { formatChapterNumber } from '../../lib/format';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';
import { Container } from '../../ui/Container';
import { Eyebrow } from '../../ui/Eyebrow';
import { Reveal } from '../../ui/Reveal';
import { chapterThemes } from './chapterThemes';

export type ChapterStatus = 'locked' | 'open' | 'done';

interface ChapterSectionProps {
    chapter: Chapter;
    status: ChapterStatus;
    /** The next chapter, if any; labels the Continue button. */
    next: Chapter | null;
    labels: {
        continueTo: string;
        finish: string;
        revisit: string;
        lockedLabel: string;
        lockedBody: string;
    };
    onComplete: () => void;
    children: ReactNode;
}

/**
 * Frame shared by every chapter: anchor target, themed surface, editorial
 * header, the chapter body and a footer that completes it.
 *
 * Locked chapters render as a short teaser rather than disappearing, so she
 * can see what's ahead; the only way to unlock one is a single Continue click
 * in the chapter before it, so there are no frustrating gates.
 */
export function ChapterSection({
    chapter,
    status,
    next,
    labels,
    onComplete,
    children,
}: ChapterSectionProps) {
    const theme = chapterThemes[chapter.id];
    const headingId = `chapter-${chapter.id}-title`;
    const number = formatChapterNumber(chapter.number);

    if (status === 'locked') {
        return (
            <section
                id={`chapter-${chapter.id}`}
                aria-labelledby={headingId}
                data-status="locked"
                className="border-t border-ink/10 bg-ivory py-14"
            >
                <Container className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-ink-soft">
                    <span aria-hidden className="font-display text-4xl italic opacity-40">
                        {number}
                    </span>
                    <h2 id={headingId} className="font-display text-2xl text-ink/70">
                        {chapter.title}
                    </h2>
                    <p className="w-full text-sm sm:w-auto">
                        <span className="mr-2 rounded-full border border-ink/15 px-2.5 py-0.5 text-xs font-semibold tracking-wider uppercase">
                            {labels.lockedLabel}
                        </span>
                        {labels.lockedBody}
                    </p>
                </Container>
            </section>
        );
    }

    return (
        <section
            id={`chapter-${chapter.id}`}
            aria-labelledby={headingId}
            data-status={status}
            className={cx('relative overflow-hidden py-24 sm:py-32', theme.surface, theme.text)}
        >
            <Container>
                <Reveal>
                    <header className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-end sm:gap-12">
                        {/* Decorative oversized numeral; the eyebrow carries the real text. */}
                        <span
                            aria-hidden
                            className={cx(
                                'font-display text-[7rem] leading-none font-light italic opacity-25 sm:text-[10rem]',
                                theme.accent,
                            )}
                        >
                            {number}
                        </span>
                        <div className="max-w-2xl pb-2">
                            <Eyebrow className={theme.accent}>Chapter {number}</Eyebrow>
                            <h2 id={headingId} className="mt-4 text-title">
                                {chapter.title}
                            </h2>
                            <p className={cx('mt-5 text-lg', theme.muted)}>{chapter.summary}</p>
                        </div>
                    </header>
                </Reveal>

                <div className="mt-14 sm:mt-16">{children}</div>

                <footer className="mt-16 flex flex-wrap items-center gap-4 border-t border-current/10 pt-8">
                    {status === 'done' ? (
                        <p className={cx('text-sm', theme.muted)}>{labels.revisit}</p>
                    ) : next ? (
                        <Button size="lg" onClick={onComplete}>
                            {fillTemplate(labels.continueTo, { title: next.title })}
                        </Button>
                    ) : (
                        <Button size="lg" onClick={onComplete}>
                            {labels.finish}
                        </Button>
                    )}
                </footer>
            </Container>
        </section>
    );
}
