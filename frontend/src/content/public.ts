/**
 * Copy that is safe to ship in the public JavaScript bundle: things shown
 * before login, plus generic UI labels. Anything personal belongs in the
 * private content file served by the backend (see `schema.ts`).
 */
export const publicCopy = {
    siteName: 'Something Nothing',
    skipToContent: 'Seedha content pe jao',
    loading: 'Ek second, sab set kar rahe hain…',
    loadError: {
        title: 'Arre. Ye hona nahi chahiye tha.',
        body: 'Page apna content load nahi kar paaya. Shayad sharma raha hai. Ek baar aur try karo?',
        retry: 'Phir se try karo',
    },
    notFound: {
        title: 'Yahan kuch nahi hai.',
        body: 'Website ka naam dekhte hue, ye almost on brand hai.',
        back: 'Shuru pe chalo',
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
        title: 'Entry sirf ek insaan ki hai.',
        lead: 'Aur haan, guest list mein ek hi naam hai. Guess karo kiska.',
        clueSentence:
            'Password isi page pe chhupa hai, seedha saamne. Thoda dhyaan se dekhna, bas itni si baat hai. Good luck.',
        secretWord: 'something',
        form: {
            usernameLabel: 'Tumhara naam',
            usernameHelp: 'Capital letters optional hain.',
            passwordLabel: 'Secret word',
            showPassword: 'Dikhao',
            hidePassword: 'Chhupao',
            submit: 'Andar aane do',
            submitting: 'Check kar rahe hain…',
            success: 'Aao, aao.',
        },
        hintButton: 'Hint chahiye?',
        moreHintButton: 'Ek aur hint?',
        /** Shown one at a time; the last one gives the answer away (see `{word}`). */
        hints: [
            'Password isi page pe hai. Seedha saamne.',
            'Upar wale sentence ke kuch letters thoda alag dikh rahe hain. Notice kiya?',
            'Highlighted letters ko order mein padho. Wahi word hai.',
            'Achha theek hai: “{word}”. Test kabhi tha hi nahi.',
        ],
        /** Rotated on each wrong attempt. Kind, never mocking. */
        wrongAttempt: [
            'Ye wala nahi. Darwaza polite hai, par strict bhi.',
            'Achha word hai. Bas woh word nahi hai.',
            'Abhi bhi locked. Page tumhari side pe hai, ek baar aur dekho.',
            'Close tha shayad? Darwaze feedback dene mein bekaar hote hain.',
            'Nahi. Par darwaze ka ye hafte ka sabse mazedaar din hai.',
        ],
        hintNudge: 'Hint button wahin hai. Koi score nahi gin raha.',
        rateLimited:
            'Bahut saare try ek saath. Darwaze ko thoda saans lene do: lagbhag {minutes} min baad try karo.',
        networkError: 'Darwaze tak pahunch nahi paaye. Internet check karke phir try karo.',
        serverError: 'Humari taraf kuch gadbad hui. Thodi der mein phir try karo.',
    },
} as const;
