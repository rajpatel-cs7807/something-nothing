import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import content from '../../../../backend/src/main/resources/content/site-content.json';
import { renderRoute } from '../../test/renderRoute';

const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });

describe('ExperiencePage', () => {
    const fetchMock = vi.fn<typeof fetch>();

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
    });

    it('shows a loading state, then every chapter as a headed section', async () => {
        // Hold the response back so the loading state can be observed.
        let respond!: (response: Response) => void;
        fetchMock.mockReturnValue(new Promise((resolve) => (respond = resolve)));
        renderRoute('/space');

        expect(await screen.findByRole('status')).toHaveTextContent('Setting the table');
        respond(jsonResponse(content));

        for (const chapter of content.chapters) {
            expect(
                await screen.findByRole('heading', { level: 2, name: chapter.title }),
            ).toBeInTheDocument();
        }
        expect(fetchMock).toHaveBeenCalledWith('/api/content', expect.anything());
    });

    it('links each chapter from the desktop navigation', async () => {
        fetchMock.mockResolvedValue(jsonResponse(content));
        renderRoute('/space');

        const nav = await screen.findByRole('navigation', { name: 'Chapters' });
        const links = within(nav).getAllByRole('link');
        expect(links).toHaveLength(content.chapters.length);
        expect(links[0]).toHaveAttribute('href', '#chapter-space');
    });

    it('opens and closes the mobile chapter menu', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(content));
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
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ error: 'nope' }, 500))
            .mockResolvedValueOnce(jsonResponse(content));
        renderRoute('/space');

        const alert = await screen.findByRole('alert');
        await user.click(within(alert).getByRole('button', { name: 'Try again' }));

        expect(
            await screen.findByRole('heading', { level: 2, name: content.chapters[0]!.title }),
        ).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('treats malformed content as an error instead of rendering half a page', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        fetchMock.mockResolvedValue(jsonResponse({ chapters: [] }));
        renderRoute('/space');

        expect(await screen.findByRole('alert')).toBeInTheDocument();
    });
});
