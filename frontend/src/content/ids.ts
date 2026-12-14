/**
 * Fixed ids shared by the content file, the saved journey and the code that
 * gives each item its visuals. Kept free of zod so the entry bundle can use them.
 */

/** Sections of the journey page, in scroll order. Also used as anchors. */
export const SECTION_IDS = [
    'arrival',
    'mood',
    'jar',
    'sky',
    'gift',
    'note',
    'ceremony',
    'afterparty',
    'ending',
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** Moods in the vibe check; each tints the 3D world (see `world/palette.ts`). */
export const MOOD_IDS = ['sunny', 'sleepy', 'chaos', 'filmy'] as const;
export type MoodId = (typeof MOOD_IDS)[number];
