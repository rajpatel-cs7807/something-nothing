import type { ReactNode } from 'react';

import type { Chapter } from '../../content/schema';
import { cx } from '../../lib/cx';
import { formatChapterNumber } from '../../lib/format';
import { Container } from '../../ui/Container';
import { Eyebrow } from '../../ui/Eyebrow';
import { Reveal } from '../../ui/Reveal';
import { chapterThemes } from './chapterThemes';

/**
 * Frame shared by every chapter: anchor target, themed surface, editorial
 * header (oversized numeral + title + summary). Chapter bodies go in `children`.
 */
export function ChapterSection({ chapter, children }: { chapter: Chapter; children?: ReactNode }) {
    const theme = chapterThemes[chapter.id];
    const headingId = `chapter-${chapter.id}-title`;

    return (
        <section
            id={`chapter-${chapter.id}`}
            aria-labelledby={headingId}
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
                            {formatChapterNumber(chapter.number)}
                        </span>
                        <div className="max-w-2xl pb-2">
                            <Eyebrow className={theme.accent}>
                                Chapter {formatChapterNumber(chapter.number)}
                            </Eyebrow>
                            <h2 id={headingId} className="mt-4 text-title">
                                {chapter.title}
                            </h2>
                            <p className={cx('mt-5 text-lg', theme.muted)}>{chapter.summary}</p>
                        </div>
                    </header>
                </Reveal>
                {children && <div className="mt-16">{children}</div>}
            </Container>
        </section>
    );
}
