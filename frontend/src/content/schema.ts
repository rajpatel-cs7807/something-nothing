import { z } from 'zod';

import { ACTIVITY_IDS, CHAPTER_IDS, LEAN_IDS, MOOD_IDS, STICKER_IDS } from './ids';

/**
 * Shape of the private site content served by `GET /api/content`.
 *
 * The JSON itself lives in `backend/src/main/resources/content/site-content.json`
 * so that it is only delivered after login. This schema is the single source
 * of truth for its shape: TypeScript types are inferred from it, and a test
 * validates the real file against it, so an editing mistake fails `npm test`
 * instead of breaking the site.
 *
 * Placeholders the creator may fill in later are marked "PLACEHOLDER" below.
 */

export { CHAPTER_IDS } from './ids';
export type { ChapterId } from './ids';

const text = z.string().trim().min(1);
const texts = (min: number, max: number) => z.array(text).min(min).max(max);

/** A list whose items each use one of `ids` exactly once (order free). */
function eachIdOnce<T extends { id: string }>(item: z.ZodType<T>, ids: readonly string[]) {
    return z
        .array(item)
        .length(ids.length)
        .refine((items) => new Set(items.map((i) => i.id)).size === ids.length, {
            message: `Needs exactly one entry for each of: ${ids.join(', ')}`,
        });
}

/** A list of items with unique ids. */
function uniqueIds<T extends { id: string }>(item: z.ZodType<T>, min: number) {
    return z
        .array(item)
        .min(min)
        .refine((items) => new Set(items.map((i) => i.id)).size === items.length, {
            message: 'Every id must be unique',
        });
}

const slug = z.string().regex(/^[a-z0-9-]+$/, 'Use lowercase letters, digits and dashes');

export const chapterSchema = z.object({
    id: z.enum(CHAPTER_IDS),
    number: z.number().int().positive(),
    /** Short label for the navigation bar; `title` is used in the chapter itself. */
    navLabel: text.max(14),
    title: text,
    summary: text,
});

const introSchema = z.object({
    disclaimer: z.object({
        eyebrow: text,
        title: text,
        paragraphs: texts(1, 4),
        slider: z.object({
            label: text,
            /** One entry per slider stop, lowest expectation first. */
            levels: z
                .array(z.object({ label: text, response: text }))
                .min(3)
                .max(7),
            /** Index into `levels` the slider starts at. */
            initial: z.number().int().nonnegative(),
        }),
        continue: text,
        footnote: text,
    }),
    welcome: z.object({
        eyebrow: text,
        /** `{name}` is replaced with `meta.recipientName`. */
        greeting: text,
        lines: texts(1, 3),
        enter: text,
        skip: text,
    }),
});

/** Labels shared by every chapter. `{title}`, `{done}`, `{total}` are filled in. */
const uiSchema = z.object({
    continueTo: text,
    finish: text,
    revisit: text,
    lockedLabel: text,
    lockedBody: text,
    welcomeBack: text,
    jumpTo: text,
    progress: text,
    allDone: text,
    toFinale: text,
});

const spaceSchema = z.object({
    body: texts(1, 3),
    moodPrompt: text,
    moods: eachIdOnce(z.object({ id: z.enum(MOOD_IDS), label: text, response: text }), MOOD_IDS),
});

const happinessSchema = z.object({
    intro: text,
    notes: uniqueIds(z.object({ id: slug, text }), 6),
    labels: z.object({
        /** `{n}` and `{total}` are filled in. */
        counter: text,
        oneMore: text,
        shuffle: text,
        save: text,
        saved: text,
        /** `{count}` is filled in. */
        showSaved: text,
        hideSaved: text,
        noneSaved: text,
        stamp: text,
    }),
});

const thisOrThatOption = z.object({ label: text, lean: z.enum(LEAN_IDS) });

const archetypeIds = (quiz: { archetypes: { id: string }[] }) =>
    new Set(quiz.archetypes.map((a) => a.id));

const quizSchema = z
    .object({
        disclaimer: text,
        /** `{n}` and `{total}` are filled in. */
        progress: text,
        back: text,
        resultEyebrow: text,
        retake: text,
        archetypes: uniqueIds(z.object({ id: slug, title: text, description: text }), 2),
        questions: uniqueIds(
            z.object({
                id: slug,
                prompt: text,
                /** Each answer counts towards one archetype (by id). */
                options: z
                    .array(z.object({ label: text, archetype: slug }))
                    .min(2)
                    .max(5),
            }),
            5,
        ).max(7),
    })
    .refine(
        (quiz) =>
            quiz.questions.every((q) =>
                q.options.every((o) => archetypeIds(quiz).has(o.archetype)),
            ),
        { message: 'Every quiz answer must point at one of the archetypes' },
    );

const funSchema = z.object({
    intro: text,
    /** Label for the list of games (read by screen readers). */
    shelfLabel: text,
    /** The games, in the order they appear on the shelf. */
    activities: eachIdOnce(
        z.object({ id: z.enum(ACTIVITY_IDS), title: text, description: text }),
        ACTIVITY_IDS,
    ),
    vibe: z.object({
        prompt: text,
        options: uniqueIds(z.object({ id: slug, label: text, result: text }), 3),
        again: text,
    }),
    thisOrThat: z.object({
        /** `{n}` and `{total}` are filled in. */
        progress: text,
        or: text,
        pairs: uniqueIds(z.object({ id: slug, a: thisOrThatOption, b: thisOrThatOption }), 4),
        summaryTitle: text,
        /** One verdict for a mostly-cosy, mostly-bold or evenly split set of picks. */
        verdicts: z.object({ cosy: text, bold: text, even: text }),
        replay: text,
    }),
    wouldYouRather: z.object({
        /** `{n}` and `{total}` are filled in. */
        progress: text,
        or: text,
        questions: uniqueIds(
            z.object({
                id: slug,
                a: z.object({ label: text, response: text }),
                b: z.object({ label: text, response: text }),
            }),
            3,
        ),
        next: text,
        finished: text,
        restart: text,
    }),
    quiz: quizSchema,
    fortune: z.object({
        disclaimer: text,
        reveal: text,
        another: text,
        copy: text,
        copied: text,
        share: text,
        copyFailed: text,
        /** Appended to a shared or copied fortune. */
        shareSuffix: text,
        fortunes: texts(6, 40),
    }),
    complimentRoast: z.object({
        modeLabel: text,
        compliment: text,
        roast: text,
        reveal: text,
        another: text,
        /** Shown under every roast. */
        roastNote: text,
        compliments: texts(4, 40),
        roasts: texts(4, 40),
    }),
});

const cinemaSchema = z.object({
    intro: text,
    scenes: uniqueIds(z.object({ id: slug, title: text, runtime: text, frames: texts(3, 10) }), 1),
    labels: z.object({
        play: text,
        pause: text,
        replay: text,
        nowShowing: text,
        transcript: text,
        hideTranscript: text,
        ended: text,
    }),
});

const surpriseSchema = z.object({
    intro: text,
    /** Shown if the browser cannot make a downloadable image. */
    exportFailed: text,
    mystery: z.object({
        title: text,
        description: text,
        /**
         * Writing on the box's four sides: front, right, back, left.
         * The gift tag is always on the back (the third side).
         */
        faces: z.array(text.max(60)).length(4),
        /** Read out after each turn; `{side}` is filled in with the side's text. */
        facing: text,
        turnLeft: text,
        turnRight: text,
        pull: text,
        hint: text,
        moreHint: text,
        hints: texts(2, 4),
        /** Offered once every hint is out, so the puzzle never dead-ends. */
        openAnyway: text,
        opened: z.object({ eyebrow: text, title: text, body: text, note: text }),
        rewrap: text,
    }),
    card: z.object({
        title: text,
        front: text,
        back: text,
        flip: text,
        flipBack: text,
        save: text,
    }),
    wallpaper: z.object({
        title: text,
        description: text,
        /** Drawn onto the wallpaper itself; keep it short. */
        text: text.max(40),
        phone: text,
        desktop: text,
    }),
    stickers: z.object({
        title: text,
        description: text,
        items: eachIdOnce(
            z.object({ id: z.enum(STICKER_IDS), lines: z.array(text.max(16)).min(1).max(2) }),
            STICKER_IDS,
        ),
        /** `{name}` is filled in with the sticker text. */
        download: text,
    }),
    playlist: z.object({
        title: text,
        description: text,
        /** PLACEHOLDER: leave "" until there is a real link; the UI then shows `placeholder`. */
        url: z.union([z.literal(''), z.url({ protocol: /^https$/ })]),
        placeholder: text,
        open: text,
    }),
});

const challengeSchema = z.object({
    title: text,
    intro: text,
    /** `{n}` and `{total}` are filled in. */
    progress: text,
    hint: text,
    skipQuestion: text,
    skipAll: text,
    next: text,
    finish: text,
    /** One is picked at random after a right answer. */
    correct: texts(1, 10),
    /** One is picked at random after a wrong answer. Keep them kind. */
    wrong: texts(1, 10),
    /** Every question must be answerable from something shown on the site. */
    questions: uniqueIds(
        z
            .object({
                id: slug,
                prompt: text,
                options: texts(2, 4),
                /** Index of the right option. */
                answer: z.number().int().min(0),
                hint: text,
            })
            .refine((q) => q.answer < q.options.length, {
                message: 'answer must point at one of the options',
            }),
        3,
    ),
    /** `{score}` and `{total}` are filled in. */
    results: z.object({ perfect: text, other: text }),
    continue: text,
});

const certificateSchema = z.object({
    eyebrow: text,
    title: text,
    lead: text,
    smallTitle: text,
    largeTitle: text,
    presented: text,
    body: text,
    terms: text,
    dateLabel: text,
    issuerLabel: text,
    idLabel: text,
    /** Runs around the seal; keep it under 50 characters. */
    seal: text.max(50),
    download: text,
    downloading: text,
    failed: text,
    printNote: text,
    continue: text,
});

const afterpartySchema = z.object({
    eyebrow: text,
    title: text,
    invite: text,
    /** `{days}` is filled in with the retention period. */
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
});

const finaleSchema = z.object({
    locked: z.object({ title: text, body: text, back: text }),
    steps: z.object({ label: text, challenge: text, certificate: text, afterparty: text }),
    challenge: challengeSchema,
    certificate: certificateSchema,
    afterparty: afterpartySchema,
    closing: z.object({ sent: text, text, again: text, toSite: text }),
});

const noteSchema = z.object({
    greeting: text,
    paragraphs: texts(1, 5),
    /** Followed by `meta.signature`. */
    signoff: text,
});

export const siteContentSchema = z.object({
    meta: z.object({
        recipientName: text,
        /** Creator's sign-off. Use sparingly: the note and the certificate issuer. */
        signature: text,
    }),
    intro: introSchema.refine(
        (intro) => intro.disclaimer.slider.initial < intro.disclaimer.slider.levels.length,
        { message: 'intro.disclaimer.slider.initial must point at one of the levels' },
    ),
    ui: uiSchema,
    chapters: z
        .array(chapterSchema)
        .length(CHAPTER_IDS.length)
        .refine((chapters) => chapters.every((chapter, i) => chapter.id === CHAPTER_IDS[i]), {
            message: `Chapters must appear once each, in this order: ${CHAPTER_IDS.join(', ')}`,
        }),
    space: spaceSchema,
    happiness: happinessSchema,
    fun: funSchema,
    cinema: cinemaSchema,
    surprise: surpriseSchema,
    note: noteSchema,
    finale: finaleSchema,
});

export type Chapter = z.infer<typeof chapterSchema>;
export type SiteContent = z.infer<typeof siteContentSchema>;
