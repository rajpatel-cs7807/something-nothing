/**
 * Copy that is safe to ship in the public JavaScript bundle: things shown
 * before login, plus generic UI labels. Anything personal belongs in the
 * private content file served by the backend (see `schema.ts`).
 */
export const publicCopy = {
    siteName: 'Something Nothing',
    skipToContent: 'Skip to content',
    loading: 'One second, getting things ready…',
    loadError: {
        title: "Oops. That wasn't supposed to happen.",
        body: "The page couldn't load its content. Maybe it's feeling shy. Try once more?",
        retry: 'Try again',
    },
    notFound: {
        title: 'Nothing here.',
        body: 'Which, for a site called Something Nothing, is almost on brand.',
        back: 'Back to the start',
    },

    /**
     * The entry screen. Deliberately contains no names: anyone with the link sees it.
     *
     * The password puzzle: the letters of `secretWord` are highlighted, in order,
     * inside `clueSentence`. If you change the password (VISITOR_PASSWORD_HASH),
     * change `secretWord` to match. A test fails if the sentence can't spell the word.
     */
    login: {
        eyebrow: 'Entry pass',
        title: 'Only one person gets in.',
        lead: 'The guest list has exactly one name on it. You can probably guess whose.',
        clueSentence:
            'The password is somewhere on this page, right in front of you. Look closely. Good luck.',
        secretWord: 'something',
        form: {
            usernameLabel: 'Your first name',
            usernameHelp: "Capital letters don't matter.",
            passwordLabel: 'The secret word',
            showPassword: 'Show',
            hidePassword: 'Hide',
            submit: 'Let me in',
            submitting: 'Checking…',
            success: 'Come on in.',
        },
        hintButton: 'Need a hint?',
        moreHintButton: 'Another hint?',
        /** Shown one at a time; the last one gives the answer away (see `{word}`). */
        hints: [
            "The password is on this page. It's right in front of you.",
            'Some letters in the sentence above look a little different. Did you notice?',
            'Read the highlighted letters in order. That is the word.',
            'Okay, fine: “{word}”. It was never really a test.',
        ],
        /** Rotated on each wrong attempt. Kind, never mocking. */
        wrongAttempt: [
            'Not that one. The door is polite, but it is also strict.',
            'Nice word. Just not the right one.',
            'Still locked. The page is on your side, so take another look.',
            "Close, maybe? Doors aren't great at giving feedback.",
            "No. But honestly, this is the door's favourite day of the week.",
        ],
        hintNudge: 'The hint button is right there. Nobody is keeping score.',
        rateLimited:
            "That's a lot of tries in a row. Give the door a minute: try again in about {minutes} min.",
        networkError: "Couldn't reach the door. Check your internet and try again.",
        serverError: 'Something went wrong on our side. Try again in a little while.',
    },
} as const;
