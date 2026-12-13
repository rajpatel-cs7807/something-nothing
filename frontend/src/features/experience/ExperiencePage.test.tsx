import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { jsonResponse, mockApi, realContent as content } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

describe('ExperiencePage', () => {
    it('shows a loading state, then every chapter as a headed section', async () => {
        // Hold the content response back so the loading state can be observed.
        let respond!: (response: Response) => void;
        mockApi({ loggedIn: true, content: () => new Promise((resolve) => (respond = resolve)) });
        renderRoute('/space');

        expect(await screen.findByRole('status')).toHaveTextContent('Setting the table');
        respond(jsonResponse(content));

        for (const chapter of content.chapters) {
            expect(
                await screen.findByRole('heading', { level: 2, name: chapter.title }),
            ).toBeInTheDocument();
        }
    });

    it('links each chapter from the desktop navigation', async () => {
        mockApi({ loggedIn: true });
        renderRoute('/space');

        const nav = await screen.findByRole('navigation', { name: 'Chapters' });
        const links = within(nav).getAllByRole('link');
        expect(links).toHaveLength(content.chapters.length);
        expect(links[0]).toHaveAttribute('href', '#chapter-space');
    });

    it('opens and closes the mobile chapter menu', async () => {
        const user = userEvent.setup();
        mockApi({ loggedIn: true });
        renderRoute('/space');

        const toggle = await screen.findByRole('button', { name: 'Open chapter menu' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');

        await user.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getAllByRole('navigation', { name: 'Chapters' })).toHaveLength(2);

        await user.keyboard('{Escape}');
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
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
            await screen.findByRole('heading', { level: 2, name: content.chapters[0]!.title }),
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
