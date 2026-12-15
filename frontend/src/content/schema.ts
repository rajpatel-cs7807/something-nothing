import { z } from 'zod';

import { NOTE_KINDS, SECTION_IDS, THEME_IDS } from './ids';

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

export { NOTE_KINDS, SECTION_IDS, THEME_IDS } from './ids';
export type { NoteKind, SectionId, ThemeId } from './ids';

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

const themeOption = z.object({ id: z.enum(THEME_IDS), name: text.max(24), description: text });

const giftStep = z.object({ prompt: text, action: text.max(20) });

const jarNote = z.object({ kind: z.enum(NOTE_KINDS), text: text.max(160) });

export const siteContentSchema = z.object({
    meta: z.object({
        /** Shown sparingly: arrival, the gift, the certificate, her creation. */
        recipientName: text,
        /** Signs the note and the certificate. */
        signature: text,
    }),
    ui: z.object({
        loadingWorld: text,
        railLabel: text,
        jumpMenu: text,
        closeMenu: text,
        /** Shown if saving to the server fails. Leave it empty to show nothing. */
        saveFailed: z.string().trim(),
        themeButton: text,
    }),
    /** The two small screens between the entry and the journey. */
    welcome: z.object({
        disclaimer: z.object({
            eyebrow: text,
            title: text,
            lines: texts(1, 4),
            accept: text.max(36),
        }),
        theme: z.object({
            eyebrow: text,
            title: text,
            body: text,
            go: text.max(24),
            options: inOrder(themeOption, THEME_IDS),
        }),
    }),
    sections: inOrder(sectionSchema, SECTION_IDS),
    arrival: z.object({
        kicker: text,
        title: text,
        lines: texts(1, 3),
        scrollHint: text,
        /** Short phrases for the band that slides past under the opening screen. */
        marquee: texts(3, 12),
    }),
    jar: z.object({
        eyebrow: text,
        title: text,
        body: text,
        pull: text,
        again: text,
        /** `{count}` is filled in. */
        counter: text,
        /** What the little friend says before the first note. */
        waiting: text,
        /** Label over the notes she has already opened (tap one to read it again). */
        pile: text,
        /** A small tag on each note saying what kind it is. */
        kinds: z.object({ sweet: text, roast: text, flirty: text, cheer: text }),
        /** Sweet, funny, a little flirty, encouraging: drawn in a random order without repeats. */
        notes: z.array(jarNote).min(20).max(120),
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
        /** One of these appears each time she lights a star. */
        reactions: texts(4, 30),
        /** Said when a tap misses the shooting star. */
        missed: texts(2, 10),
        traitsTitle: text,
        /** One per star she catches, in order: what that star "says" about her. */
        /** One per star, in order; with fewer than 12 they repeat (see `traitAt`). */
        traits: texts(1, 12),
        nameLabel: text,
        namePlaceholder: text,
        wish: text,
        wished: text,
        save: text,
        saving: text,
        saved: text,
        needMore: text,
        failed: text,
        /** The heading on the saved image. */
        artTitle: text.max(40),
        /** Printed on the image; `{name}` is filled in. */
        credit: text,
        defaultName: text.max(40),
        /** What she gets for playing: a star reading, a rank, a secret line and a coupon. */
        reward: z.object({
            ask: text,
            /** `{min}` is filled in. */
            locked: text,
            title: text,
            /** `{traits}` is filled in with the words her stars said. */
            reading: text,
            and: text,
            rankLabel: text,
            /** For a few stars, more, and a full sky. */
            ranks: texts(3, 3),
            secretLabel: text,
            secret: text,
            coupon: z.object({
                label: text,
                title: text.max(40),
                body: text.max(140),
                fine: text.max(100),
                save: text,
            }),
        }),
    }),
    gift: z.object({
        eyebrow: text,
        title: text,
        /** Shake, untie, open: one prompt and button label per step. */
        steps: z.array(giftStep).length(3),
        reveal: z.object({ title: text, lines: texts(1, 4) }),
        rewrap: text,
        /** Tells her the box itself can be tapped, not only the buttons. */
        tapHint: text,
    }),
    note: z.object({
        eyebrow: text,
        greeting: text,
        /** The button on the sealed envelope. */
        open: text,
        lines: texts(2, 10),
        /** `{name}` is filled in with the signature. */
        signoff: text,
    }),
    ceremony: z.object({
        eyebrow: text,
        title: text,
        body: text,
        hold: text,
        holding: text,
        done: text,
        unlocked: text,
        issuing: text,
        issueFailed: text,
        retry: text,
    }),
    /** Small "achievements" from what she actually did, shown at the ceremony and on the certificate. */
    achievements: z.object({
        /** `{count}` is filled in. */
        jar: text,
        jarNone: text,
        /** `{sky}` is filled in. */
        sky: text,
        skyNone: text,
        gift: text,
        giftNone: text,
        final: text,
    }),
    certificate: z.object({
        smallTitle: text,
        largeTitle: text.max(24),
        tagline: text.max(80),
        presented: text,
        certifiedAs: text,
        titles: texts(2, 4),
        achievementsTitle: text,
        statsTitle: text.max(40),
        /** Playful stats printed with a little meter; `level` runs from 0 to 1. */
        stats: z
            .array(
                z.object({
                    label: text.max(30),
                    value: text.max(40),
                    level: z.number().min(0).max(1),
                }),
            )
            .min(1)
            .max(4),
        /** The rubber stamp across the certificate. */
        stamp: text.max(16),
        /** One funny line of small print along the bottom. */
        finePrint: text.max(160),
        dateLabel: text,
        idLabel: text,
        /** `{name}` is filled in with the signature. */
        signoff: text,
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
        reminder: text,
        privateNote: text,
        notConfigured: text,
        configFailed: text,
        /** `{minutes}` is filled in. */
        limit: text,
        start: text,
        requesting: text,
        recording: text,
        paused: text,
        pause: text,
        resume: text,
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
        /** After skipping: a soft, no-pressure ask, and a way back to the recorder. */
        nudge: z.object({ lines: texts(1, 3), button: text }),
        writing: z.object({
            title: text,
            label: text,
            placeholder: text,
            send: text,
            sending: text,
            sent: text,
            failed: text,
            another: text,
        }),
    }),
    ending: z.object({
        eyebrow: text,
        title: text,
        lines: texts(1, 4),
        again: text,
        hello: z.object({
            prompt: text,
            button: text.max(24),
            sending: text,
            done: text,
            already: text,
            failed: text,
        }),
        /** A little summary of this visit; `{count}` is filled in. */
        recap: z.object({
            title: text,
            notes: text,
            stars: text,
            gift: text,
            sealed: text,
        }),
        /** A last few words before the way back to the top. `{name}` is the signature. */
        ps: z.object({ label: text, lines: texts(1, 8), signoff: text }),
        /** Polaroids of the stops along the way; tapping one goes back to it. */
        memories: z.object({
            title: text,
            hint: text,
            items: z
                .array(
                    z.object({
                        section: z.enum(['jar', 'sky', 'gift', 'note', 'ceremony']),
                        caption: text.max(40),
                    }),
                )
                .min(1)
                .max(5),
        }),
    }),
});

export type SiteContent = z.infer<typeof siteContentSchema>;
export type JarNote = z.infer<typeof jarNote>;
