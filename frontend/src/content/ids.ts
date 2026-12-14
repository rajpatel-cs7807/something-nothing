/**
 * Ids shared by the content schema and the journey. Kept apart from `schema.ts`
 * so code that only needs an id doesn't pull in zod.
 */

/** The stops on the journey, in page order. */
export const SECTION_IDS = [
    'arrival',
    'jar',
    'sky',
    'gift',
    'note',
    'ceremony',
    'afterparty',
    'ending',
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

/** The looks she can choose from. Their colours live in `styles/index.css` and `theme/themes.ts`. */
export const THEME_IDS = ['midnight', 'lavender', 'sunset', 'strawberry'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

/** What a jar note is, which decides how the little cat reacts to it. */
export const NOTE_KINDS = ['sweet', 'roast', 'flirty', 'cheer'] as const;

export type NoteKind = (typeof NOTE_KINDS)[number];
