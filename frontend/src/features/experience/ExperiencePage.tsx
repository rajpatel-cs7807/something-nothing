import { ContentProvider, useContent } from '../../content/ContentProvider';
import { ChapterSection } from './ChapterSection';
import { ExperienceHeader } from './ExperienceHeader';

/** The main scrollable experience: one page, six chapters. */
export function ExperiencePage() {
    return (
        <ContentProvider>
            <Experience />
        </ContentProvider>
    );
}

function Experience() {
    const { chapters } = useContent();

    return (
        <>
            <ExperienceHeader chapters={chapters} />
            <main id="main">
                {chapters.map((chapter) => (
                    <ChapterSection key={chapter.id} chapter={chapter} />
                ))}
            </main>
        </>
    );
}
