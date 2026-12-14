import { z } from 'zod';

import { MOOD_IDS, SECTION_IDS } from './ids';

/**
 * Shape of the private site content served by `GET /api/content`.
 *
 * The JSON itself lives in `backend/src/main/resources/content/site-content.json`
 * so that it is only delivered after login. This schema is the single source
 * of truth for its shape: TypeScript types are inferred from it, and a test
 * validates the real file against it, so an editing mistake fails `npm test`
 * instead of breaking the site.
 *
 * Placeholders such as `{name}` or `{count}` are filled in by `fillTemplate`.
 */

export { MOOD_IDS, SECTION_IDS } from './ids';
export type { MoodId, SectionId } from './ids';

const text = z.string().trim().min(1);
const texts = (min: number, max: number) => z.array(text).min(min).max(max);

/** A list whose items use each of `ids` exactly once, in that order. */
function inOrder<T extends { id: string }>(item: z.ZodType<T>, ids: readonly string[]) {
    return z
        .array(item)
        .length(ids.length)
        .refine((items) => items.every((entry, i) => entry.id === ids[i]), {
            message: `Needs one entry for each of, in order: ${ids.join(', ')}`,
        });
}

const sectionSchema = z.object({
    id: z.enum(SECTION_IDS),
    /** Label for the chapter rail and the mobile section menu. */
    navLabel: text.max(18),
});

const moodSchema = z.object({ id: z.enum(MOOD_IDS), label: text.max(24), reply: text });

const giftStep = z.object({ prompt: text, action: text.max(20) });

export const siteContentSchema = z.object({
    meta: z.object({
        /** Shown sparingly: arrival, the gift reveal, the certificate, the wallpaper. */
        recipientName: text,
        /** Signs the note and the certificate. */
        signature: text,
    }),
    ui: z.object({
        loadingWorld: text,
        railLabel: text,
        jumpMenu: text,
        closeMenu: text,
        saveFailed: text,
    }),
    sections: inOrder(sectionSchema, SECTION_IDS),
    arrival: z.object({ kicker: text, title: text, lines: texts(1, 3), scrollHint: text }),
    mood: z.object({
        eyebrow: text,
        title: text,
        body: text,
        options: inOrder(moodSchema, MOOD_IDS),
    }),
    jar: z.object({
        eyebrow: text,
        title: text,
        body: text,
        modeLabel: text,
        compliment: text,
        roast: text,
        pull: text,
        again: text,
        /** `{compliments}` and `{roasts}` are filled in. */
        counter: text,
        roastNote: text,
        compliments: texts(8, 60),
        roasts: texts(6, 60),
    }),
    sky: z.object({
        eyebrow: text,
        title: text,
        body: text,
        tapHint: text,
        /** `{min}` and `{max}` are filled in. */
        limits: text,
        addRandom: text,
        undo: text,
        clear: text,
        /** `{count}` is filled in. */
        starCount: text,
        nameLabel: text,
        namePlaceholder: text,
        save: text,
        saving: text,
        saved: text,
        needMore: text,
        failed: text,
        /** Printed on the wallpaper; `{name}` is filled in. */
        credit: text,
        defaultName: text.max(40),
    }),
    gift: z.object({
        eyebrow: text,
        title: text,
        /** Shake, untie, open: one prompt and button label per step. */
        steps: z.array(giftStep).length(3),
        reveal: z.object({ title: text, lines: texts(1, 4) }),
        rewrap: text,
    }),
    note: z.object({ eyebrow: text, greeting: text, lines: texts(2, 8) }),
    ceremony: z.object({
        eyebrow: text,
        title: text,
        body: text,
        hold: text,
        holding: text,
        done: text,
        issuing: text,
        issueFailed: text,
        retry: text,
    }),
    certificate: z.object({
        smallTitle: text,
        largeTitle: text.max(24),
        tagline: text,
        presented: text,
        body: text.max(160),
        findingsTitle: text,
        findings: z.object({
            jar: text,
            jarRoasty: text,
            jarNone: text,
            sky: text,
            skyNone: text,
            mood: text,
            gift: text,
            giftNone: text,
        }),
        privileges: text.max(200),
        dateLabel: text,
        issuerLabel: text,
        idLabel: text,
        /** Repeated around the wax seal's rim. */
        seal: text,
        previewLabel: text,
        download: text,
        downloading: text,
        failed: text,
        printNote: text,
    }),
    afterparty: z.object({
        eyebrow: text,
        title: text,
        invite: text,
        /** `{days}` is filled in from the server's retention setting. */
        privacy: text,
        notConfigured: text,
        configFailed: text,
        /** `{minutes}` is filled in. */
        limit: text,
        start: text,
        requesting: text,
        recording: text,
        stop: text,
        cancel: text,
        autoStopped: text,
        previewLabel: text,
        rerecord: text,
        send: text,
        confirmTitle: text,
        confirm: text,
        notYet: text,
        /** `{percent}` is filled in. */
        sending: text,
        failed: text,
        tooLarge: text,
        retry: text,
        denied: text,
        unsupported: text,
        micError: text,
        skip: text,
        sent: text,
        skipped: text,
    }),
    ending: z.object({ eyebrow: text, title: text, lines: texts(1, 4), again: text }),
});

export type SiteContent = z.infer<typeof siteContentSchema>;
