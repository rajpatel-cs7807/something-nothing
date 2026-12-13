import { describe, expect, it } from 'vitest';

import {
    EMPTY_PROGRESS,
    issueCertificate,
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
                challengeDone: 'definitely',
                finaleDone: 1,
            }),
        );
        expect(loadProgress()).toEqual({
            seenIntro: false,
            completedChapters: ['space'],
            mood: null,
            favouriteNotes: ['rest'],
            challengeDone: false,
            certificate: null,
            finaleDone: false,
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

describe('certificate', () => {
    it('issues a readable, well-formed number dated today', () => {
        const now = new Date('2026-12-13T10:00:00Z');
        const certificate = issueCertificate(now);
        expect(certificate.id).toMatch(/^SN-2026-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
        expect(certificate.issuedAt).toBe(now.toISOString());
    });

    it('issues different numbers each time', () => {
        const ids = new Set(Array.from({ length: 50 }, () => issueCertificate().id));
        expect(ids.size).toBe(50);
    });

    it('survives a refresh, and a tampered certificate is dropped', () => {
        const certificate = issueCertificate();
        saveProgress({ certificate, challengeDone: true });
        expect(loadProgress()).toMatchObject({ certificate, challengeDone: true });

        localStorage.setItem(
            KEY,
            JSON.stringify({ certificate: { id: '<script>', issuedAt: 'yesterday' } }),
        );
        expect(loadProgress().certificate).toBeNull();
    });
});
