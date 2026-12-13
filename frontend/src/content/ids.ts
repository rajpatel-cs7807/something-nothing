/**
 * Fixed ids shared by the content file, saved progress and the code that
 * gives each item its visuals. Kept free of zod so the entry bundle can use them.
 */

/** Chapters, in reading order. Used for anchors and saved progress. */
export const CHAPTER_IDS = ['space', 'happiness', 'fun', 'cinema', 'surprise', 'note'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

/** Moods in chapter 1; each has its own tint (see `SpaceChapter`). */
export const MOOD_IDS = ['good', 'break', 'browsing', 'surprise'] as const;
export type MoodId = (typeof MOOD_IDS)[number];

/**
 * Fun Zone activities that have an implementation. Each id is also the key of
 * that activity's copy inside `fun` in the content file.
 */
export const ACTIVITY_IDS = [
    'vibe',
    'thisOrThat',
    'wouldYouRather',
    'quiz',
    'fortune',
    'complimentRoast',
] as const;
export type ActivityId = (typeof ACTIVITY_IDS)[number];

/** Stickers; each id maps to a shape and colours in code. */
export const STICKER_IDS = [
    'main',
    'unbothered',
    'delightful',
    'ooo',
    'snack',
    'something',
] as const;
export type StickerId = (typeof STICKER_IDS)[number];

/** The two leanings a This-or-That option can count towards. */
export const LEAN_IDS = ['cosy', 'bold'] as const;
export type LeanId = (typeof LEAN_IDS)[number];
