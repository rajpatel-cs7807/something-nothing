import { afterEach, describe, expect, it, vi } from 'vitest';

import { flush, formatSpan, startVisit, track } from './activity';

describe('activity log', () => {
    afterEach(() => {
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    it('records nothing before a visit starts, then sends a batch', async () => {
        const fetchMock = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValue(new Response(null, { status: 204 }));
        document.cookie = 'XSRF-TOKEN=token';

        track('section', 'The jar');
        flush();
        expect(fetchMock).not.toHaveBeenCalled();

        startVisit();
        track('jar-note', 'Sweet: hello');
        flush();
        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

        const [path, init] = fetchMock.mock.calls[0]!;
        expect(path).toBe('/api/activity');
        const body = JSON.parse(String(init?.body)) as {
            visit: string;
            events: { kind: string; detail: string }[];
        };
        expect(body.visit).toMatch(/^[a-z0-9-]{8,36}$/);
        expect(body.events).toEqual([
            expect.objectContaining({ kind: 'jar-note', detail: 'Sweet: hello' }),
        ]);
    });

    it('formats how long something took', () => {
        expect(formatSpan(5_000)).toBe('5s');
        expect(formatSpan(245_000)).toBe('4m 05s');
        expect(formatSpan(3_720_000)).toBe('1h 02m');
    });
});
