import { useCallback, useEffect, useState } from 'react';

import { adminCopy } from '../../content/admin';
import { deleteRequest, getJson } from '../../lib/api';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';

const copy = adminCopy.messages;

interface Message {
    id: number;
    text: string;
    createdAt: string;
}

interface Overview {
    messages: Message[];
    hellos: { count: number; lastAt: string | null };
}

/** Hand-checked so the admin chunk doesn't pull in zod for one small response. */
function parseOverview(data: unknown): Overview {
    const d = data as { messages?: unknown; hellos?: { count?: unknown; lastAt?: unknown } };
    if (!Array.isArray(d?.messages) || typeof d.hellos?.count !== 'number') {
        throw new Error('Unexpected messages response');
    }
    return {
        messages: d.messages.map((raw) => {
            const m = raw as Record<string, unknown>;
            if (
                typeof m.id !== 'number' ||
                typeof m.text !== 'string' ||
                typeof m.createdAt !== 'string'
            ) {
                throw new Error('Unexpected message');
            }
            return { id: m.id, text: m.text, createdAt: m.createdAt };
        }),
        hellos: {
            count: d.hellos.count,
            lastAt: typeof d.hellos.lastAt === 'string' ? d.hellos.lastAt : null,
        },
    };
}

const formatWhen = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(iso),
    );

/** Her written messages, and how many times she said hi. */
export function MessagesPanel() {
    const [overview, setOverview] = useState<Overview | null | 'failed'>(null);

    const load = useCallback((signal?: AbortSignal) => {
        getJson('/api/admin/messages', parseOverview, signal)
            .then(setOverview)
            .catch(() => {
                if (!signal?.aborted) setOverview('failed');
            });
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal);
        return () => controller.abort();
    }, [load]);

    const remove = async (id: number) => {
        const response = await deleteRequest(`/api/admin/messages/${id}`).catch(() => null);
        if (response && (response.ok || response.status === 404)) load();
    };

    return (
        <section aria-labelledby="messages-title" className="mt-16 border-t border-cream/10 pt-10">
            <h2 id="messages-title" className="text-3xl">
                {copy.title}
            </h2>
            {overview === null && <p className="mt-4 text-mist">{copy.loading}</p>}
            {overview === 'failed' && <p className="mt-4 text-ember">{copy.loadFailed}</p>}
            {overview && overview !== 'failed' && (
                <>
                    <p className="mt-4 text-sm text-mist">
                        {fillTemplate(copy.hellos, { count: String(overview.hellos.count) })}
                        {overview.hellos.lastAt &&
                            ` ${fillTemplate(copy.lastHello, { when: formatWhen(overview.hellos.lastAt) })}`}
                    </p>
                    {overview.messages.length === 0 ? (
                        <p className="mt-6 font-serif text-xl text-mist italic">{copy.empty}</p>
                    ) : (
                        <ul className="mt-6 grid gap-4">
                            {overview.messages.map((message) => (
                                <li
                                    key={message.id}
                                    className="border border-cream/10 bg-dusk/80 p-5"
                                >
                                    <p className="text-xs text-mist">
                                        {formatWhen(message.createdAt)}
                                    </p>
                                    <p className="mt-2 whitespace-pre-wrap">{message.text}</p>
                                    <Button
                                        variant="quiet"
                                        className="mt-3"
                                        onClick={() => void remove(message.id)}
                                    >
                                        {copy.delete}
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </section>
    );
}
