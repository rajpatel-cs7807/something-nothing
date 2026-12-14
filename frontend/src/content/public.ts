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
     * The entry screen: a small riddle. Deliberately contains no names (anyone
     * with the link sees it) and never the password itself: the clues point at
     * it, and the server does the real check.
     *
     * `letters` are the password's letters, scrambled, for the tap-to-spell
     * tiles. If you change the password (VISITOR_PASSWORD_HASH), update the
     * clues, the hints and these letters to match.
     */
    login: {
        eyebrow: 'Entry pass',
        title: 'Only one person gets in.',
        lead: 'Solve a tiny riddle and the door opens. No pressure. (Okay, a little pressure.)',
        riddle: {
            title: 'The riddle',
            clue: 'Clue {n}',
            reveal: 'Tap to reveal',
            locked: 'Reveal the one before first',
            clues: [
                "I'm one half of this website's name.",
                "I'm the opposite of my other half.",
                'I have nine letters, and right now I’m at the top of this page.',
            ],
        },
        letters: 'tognmseih',
        door: {
            title: 'The door',
            usernameLabel: "First, who's knocking?",
            usernameHelp: 'Your first name. Capital letters don’t matter.',
            passwordLabel: 'Now, the secret word',
            tilesHelp: 'Tap the letters to spell it, or just type.',
            shuffle: 'Shuffle',
            clear: 'Clear',
            submit: 'Open the door',
            submitting: 'Knocking…',
            success: 'The door is open. Come in. ✨',
        },
        hintButton: 'I need a hint',
        moreHintButton: 'One more hint?',
        /** Shown one at a time. Helpful, but they leave the last step to her. */
        hints: [
            'Look right at the very top of this page.',
            'The name has two words, and you want the first one.',
            'It starts with S and ends with G. You’ve got this.',
        ],
        /** Rotated on each wrong attempt. Kind, never mocking. */
        wrongAttempt: [
            'Not quite. The door is polite, but it is also strict.',
            'Nice try! Just not the right word.',
            'Still locked. The clues are on your side, take another look.',
            'Close, maybe? Doors are terrible at giving feedback.',
            'Nope. But honestly, the door is enjoying the company.',
        ],
        hintNudge: 'The hint button is right there. Nobody is keeping score.',
        rateLimited:
            "That's a lot of tries in a row. Give the door a minute: try again in about {minutes} min.",
        networkError: "Couldn't reach the door. Check your internet and try again.",
        serverError: 'Something went wrong on our side. Try again in a little while.',
    },
} as const;
