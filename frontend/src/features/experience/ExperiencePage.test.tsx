import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CHAPTER_IDS } from '../../content/ids';
import { loadProgress, saveProgress } from '../../lib/progress';
import { jsonResponse, mockApi, realContent as content } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const { chapters, ui } = content;
const section = (id: string) => document.getElementById(`chapter-${id}`)!;
const continueLabel = (i: number) => ui.continueTo.replace('{title}', chapters[i + 1]!.title);

async function openSpace() {
    const user = userEvent.setup();
    mockApi({ loggedIn: true });
    const view = renderRoute('/space');
    await screen.findByRole('heading', { level: 2, name: chapters[0]!.title });
    return { user, ...view };
}

describe('ExperiencePage: loading', () => {
    it('shows a loading state, then the chapters', async () => {
        // Hold the content response back so the loading state can be observed.
        let respond!: (response: Response) => void;
        mockApi({ loggedIn: true, content: () => new Promise((resolve) => (respond = resolve)) });
        renderRoute('/space');

        // The private area is a lazy chunk; on a cold start it can take over a second to load.
        expect(await screen.findByRole('status', {}, { timeout: 5000 })).toHaveTextContent(
            'Setting the table',
        );
        respond(jsonResponse(content));

        for (const chapter of chapters) {
            expect(
                await screen.findByRole('heading', { level: 2, name: chapter.title }),
            ).toBeInTheDocument();
        }
    });

    it('shows an error with a working retry when content fails to load', async () => {
        const user = userEvent.setup();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const responses = [jsonResponse({ error: 'nope' }, 500), jsonResponse(content)];
        mockApi({ loggedIn: true, content: () => responses.shift()! });
        renderRoute('/space');

        const alert = await screen.findByRole('alert');
        await user.click(within(alert).getByRole('button', { name: 'Try again' }));

        expect(
            await screen.findByRole('heading', { level: 2, name: chapters[0]!.title }),
        ).toBeInTheDocument();
    });

    it('treats malformed content as an error instead of rendering half a page', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        mockApi({ loggedIn: true, content: () => jsonResponse({ chapters: [] }) });
        renderRoute('/space');

        expect(await screen.findByRole('alert')).toBeInTheDocument();
    });

    it('returns to the checkpoint if the session has expired', async () => {
        // The session passes the route check, then expires before content loads.
        const api = mockApi({
            loggedIn: true,
            content: () => {
                api.setLoggedIn(false);
                return jsonResponse({}, 401);
            },
        });
        const { router } = renderRoute('/space');

        await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    });
});

describe('ExperiencePage: progression', () => {
    it('starts with only the first chapter open', async () => {
        await openSpace();

        expect(section('space')).toHaveAttribute('data-status', 'open');
        for (const chapter of chapters.slice(1)) {
            expect(section(chapter.id)).toHaveAttribute('data-status', 'locked');
        }
        expect(screen.getAllByText('0 of 6 chapters done').length).toBeGreaterThan(0);
    });

    it('lists every chapter in the nav, but only links the open ones', async () => {
        await openSpace();
        const nav = screen.getAllByRole('navigation', { name: 'Chapters' })[0]!;

        expect(within(nav).getAllByRole('link')).toHaveLength(1);
        expect(within(nav).getByRole('link')).toHaveAttribute('href', '#chapter-space');
        expect(within(nav).getAllByText('(locked)')).toHaveLength(chapters.length - 1);
    });

    it('Continue completes a chapter, opens the next, scrolls to it and saves', async () => {
        const { user } = await openSpace();

        await user.click(screen.getByRole('button', { name: continueLabel(0) }));

        expect(section('space')).toHaveAttribute('data-status', 'done');
        expect(within(section('space')).getByText(ui.revisit)).toBeInTheDocument();
        expect(section('happiness')).toHaveAttribute('data-status', 'open');
        expect(section('fun')).toHaveAttribute('data-status', 'locked');
        await waitFor(() => expect(section('happiness').scrollIntoView).toHaveBeenCalled());
        expect(loadProgress().completedChapters).toEqual(['space']);
    });

    it('restores progress after a refresh and offers to jump back in', async () => {
        saveProgress({ completedChapters: ['space', 'happiness'] });
        const { user } = await openSpace();

        expect(section('happiness')).toHaveAttribute('data-status', 'done');
        expect(section('fun')).toHaveAttribute('data-status', 'open');
        expect(section('cinema')).toHaveAttribute('data-status', 'locked');

        await user.click(
            screen.getByRole('button', { name: ui.jumpTo.replace('{title}', chapters[2]!.title) }),
        );
        expect(section('fun').scrollIntoView).toHaveBeenCalled();
    });

    it('celebrates when every chapter is done', async () => {
        saveProgress({ completedChapters: CHAPTER_IDS.slice(0, 5) });
        const { user } = await openSpace();

        await user.click(screen.getByRole('button', { name: ui.finish }));
        expect(await screen.findByText(ui.allDone)).toBeInTheDocument();
        expect(loadProgress().completedChapters).toHaveLength(6);
    });

    it('opens and closes the mobile chapter menu', async () => {
        const { user } = await openSpace();

        const toggle = screen.getByRole('button', { name: 'Open chapter menu' });
        await user.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getAllByRole('navigation', { name: 'Chapters' })).toHaveLength(2);

        await user.keyboard('{Escape}');
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
});
