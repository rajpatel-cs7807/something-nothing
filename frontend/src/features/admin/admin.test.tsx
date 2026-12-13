import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { adminCopy as copy } from '../../content/admin';
import { jsonResponse } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';
import { parseOverview } from './adminApi';

const NOTE = {
    id: '9efa3d0d-f5c5-422c-b9d5-82939e3a7a41',
    createdAt: '2026-12-13T13:08:13Z',
    expiresAt: '2027-02-11T13:08:13Z',
    contentType: 'audio/webm',
    sizeBytes: 48_000,
    durationSec: 65,
};

/** A small fake of the owner API. */
function mockOwnerApi({
    signedIn = false,
    notes = [NOTE] as (typeof NOTE)[],
    storage = 'local',
    login = 204,
    deleteStatus = 204,
} = {}) {
    let session = signedIn;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = input.toString();
        const method = init?.method ?? 'GET';
        if (url === '/api/auth/session') return jsonResponse({ authenticated: false });
        if (url === '/api/admin/session') return jsonResponse({ authenticated: session });
        if (url === '/api/admin/login' && method === 'POST') {
            if (login === 204) session = true;
            if (login === 204) return new Response(null, { status: 204 });
            return jsonResponse(
                login === 429
                    ? { error: 'too_many_attempts', retryAfterSeconds: 600 }
                    : { error: 'invalid_credentials' },
                login,
            );
        }
        if (url === '/api/auth/logout' && method === 'POST') {
            session = false;
            return new Response(null, { status: 204 });
        }
        if (url === '/api/admin/voice-notes') {
            if (!session) return jsonResponse({}, 401);
            return jsonResponse({ storage, retentionDays: 60, notes });
        }
        if (url.startsWith('/api/admin/voice-notes/') && method === 'DELETE') {
            if (deleteStatus === 204) notes = notes.filter((n) => !url.endsWith(n.id));
            return new Response(null, { status: deleteStatus });
        }
        return jsonResponse({}, 404);
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

describe('Owner page', () => {
    it('asks a signed-out owner to sign in, then lists the voice notes', async () => {
        const user = userEvent.setup();
        const fetchMock = mockOwnerApi();
        renderRoute('/admin');

        await user.type(await screen.findByLabelText(copy.login.username), 'owner');
        await user.type(screen.getByLabelText(copy.login.password), 'Correct Horse Battery');
        await user.click(screen.getByRole('button', { name: copy.login.submit }));

        expect(await screen.findByRole('heading', { name: copy.title })).toBeInTheDocument();
        const login = fetchMock.mock.calls.find(([url]) => url === '/api/admin/login')!;
        expect(JSON.parse(login[1]!.body as string)).toEqual({
            username: 'owner',
            password: 'Correct Horse Battery',
        });

        const item = within(await screen.findByRole('listitem'));
        expect(item.getByText('1:05 · 47 KB')).toBeInTheDocument();
        const audio = document.querySelector('audio')!;
        expect(audio).toHaveAttribute('src', `/api/admin/voice-notes/${NOTE.id}/audio`);
        expect(audio).toHaveAttribute('preload', 'none');
        expect(screen.getByText(/deleted automatically after 60 days/)).toBeInTheDocument();
    });

    it('says when the details are wrong, and when it is rate-limited', async () => {
        const user = userEvent.setup();
        mockOwnerApi({ login: 401 });
        renderRoute('/admin');
        await user.type(await screen.findByLabelText(copy.login.username), 'owner');
        await user.type(screen.getByLabelText(copy.login.password), 'nope');
        await user.click(screen.getByRole('button', { name: copy.login.submit }));
        expect(await screen.findByRole('alert')).toHaveTextContent(copy.login.invalid);
        expect(screen.getByLabelText(copy.login.password)).toHaveValue('');

        mockOwnerApi({ login: 429 });
        await user.type(screen.getByLabelText(copy.login.password), 'again');
        await user.click(screen.getByRole('button', { name: copy.login.submit }));
        expect(await screen.findByRole('alert')).toHaveTextContent('10 min');
    });

    it('deletes a recording only after confirmation', async () => {
        const user = userEvent.setup();
        const fetchMock = mockOwnerApi({ signedIn: true });
        renderRoute('/admin');

        await user.click(await screen.findByRole('button', { name: copy.delete }));
        expect(screen.getByText(copy.confirmDelete)).toHaveFocus();
        await user.click(screen.getByRole('button', { name: copy.confirmNo }));
        expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);

        await user.click(screen.getByRole('button', { name: copy.delete }));
        await user.click(screen.getByRole('button', { name: copy.confirmYes }));

        expect(await screen.findByText(copy.deleted)).toBeInTheDocument();
        expect(screen.getByText(copy.empty)).toBeInTheDocument();
        const del = fetchMock.mock.calls.find(([, init]) => init?.method === 'DELETE')!;
        expect(del[0]).toBe(`/api/admin/voice-notes/${NOTE.id}`);
        expect(new Headers(del[1]!.headers).has('X-XSRF-TOKEN')).toBe(true);
    });

    it('keeps the recording and says so when deleting fails', async () => {
        const user = userEvent.setup();
        mockOwnerApi({ signedIn: true, deleteStatus: 500 });
        renderRoute('/admin');

        await user.click(await screen.findByRole('button', { name: copy.delete }));
        await user.click(screen.getByRole('button', { name: copy.confirmYes }));

        expect(await screen.findByRole('alert')).toHaveTextContent(copy.deleteFailed);
        expect(screen.getByRole('listitem')).toBeInTheDocument();
    });

    it('explains when storage is not configured', async () => {
        mockOwnerApi({ signedIn: true, notes: [], storage: 'none' });
        renderRoute('/admin');
        expect(await screen.findByText(copy.notConfigured)).toBeInTheDocument();
    });

    it('signs out', async () => {
        const user = userEvent.setup();
        mockOwnerApi({ signedIn: true });
        renderRoute('/admin');

        await user.click(await screen.findByRole('button', { name: copy.logout }));
        expect(await screen.findByRole('heading', { name: copy.login.title })).toBeInTheDocument();
    });
});

describe('parseOverview', () => {
    it('rejects unexpected data instead of rendering it', () => {
        expect(() => parseOverview({ storage: 'ftp', retentionDays: 60, notes: [] })).toThrow();
        expect(() =>
            parseOverview({ storage: 'local', retentionDays: 60, notes: [{ id: 1 }] }),
        ).toThrow();
        expect(parseOverview({ storage: 'imagekit', retentionDays: 30, notes: [] }).storage).toBe(
            'imagekit',
        );
    });
});
