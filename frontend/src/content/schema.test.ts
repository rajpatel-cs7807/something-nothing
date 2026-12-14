import { describe, expect, it } from 'vitest';

// The real content file, exactly as the backend ships it.
import realContent from '../../../backend/src/main/resources/content/site-content.json';
import { SECTION_IDS, siteContentSchema } from './schema';

describe('site content file', () => {
    it('matches the schema', () => {
        const result = siteContentSchema.safeParse(realContent);
        // Print zod's explanation if someone breaks the file.
        expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
    });

    it('never mentions the creator by real name', () => {
        expect(JSON.stringify(realContent)).not.toMatch(/\braj\b/i);
    });

    it('rejects sections in the wrong order', () => {
        const valid = siteContentSchema.parse(realContent);
        const swapped = { ...valid, sections: [...valid.sections].reverse() };
        expect(siteContentSchema.safeParse(swapped).success).toBe(false);
        expect(valid.sections.map((s) => s.id)).toEqual(SECTION_IDS);
    });
});
