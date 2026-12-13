import { z } from 'zod';

/**
 * Shape of the private site content served by `GET /api/content`.
 *
 * The JSON itself lives in `backend/src/main/resources/content/site-content.json`
 * so that it is only delivered after login. This schema is the single source
 * of truth for its shape: TypeScript types are inferred from it, and a test
 * validates the real file against it, so an editing mistake fails `npm test`
 * instead of breaking the site.
 */

/** Stable chapter ids, in reading order. Used for anchors and saved progress. */
export const CHAPTER_IDS = ['space', 'happiness', 'fun', 'cinema', 'surprise', 'note'] as const;

const text = z.string().trim().min(1);

export const chapterSchema = z.object({
    id: z.enum(CHAPTER_IDS),
    number: z.number().int().positive(),
    /** Short label for the navigation bar; `title` is used in the chapter itself. */
    navLabel: text.max(14),
    title: text,
    summary: text,
});

export const siteContentSchema = z.object({
    meta: z.object({
        recipientName: text,
        /** Creator's sign-off. Use sparingly: certificate issuer, maybe the note. */
        signature: text,
    }),
    chapters: z
        .array(chapterSchema)
        .length(CHAPTER_IDS.length)
        .refine((chapters) => chapters.every((chapter, i) => chapter.id === CHAPTER_IDS[i]), {
            message: `Chapters must appear once each, in this order: ${CHAPTER_IDS.join(', ')}`,
        }),
});

export type ChapterId = (typeof CHAPTER_IDS)[number];
export type Chapter = z.infer<typeof chapterSchema>;
export type SiteContent = z.infer<typeof siteContentSchema>;
