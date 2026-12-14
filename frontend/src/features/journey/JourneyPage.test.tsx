import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { mockApi, realContent } from '../../test/mockApi';
import { renderRoute } from '../../test/renderRoute';

const content = realContent;

async function open() {
    const api = mockApi({ loggedIn: true });
    const user = userEvent.setup();
    renderRoute('/journey');
    await screen.findByRole('heading', { level: 1 });
    return { api, user };
}

// jsdom has no WebGL, so these run against the flat version: every 3D action
// has a page control, which is exactly what this checks.
describe('JourneyPage', () => {
    it('greets her by name and lists every section', async () => {
        await open();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            content.meta.recipientName,
        );
        for (const section of content.sections) {
            expect(document.getElementById(section.id)).not.toBeNull();
        }
    });

    it('saves her mood and jar pulls to the server', async () => {
        const { api, user } = await open();

        await user.click(screen.getByRole('button', { name: content.mood.options[1]!.label }));
        expect(screen.getByText(content.mood.options[1]!.reply)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: content.jar.pull }));
        expect(await screen.findByRole('blockquote')).toBeInTheDocument();

        await waitFor(
            () => {
                const saved = api.bodiesFor('/api/journey').at(-1) as Record<string, unknown>;
                expect(saved).toMatchObject({ mood: 'sleepy', compliments: 1 });
            },
            { timeout: 3000 },
        );
    });

    it('opens the gift in three steps and reveals the point', async () => {
        const { user } = await open();
        for (const step of content.gift.steps) {
            await user.click(screen.getByRole('button', { name: step.action }));
        }
        expect(await screen.findByText(content.gift.reveal.title)).toBeInTheDocument();
    });

    it('builds a constellation from the page controls', async () => {
        const { user } = await open();
        const add = screen.getByRole('button', { name: content.sky.addRandom });
        await user.click(add);
        await user.click(add);
        expect(screen.getByText('Stars: 2')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: content.sky.undo }));
        expect(screen.getByText('Stars: 1')).toBeInTheDocument();
    });

    it('seals with the keyboard and shows the certificate from the server', async () => {
        const { api } = await open();
        const seal = screen.getByRole('button', { name: content.ceremony.hold });

        fireEvent.keyDown(seal, { key: ' ' });
        expect(await screen.findByText(content.ceremony.done, {}, { timeout: 4000 })).toBeVisible();
        await waitFor(() =>
            expect(api.fetchMock).toHaveBeenCalledWith(
                '/api/journey/certificate',
                expect.objectContaining({ method: 'POST' }),
            ),
        );
        expect(
            await screen.findByRole('button', { name: content.certificate.download }),
        ).toBeInTheDocument();
    });
});
