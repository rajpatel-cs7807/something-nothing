import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { publicCopy } from '../content/public';
import { mockApi } from '../test/mockApi';
import { renderRoute } from '../test/renderRoute';

describe('routes', () => {
    it('renders the entry screen with a single h1 and a skip link', async () => {
        mockApi();
        renderRoute('/');

        expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: publicCopy.skipToContent })).toHaveAttribute(
            'href',
            '#main',
        );
        expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    });

    it('shows the not-found page for unknown paths', async () => {
        mockApi();
        renderRoute('/definitely-not-a-page');

        expect(
            await screen.findByRole('heading', { level: 1, name: publicCopy.notFound.title }),
        ).toBeVisible();
        expect(screen.getByRole('link', { name: publicCopy.notFound.back })).toHaveAttribute(
            'href',
            '/',
        );
    });

    it('sends old addresses to the journey', async () => {
        mockApi({ loggedIn: true });
        const { router } = renderRoute('/space');

        await waitFor(() => expect(router.state.location.pathname).toBe('/journey'), {
            timeout: 4000,
        });
    });
});
