import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { ChapterId, MoodId } from '../content/ids';
import { issueCertificate, loadProgress, saveProgress, type Progress } from '../lib/progress';

interface ProgressApi {
    progress: Progress;
    markIntroSeen: () => void;
    completeChapter: (id: ChapterId) => void;
    setMood: (mood: MoodId) => void;
    toggleFavouriteNote: (noteId: string) => void;
    /** Marks the challenge done and issues the certificate, if it hasn't been already. */
    completeChallenge: () => void;
    finishFinale: () => void;
}

const ProgressContext = createContext<ProgressApi | null>(null);

/**
 * Holds the visitor's progress in React state and mirrors every change to
 * localStorage, so a refresh picks up exactly where she left off.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
    const [progress, setProgress] = useState(loadProgress);

    const update = useCallback((change: (current: Progress) => Partial<Progress>) => {
        setProgress((current) => saveProgress({ ...current, ...change(current) }));
    }, []);

    const api = useMemo<ProgressApi>(
        () => ({
            progress,
            markIntroSeen: () => update(() => ({ seenIntro: true })),
            completeChapter: (id) =>
                update((p) => ({ completedChapters: [...p.completedChapters, id] })),
            setMood: (mood) => update(() => ({ mood })),
            toggleFavouriteNote: (noteId) =>
                update((p) => ({
                    favouriteNotes: p.favouriteNotes.includes(noteId)
                        ? p.favouriteNotes.filter((id) => id !== noteId)
                        : [...p.favouriteNotes, noteId],
                })),
            completeChallenge: () =>
                update((p) => ({
                    challengeDone: true,
                    certificate: p.certificate ?? issueCertificate(),
                })),
            finishFinale: () => update(() => ({ finaleDone: true })),
        }),
        [progress, update],
    );

    return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useProgress(): ProgressApi {
    const api = useContext(ProgressContext);
    if (!api) throw new Error('useProgress() must be used inside <ProgressProvider>');
    return api;
}
