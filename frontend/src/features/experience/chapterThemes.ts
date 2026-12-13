import type { ChapterId } from '../../content/schema';

/**
 * Visual identity per chapter: one surface and one accent each, all drawn
 * from the shared palette so the page stays coherent. Kept in code (not in
 * the content file) because it is design, not copy.
 *
 * Every `text` / `accent` pair below meets WCAG AA on its own `surface`.
 */
export interface ChapterTheme {
    surface: string;
    text: string;
    muted: string;
    accent: string;
}

export const chapterThemes: Record<ChapterId, ChapterTheme> = {
    space: {
        surface: 'bg-ivory',
        text: 'text-ink',
        muted: 'text-ink-soft',
        accent: 'text-berry',
    },
    happiness: {
        surface: 'bg-blush/45',
        text: 'text-ink',
        muted: 'text-ink-soft',
        accent: 'text-berry',
    },
    fun: {
        surface: 'bg-cream',
        text: 'text-ink',
        muted: 'text-ink-soft',
        accent: 'text-lavender-deep',
    },
    // The cinema dims the lights.
    cinema: {
        surface: 'bg-ink',
        text: 'text-ivory',
        muted: 'text-ivory/75',
        accent: 'text-blush',
    },
    surprise: {
        surface: 'bg-lavender/25',
        text: 'text-ink',
        muted: 'text-ink-soft',
        accent: 'text-berry',
    },
    note: {
        surface: 'bg-ivory',
        text: 'text-ink',
        muted: 'text-ink-soft',
        accent: 'text-rose-deep',
    },
};
