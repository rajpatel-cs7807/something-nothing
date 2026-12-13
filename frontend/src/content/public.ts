/**
 * Copy that is safe to ship in the public JavaScript bundle: things shown
 * before login, plus generic UI labels. Anything personal belongs in the
 * private content file served by the backend (see `schema.ts`).
 */
export const publicCopy = {
    siteName: 'Something Nothing',
    skipToContent: 'Skip to content',
    loading: 'Setting the table…',
    loadError: {
        title: 'Well, that was not supposed to happen.',
        body: 'The page could not load its contents. It is probably shy. Try again?',
        retry: 'Try again',
    },
    notFound: {
        title: 'Nothing here.',
        body: 'Which, given the name of the site, is almost on brand.',
        back: 'Back to the start',
    },
    nav: {
        label: 'Chapters',
        open: 'Open chapter menu',
        close: 'Close chapter menu',
        progress: 'Reading progress',
    },

    /**
     * The entry screen. Deliberately contains no names: anyone with the link sees it.
     *
     * The password puzzle: the letters of `secretWord` are highlighted, in order,
     * inside `clueSentence`. If you change the password (VISITOR_PASSWORD_HASH),
     * change `secretWord` to match. A test fails if the sentence can't spell the word.
     */
    login: {
        eyebrow: 'Admit one',
        title: 'An entry checkpoint.',
        lead: 'Nothing serious. Probably.',
        clueSentence:
            'Your way in is hiding somewhere on this page, in plain sight. Take your time.',
        secretWord: 'something',
        guestNote: 'Guest list: one name, and it happens to be yours.',
        form: {
            title: 'Entry pass',
            usernameLabel: 'Your first name',
            usernameHelp: 'Capitals optional.',
            passwordLabel: 'The secret word',
            showPassword: 'Show',
            hidePassword: 'Hide',
            submit: 'Let me in',
            submitting: 'Checking…',
            success: 'Come in.',
        },
        hintButton: 'Need a hint?',
        moreHintButton: 'Another hint?',
        /** Shown one at a time; the last one gives the answer away (see `{word}`). */
        hints: [
            'It is hiding in plain sight, somewhere on this page.',
            'A few letters up there are dressed a little differently from the rest.',
            'Read the highlighted letters, in order. That is the word.',
            'Fine, fine: it is “{word}”. It was never really a test.',
        ],
        /** Rotated on each wrong attempt. Kind, never mocking. */
        wrongAttempt: [
            'Not that one. The door is polite but firm.',
            'That is a perfectly nice word. It is just not the word.',
            'Still locked. The page is on your side, have another look.',
            'Close, maybe? Doors are terrible at giving feedback.',
            'Nope. But this is the most fun this door has had all week.',
        ],
        hintNudge: 'The hint button is right there. Nobody is keeping score.',
        rateLimited:
            'That is a lot of tries in a row. The door needs a breather: try again in about {minutes} min.',
        networkError: 'Could not reach the door. Check your connection and try again.',
        serverError: 'Something went wrong on our side. Give it another go in a moment.',
    },
} as const;
