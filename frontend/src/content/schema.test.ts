import { describe, expect, it } from 'vitest';

// The real content file, exactly as the backend ships it.
import realContent from '../../../backend/src/main/resources/content/site-content.json';
import { CHAPTER_IDS, siteContentSchema } from './schema';

describe('site content file', () => {
    it('matches the schema', () => {
        const result = siteContentSchema.safeParse(realContent);
        // Print zod's explanation if someone breaks the file.
        expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
    });

    it('never mentions the creator by real name', () => {
        expect(JSON.stringify(realContent)).not.toMatch(/\braj\b/i);
    });
});

describe('siteContentSchema', () => {
    const valid = siteContentSchema.parse(realContent);

    it('rejects chapters in the wrong order', () => {
        const swapped = { ...valid, chapters: [...valid.chapters].reverse() };
        expect(siteContentSchema.safeParse(swapped).success).toBe(false);
    });

    it('rejects a missing chapter', () => {
        const short = { ...valid, chapters: valid.chapters.slice(1) };
        expect(siteContentSchema.safeParse(short).success).toBe(false);
    });

    it('rejects blank copy', () => {
        const blank = {
            ...valid,
            chapters: valid.chapters.map((c, i) => (i === 0 ? { ...c, title: '   ' } : c)),
        };
        expect(siteContentSchema.safeParse(blank).success).toBe(false);
    });

    it('keeps chapter ids in reading order', () => {
        expect(valid.chapters.map((c) => c.id)).toEqual(CHAPTER_IDS);
    });
});
