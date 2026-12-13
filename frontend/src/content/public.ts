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
} as const;
