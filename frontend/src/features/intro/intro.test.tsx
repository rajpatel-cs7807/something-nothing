import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { loadProgress } from '../../lib/progress';
import { mockApi, realContent } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const { disclaimer, welcome } = realContent.intro;

describe('private routes', () => {
    it('send logged-out visitors back to the checkpoint', async () => {
        mockApi({ loggedIn: false });
        const { router } = renderRoute('/hello/welcome');

        await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    });
});

describe('DisclaimerPage', () => {
    it('responds to the expectation slider', async () => {
        mockApi({ loggedIn: true });
        renderRoute('/hello');

        const slider = await screen.findByRole('slider', { name: disclaimer.slider.label });
        const start = disclaimer.slider.levels[disclaimer.slider.initial]!;
        expect(slider).toHaveAttribute('aria-valuetext', start.label);
        expect(screen.getByText(start.response)).toBeInTheDocument();

        fireEvent.change(slider, { target: { value: '0' } });
        expect(slider).toHaveAttribute('aria-valuetext', disclaimer.slider.levels[0]!.label);
        expect(await screen.findByText(disclaimer.slider.levels[0]!.response)).toBeInTheDocument();
    });

    it('continues to the welcome', async () => {
        const user = userEvent.setup();
        mockApi({ loggedIn: true });
        const { router } = renderRoute('/hello');

        await user.click(await screen.findByRole('button', { name: disclaimer.continue }));
        await waitFor(() => expect(router.state.location.pathname).toBe('/hello/welcome'));
    });
});

describe('WelcomePage', () => {
    it('greets her by name, as one readable heading', async () => {
        mockApi({ loggedIn: true });
        renderRoute('/hello/welcome');

        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: `Hello, ${realContent.meta.recipientName}.`,
            }),
        ).toBeInTheDocument();
    });

    it('uses the flat backdrop where WebGL is unavailable', async () => {
        mockApi({ loggedIn: true });
        renderRoute('/hello/welcome');

        await screen.findByRole('heading', { level: 1 });
        expect(document.querySelector('[data-backdrop]')).toHaveAttribute('data-backdrop', '2d');
    });

    it('can be skipped, moving focus to Enter, which leads into the space', async () => {
        const user = userEvent.setup();
        mockApi({ loggedIn: true });
        const { router } = renderRoute('/hello/welcome');

        expect(screen.queryByRole('button', { name: welcome.enter })).not.toBeInTheDocument();
        await user.click(await screen.findByRole('button', { name: welcome.skip }));

        const enter = screen.getByRole('button', { name: welcome.enter });
        expect(enter).toHaveFocus();
        expect(screen.queryByRole('button', { name: welcome.skip })).not.toBeInTheDocument();

        await user.click(enter);
        await waitFor(() => expect(router.state.location.pathname).toBe('/space'));
        expect(loadProgress().seenIntro).toBe(true);
    });
});
