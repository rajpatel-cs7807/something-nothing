import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { publicCopy } from '../../content/public';
import { highlightSubsequence } from '../../lib/text';
import { saveProgress } from '../../lib/progress';
import { jsonResponse, mockApi } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const copy = publicCopy.login;

async function setup(options: Parameters<typeof mockApi>[0] = {}) {
    const api = mockApi(options);
    const user = userEvent.setup();
    const view = renderRoute('/');
    const username = await screen.findByLabelText(copy.form.usernameLabel);
    const password = screen.getByLabelText(copy.form.passwordLabel);
    const submit = screen.getByRole('button', { name: copy.form.submit });
    return { api, user, view, username, password, submit };
}

describe('LoginPage', () => {
    it('keeps the clue sentence able to spell the secret word', () => {
        expect(highlightSubsequence(copy.clueSentence, copy.secretWord)).not.toBeNull();
    });

    it('never shows a name on the public entry screen', async () => {
        await setup();
        expect(document.body.textContent).not.toMatch(/aarti|raj\b/i);
    });

    it('highlights the clue letters on the page', async () => {
        await setup();
        const letters = [...document.querySelectorAll('[data-clue]')].map((el) => el.textContent);
        expect(letters.join('').toLowerCase()).toBe(copy.secretWord);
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
        expect(password).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByText(copy.hintNudge)).not.toBeInTheDocument();

        await user.click(submit);
        expect(await screen.findByText(copy.wrongAttempt[1])).toBeInTheDocument();
        expect(screen.getByText(copy.hintNudge)).toBeInTheDocument();
    });

    it('reveals hints one at a time, ending with the answer', async () => {
        const { user } = await setup();

        await user.click(screen.getByRole('button', { name: copy.hintButton }));
        expect(screen.getByText(copy.hints[0])).toBeInTheDocument();

        for (let i = 1; i < copy.hints.length; i++) {
            await user.click(screen.getByRole('button', { name: copy.moreHintButton }));
        }
        expect(screen.getByText(new RegExp(`“${copy.secretWord}”`))).toBeInTheDocument();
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

    it('lets the password be shown and hidden', async () => {
        const { user, password } = await setup();
        const toggle = screen.getByRole('button', { name: copy.form.showPassword });

        await user.click(toggle);
        expect(password).toHaveAttribute('type', 'text');
        expect(toggle).toHaveAttribute('aria-pressed', 'true');

        await user.click(toggle);
        expect(password).toHaveAttribute('type', 'password');
    });

    it('sends exactly what was typed and goes to the disclaimer on success', async () => {
        const { api, user, view, username, password, submit } = await setup({
            login: () => new Response(null, { status: 204 }),
        });
        await user.type(username, 'Visitor');
        await user.type(password, 'Open Sesame');
        await user.click(submit);

        await waitFor(() => expect(view.router.state.location.pathname).toBe('/hello'));
        expect(api.bodiesFor('/api/auth/login')).toEqual([
            { username: 'Visitor', password: 'Open Sesame' },
        ]);
    });

    it('skips the checkpoint for a visitor who is already in', async () => {
        mockApi({ loggedIn: true });
        saveProgress({ seenIntro: true });
        const { router } = renderRoute('/');

        await waitFor(() => expect(router.state.location.pathname).toBe('/space'));
    });
});
