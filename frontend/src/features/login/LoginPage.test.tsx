import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { publicCopy } from '../../content/public';
import { jsonResponse, mockApi } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const copy = publicCopy.login;

async function setup(options: Parameters<typeof mockApi>[0] = {}) {
    const api = mockApi(options);
    const user = userEvent.setup();
    const view = renderRoute('/');
    const username = await screen.findByLabelText(copy.door.usernameLabel);
    const password = screen.getByLabelText(copy.door.passwordLabel);
    const submit = screen.getByRole('button', { name: copy.door.submit });
    return { api, user, view, username, password, submit };
}

describe('LoginPage', () => {
    it('never shows a name on the public entry screen', async () => {
        await setup();
        expect(document.body.textContent).not.toMatch(/aarti|raj\b/i);
    });

    it('unlocks the riddle clues one after another', async () => {
        const { user } = await setup();
        const cards = () => screen.getAllByRole('button', { name: /^Clue \d/ });

        await user.click(cards()[0]!);
        expect(screen.getByText(copy.riddle.clues[0])).toBeInTheDocument();
        await user.click(cards()[1]!);
        expect(screen.getByText(copy.riddle.clues[1])).toBeInTheDocument();
    });

    it('only enables the button once both fields have something in them', async () => {
        const { user, username, password, submit } = await setup();
        expect(submit).toBeDisabled();

        await user.type(username, '   ');
        await user.type(password, 'x');
        expect(submit).toBeDisabled();

        await user.type(username, 'a');
        expect(submit).toBeEnabled();
    });

    it('answers wrong attempts kindly, rotating replies and nudging toward hints', async () => {
        const { user, username, password, submit } = await setup();
        await user.type(username, 'a');
        await user.type(password, 'wrong');

        await user.click(submit);
        expect(await screen.findByText(copy.wrongAttempt[0])).toBeInTheDocument();
        // The form shakes (and remounts) on a wrong answer, so look the field up again.
        expect(screen.getByLabelText(copy.door.passwordLabel)).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        expect(screen.queryByText(copy.hintNudge)).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: copy.door.submit }));
        expect(await screen.findByText(copy.wrongAttempt[1])).toBeInTheDocument();
        expect(screen.getByText(copy.hintNudge)).toBeInTheDocument();
    });

    it('reveals hints one at a time', async () => {
        const { user } = await setup();

        await user.click(screen.getByRole('button', { name: copy.hintButton }));
        expect(screen.getByText(copy.hints[0])).toBeInTheDocument();

        for (let i = 1; i < copy.hints.length; i++) {
            await user.click(screen.getByRole('button', { name: copy.moreHintButton }));
        }
        expect(screen.getByText(copy.hints.at(-1)!)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: copy.moreHintButton })).not.toBeInTheDocument();
    });

    it('explains rate limiting in minutes', async () => {
        const { user, username, password, submit } = await setup({
            login: () => jsonResponse({ error: 'too_many_attempts', retryAfterSeconds: 130 }, 429),
        });
        await user.type(username, 'a');
        await user.type(password, 'b');
        await user.click(submit);

        expect(await screen.findByText(/try again in about 3 min/)).toBeInTheDocument();
    });

    it('says so when the server cannot be reached', async () => {
        const { user, username, password, submit } = await setup({
            login: () => Promise.reject(new TypeError('offline')),
        });
        await user.type(username, 'a');
        await user.type(password, 'b');
        await user.click(submit);

        expect(await screen.findByText(copy.networkError)).toBeInTheDocument();
    });

    it('sends exactly what was typed and goes to the welcome screen on success', async () => {
        const { api, user, view, username, password, submit } = await setup({
            login: () => new Response(null, { status: 204 }),
        });
        await user.type(username, 'Visitor');
        await user.type(password, 'Open Sesame');
        await user.click(submit);

        await waitFor(() => expect(view.router.state.location.pathname).toBe('/welcome'), {
            timeout: 3000,
        });
        expect(api.bodiesFor('/api/auth/login')).toEqual([
            { username: 'Visitor', password: 'Open Sesame' },
        ]);
    });

    it('skips the checkpoint for a visitor who is already in', async () => {
        mockApi({ loggedIn: true });
        const { router } = renderRoute('/');

        await waitFor(() => expect(router.state.location.pathname).toBe('/welcome'));
    });
});
