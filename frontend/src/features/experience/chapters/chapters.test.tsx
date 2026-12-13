import { act, screen, within } from '@testing-library/react';
import type * as MotionReact from 'motion/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadProgress, saveProgress } from '../../../lib/progress';
import { mockApi, realContent as content } from '../../../test/mockApi';
import { renderRoute } from '../../../test/renderRoute';
import { FRAME_MS } from './CinemaChapter';

// The cinema only plays while on screen; jsdom has no layout, so call it visible.
vi.mock('motion/react', async (importOriginal) => ({
    ...(await importOriginal<typeof MotionReact>()),
    useInView: () => true,
}));

const section = (id: string) => document.getElementById(`chapter-${id}`)!;

/** Opens /space with every chapter unlocked, so each body can be tested directly. */
async function openAll() {
    saveProgress({ completedChapters: ['space', 'happiness', 'fun', 'cinema', 'surprise'] });
    mockApi({ loggedIn: true });
    renderRoute('/space');
    await screen.findByRole('heading', { level: 2, name: content.chapters[0]!.title });
}

describe('A Little Space for You', () => {
    it('responds to a mood and remembers it', async () => {
        const user = userEvent.setup();
        await openAll();
        const mood = content.space.moods[1]!;

        await user.click(screen.getByRole('radio', { name: mood.label }));

        expect(screen.getByRole('radio', { name: mood.label })).toBeChecked();
        expect(screen.getByText(mood.response)).toBeInTheDocument();
        expect(loadProgress().mood).toBe(mood.id);
    });
});

describe('The Happiness Department', () => {
    const notes = content.happiness.notes;
    const labels = content.happiness.labels;
    const memo = () => within(section('happiness')).getByRole('article');

    it('moves through memos, wrapping around at the end', async () => {
        const user = userEvent.setup();
        await openAll();
        expect(memo()).toHaveTextContent(notes[0]!.text);

        await user.click(screen.getByRole('button', { name: labels.oneMore }));
        expect(memo()).toHaveTextContent(notes[1]!.text);

        for (let i = 1; i < notes.length; i++) {
            await user.click(screen.getByRole('button', { name: labels.oneMore }));
        }
        expect(memo()).toHaveTextContent(notes[0]!.text);
    });

    it('shuffles to a different memo', async () => {
        const user = userEvent.setup();
        await openAll();

        await user.click(screen.getByRole('button', { name: labels.shuffle }));
        expect(memo()).not.toHaveTextContent(notes[0]!.text);
    });

    it('keeps and un-keeps a memo, saved across visits', async () => {
        const user = userEvent.setup();
        await openAll();

        const keep = screen.getByRole('button', { name: new RegExp(labels.save) });
        await user.click(keep);
        expect(keep).toHaveAttribute('aria-pressed', 'true');
        expect(loadProgress().favouriteNotes).toEqual([notes[0]!.id]);

        await user.click(screen.getByRole('button', { name: /Your kept memos \(1\)/ }));
        expect(screen.getAllByText(notes[0]!.text)).toHaveLength(2);

        await user.click(keep);
        expect(keep).toHaveAttribute('aria-pressed', 'false');
        expect(loadProgress().favouriteNotes).toEqual([]);
        expect(screen.getByText(labels.noneSaved)).toBeInTheDocument();
    });
});

describe('The Fun Zone: Pick your vibe', () => {
    it('gives a forecast for the chosen vibe and can be reset', async () => {
        const user = userEvent.setup();
        await openAll();
        const option = content.fun.vibe.options[2]!;

        await user.click(screen.getByRole('radio', { name: option.label }));
        expect(screen.getByText(option.result)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: content.fun.vibe.again }));
        expect(screen.queryByText(option.result)).not.toBeInTheDocument();
        expect(screen.getByRole('radio', { name: option.label })).not.toBeChecked();
    });
});

describe('The Mini Cinema', () => {
    const { scenes, labels } = content.cinema;

    beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
    afterEach(() => vi.useRealTimers());

    const setup = async () => {
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        await openAll();
        return { user, cinema: within(section('cinema')) };
    };

    it('waits on a poster until Play, then plays frame by frame to the end', async () => {
        const { user, cinema } = await setup();
        const scene = scenes[0]!;
        expect(cinema.getByText(scene.title, { selector: 'p' })).toBeInTheDocument();

        await user.click(cinema.getByRole('button', { name: labels.play }));
        expect(await cinema.findByText(scene.frames[0]!)).toBeInTheDocument();

        await act(() => vi.advanceTimersByTimeAsync(FRAME_MS));
        expect(await cinema.findByText(scene.frames[1]!)).toBeInTheDocument();

        // Each frame schedules the next, so step through them one at a time.
        for (let i = 1; i < scene.frames.length; i++) {
            await act(() => vi.advanceTimersByTimeAsync(FRAME_MS));
        }
        expect(await cinema.findByText(labels.ended)).toBeInTheDocument();
        expect(cinema.getByRole('button', { name: labels.replay })).toBeInTheDocument();
    });

    it('pauses and resumes', async () => {
        const { user, cinema } = await setup();
        const scene = scenes[0]!;

        await user.click(cinema.getByRole('button', { name: labels.play }));
        await user.click(cinema.getByRole('button', { name: labels.pause }));
        await act(() => vi.advanceTimersByTimeAsync(FRAME_MS * 3));
        expect(cinema.getByText(scene.frames[0]!)).toBeInTheDocument();

        await user.click(cinema.getByRole('button', { name: labels.play }));
        await act(() => vi.advanceTimersByTimeAsync(FRAME_MS));
        expect(await cinema.findByText(scene.frames[1]!)).toBeInTheDocument();
    });

    it('switches scenes and offers a transcript', async () => {
        const { user, cinema } = await setup();
        const other = scenes[1]!;

        await user.click(cinema.getByRole('button', { name: new RegExp(other.title) }));
        expect(cinema.getByRole('button', { name: new RegExp(other.title) })).toHaveAttribute(
            'aria-pressed',
            'true',
        );

        await user.click(cinema.getByRole('button', { name: labels.transcript }));
        const transcript = cinema.getByRole('list', { name: labels.transcript });
        for (const line of other.frames) {
            expect(within(transcript).getByText(line)).toBeInTheDocument();
        }
    });
});

describe('The Surprise Room', () => {
    const { surprise } = content;

    it('opens and closes the card', async () => {
        const user = userEvent.setup();
        await openAll();

        const flip = screen.getByRole('button', { name: surprise.card.flip });
        await user.click(flip);
        expect(flip).toHaveAttribute('aria-pressed', 'true');
        expect(flip).toHaveTextContent(surprise.card.flipBack);
    });

    it('shows the playlist placeholder while no link is set', async () => {
        await openAll();
        const room = within(section('surprise'));

        expect(surprise.playlist.url).toBe('');
        expect(room.getByText(surprise.playlist.placeholder)).toBeInTheDocument();
        expect(room.queryByRole('link', { name: surprise.playlist.open })).not.toBeInTheDocument();
    });

    it('offers every sticker as a download', async () => {
        await openAll();
        for (const item of surprise.stickers.items) {
            const name = surprise.stickers.download.replace('{name}', item.lines.join(' '));
            expect(screen.getByRole('button', { name })).toBeInTheDocument();
        }
    });

    it('downloads a sticker as a PNG', async () => {
        const user = userEvent.setup();
        stubCanvas();
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        await openAll();

        const item = surprise.stickers.items[0]!;
        await user.click(
            screen.getByRole('button', {
                name: surprise.stickers.download.replace('{name}', item.lines.join(' ')),
            }),
        );

        await vi.waitFor(() => expect(click).toHaveBeenCalled());
        const link = click.mock.contexts[0] as HTMLAnchorElement;
        expect(link.download).toBe(`sticker-${item.id}.png`);
    });

    it('says so, kindly, when the browser cannot make the image', async () => {
        const user = userEvent.setup();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
        await openAll();

        await user.click(screen.getByRole('button', { name: surprise.wallpaper.phone }));
        expect(await screen.findByText(/refused to be made/)).toBeInTheDocument();
    });
});

describe('A Little Note', () => {
    it('is signed once, with the sign-off from the content file', async () => {
        await openAll();
        const note = within(section('note'));

        for (const paragraph of content.note.paragraphs) {
            expect(note.getByText(paragraph)).toBeInTheDocument();
        }
        expect(note.getAllByText(content.meta.signature)).toHaveLength(1);
    });
});

/** Minimal canvas + blob plumbing so the export code can run in jsdom. */
function stubCanvas() {
    const ctx = new Proxy(
        {},
        {
            get: (_, prop) => {
                if (prop === 'measureText') return () => ({ width: 10 });
                if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
                    return () => ({ addColorStop: () => {} });
                }
                return () => {};
            },
            set: () => true,
        },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        ctx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) =>
        callback(new Blob(['png'], { type: 'image/png' })),
    );
    vi.stubGlobal('Path2D', class {});
    URL.createObjectURL = vi.fn(() => 'blob:sticker');
    URL.revokeObjectURL = vi.fn();
}
