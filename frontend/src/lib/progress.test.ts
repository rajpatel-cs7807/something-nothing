import { describe, expect, it } from 'vitest';

import {
    EMPTY_PROGRESS,
    isChapterUnlocked,
    loadProgress,
    nextChapter,
    saveProgress,
    type Progress,
} from './progress';

const KEY = 'something-nothing:progress:v1';

describe('progress storage', () => {
    it('starts empty', () => {
        expect(loadProgress()).toEqual(EMPTY_PROGRESS);
    });

    it('round-trips and merges partial updates', () => {
        saveProgress({ seenIntro: true });
        saveProgress({ mood: 'good' });
        expect(loadProgress()).toMatchObject({ seenIntro: true, mood: 'good' });
    });

    it('keeps completed chapters in reading order without duplicates', () => {
        saveProgress({ completedChapters: ['fun', 'space', 'fun'] });
        expect(loadProgress().completedChapters).toEqual(['space', 'fun']);
    });

    it('drops unknown or malformed values but keeps the valid ones', () => {
        localStorage.setItem(
            KEY,
            JSON.stringify({
                seenIntro: 'yes',
                completedChapters: ['space', 'bogus'],
                mood: 'ecstatic',
                favouriteNotes: ['rest', 42, 'rest'],
            }),
        );
        expect(loadProgress()).toEqual({
            seenIntro: false,
            completedChapters: ['space'],
            mood: null,
            favouriteNotes: ['rest'],
        });
    });

    it('survives corrupted JSON', () => {
        localStorage.setItem(KEY, '{not json');
        expect(loadProgress()).toEqual(EMPTY_PROGRESS);
    });
});

describe('chapter unlocking', () => {
    const progress = (completed: Progress['completedChapters']): Progress => ({
        ...EMPTY_PROGRESS,
        completedChapters: completed,
    });

    it('opens only the first chapter at the start', () => {
        expect(isChapterUnlocked(progress([]), 'space')).toBe(true);
        expect(isChapterUnlocked(progress([]), 'happiness')).toBe(false);
    });

    it('opens each chapter once the previous one is done', () => {
        const p = progress(['space', 'happiness']);
        expect(isChapterUnlocked(p, 'fun')).toBe(true);
        expect(isChapterUnlocked(p, 'cinema')).toBe(false);
    });

    it('points at the first unfinished chapter, or null when all are done', () => {
        expect(nextChapter(progress(['space']))).toBe('happiness');
        expect(
            nextChapter(progress(['space', 'happiness', 'fun', 'cinema', 'surprise', 'note'])),
        ).toBeNull();
    });
});
