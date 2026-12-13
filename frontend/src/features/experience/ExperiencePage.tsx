import type { ComponentType } from 'react';

import { useProgress } from '../../app/ProgressProvider';
import { useContent } from '../../content/ContentProvider';
import type { ChapterId } from '../../content/ids';
import type { Chapter } from '../../content/schema';
import { isChapterUnlocked } from '../../lib/progress';
import { scrollToId } from '../../lib/scroll';
import { fillTemplate } from '../../lib/text';
import { ButtonLink } from '../../ui/Button';
import { CinemaChapter } from './chapters/CinemaChapter';
import { FunChapter } from './chapters/FunChapter';
import { HappinessChapter } from './chapters/HappinessChapter';
import { NoteChapter } from './chapters/NoteChapter';
import { SpaceChapter } from './chapters/SpaceChapter';
import { SurpriseChapter } from './chapters/SurpriseChapter';
import { ChapterSection, type ChapterStatus } from './ChapterSection';
import { ExperienceHeader } from './ExperienceHeader';

/** Which body renders inside each chapter frame. */
const CHAPTER_BODIES: Record<ChapterId, ComponentType> = {
    space: SpaceChapter,
    happiness: HappinessChapter,
    fun: FunChapter,
    cinema: CinemaChapter,
    surprise: SurpriseChapter,
    note: NoteChapter,
};

/** The main scrollable experience: one page, six chapters that unlock in turn. */
export function ExperiencePage() {
    const { chapters, ui } = useContent();
    const { progress, completeChapter } = useProgress();

    const statusOf = (chapter: Chapter): ChapterStatus =>
        progress.completedChapters.includes(chapter.id)
            ? 'done'
            : isChapterUnlocked(progress, chapter.id)
              ? 'open'
              : 'locked';

    const done = progress.completedChapters.length;
    const progressLabel = fillTemplate(ui.progress, {
        done: String(done),
        total: String(chapters.length),
    });

    return (
        <>
            <ExperienceHeader
                chapters={chapters}
                statusOf={statusOf}
                progressLabel={progressLabel}
            />
            <main id="main">
                {chapters.map((chapter, i) => {
                    const Body = CHAPTER_BODIES[chapter.id];
                    const next = chapters[i + 1] ?? null;
                    return (
                        <ChapterSection
                            key={chapter.id}
                            chapter={chapter}
                            status={statusOf(chapter)}
                            next={next}
                            labels={ui}
                            onComplete={() => {
                                completeChapter(chapter.id);
                                // The click re-renders synchronously, so by the next frame the
                                // newly unlocked chapter is in the DOM at full size.
                                if (next)
                                    requestAnimationFrame(() => scrollToId(`chapter-${next.id}`));
                            }}
                        >
                            <Body />
                        </ChapterSection>
                    );
                })}

                {done === chapters.length && (
                    <div className="grid justify-items-center gap-8 bg-ivory px-5 py-16 text-center">
                        <p role="status" className="font-display text-2xl text-berry italic">
                            {ui.allDone}
                        </p>
                        <ButtonLink to="/finale" size="lg">
                            {ui.toFinale} <span aria-hidden>→</span>
                        </ButtonLink>
                    </div>
                )}
            </main>
        </>
    );
}
