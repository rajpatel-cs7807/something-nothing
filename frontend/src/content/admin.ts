/**
 * Copy for the owner's review page (`/admin`). Only imported by that lazy-loaded
 * page, so none of it ships in the visitor's bundle. Plain and functional on purpose.
 */
export const adminCopy = {
    title: 'Voice notes',
    checking: 'Checking your session…',
    login: {
        title: 'Owner sign-in',
        username: 'Username',
        password: 'Password',
        submit: 'Sign in',
        submitting: 'Signing in…',
        invalid: 'Those details don’t match.',
        /** `{minutes}` is filled in. */
        rateLimited: 'Too many attempts. Try again in {minutes} min.',
        failed: 'Couldn’t reach the server. Try again in a moment.',
    },
    logout: 'Sign out',
    refresh: 'Refresh',
    loading: 'Loading voice notes…',
    loadFailed: 'Couldn’t load the voice notes.',
    retry: 'Try again',
    /** `{storage}` and `{days}` are filled in. */
    summary: 'Storage: {storage}. Recordings are deleted automatically after {days} days.',
    storageNames: {
        local: 'private local folder',
        imagekit: 'private ImageKit folder',
        none: 'not configured',
    },
    notConfigured:
        'Voice-note storage isn’t configured, so nothing can be received. See .env.example.',
    empty: 'No voice notes yet.',
    received: 'Received',
    expires: 'Deleted automatically on',
    /** `{label}` is the received date. */
    player: 'Voice note received {label}',
    delete: 'Delete',
    confirmDelete: 'Delete this recording permanently?',
    confirmYes: 'Yes, delete it',
    confirmNo: 'Keep it',
    deleted: 'Deleted.',
    deleteFailed: 'Couldn’t delete it. Try again.',
    messages: {
        title: 'Written messages',
        loading: 'Loading messages…',
        loadFailed: 'Couldn’t load the messages.',
        /** `{count}` is filled in. */
        hellos: 'She has said hi {count} time(s).',
        /** `{when}` is filled in. */
        lastHello: 'Last time: {when}.',
        empty: 'No written messages yet.',
        delete: 'Delete',
    },
    journey: {
        title: 'Her journey',
        loading: 'Loading her progress…',
        loadFailed: 'Couldn’t load her progress.',
        /** `{visited}`, `{total}`, `{notes}` and `{theme}` are filled in. */
        summary: 'Sections reached: {visited}/{total}. Notes opened: {notes}. Theme: {theme}.',
        sky: 'Constellation',
        noSky: 'No constellation yet.',
        certificate: 'Certificate',
        noCertificate: 'Not sealed yet.',
        reset: 'Reset her journey',
        confirmReset:
            'Start her journey from scratch? Her progress and certificate number are cleared. Her browser may still remember some of it.',
        confirmYes: 'Yes, reset',
        confirmNo: 'Cancel',
        resetDone: 'Journey reset.',
        resetFailed: 'Couldn’t reset it. Try again.',
    },
};
