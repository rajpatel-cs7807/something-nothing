import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { adminCopy as copy } from '../../content/admin';
import { ApiError, deleteRequest, getJson, postJson } from '../../lib/api';
import { fillTemplate } from '../../lib/text';
import { useFocusOn } from '../../lib/useFocusOn';
import { Button } from '../../ui/Button';
import { Container } from '../../ui/Container';
import { parseRetryAfter } from '../auth/session';
import { ActivityPanel } from './ActivityPanel';
import { audioUrl, parseOverview, type AdminOverview, type AdminVoiceNote } from './adminApi';
import { JourneyPanel } from './JourneyPanel';
import { MessagesPanel } from './MessagesPanel';

type Auth = 'checking' | 'signedOut' | 'signedIn';

const formatWhen = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(iso),
    );
const formatDay = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(iso));
const formatDuration = (seconds: number) => {
    const whole = Math.round(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
const formatSize = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} KB`
        : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * The owner's page: sign in with the separate owner account, then listen to and
 * delete voice notes, follow her activity, and read her messages and progress.
 *
 * - Nothing on the visitor's side links here, and the visitor's session can't use it:
 *   the API requires the OWNER role.
 * - Audio streams straight from the authenticated API (`no-store`). There are no public
 *   or long-lived links.
 */
export function AdminPage() {
    const [auth, setAuth] = useState<Auth>('checking');

    useEffect(() => {
        const controller = new AbortController();
        getJson(
            '/api/admin/session',
            (d) => (d as { authenticated?: unknown }).authenticated === true,
            controller.signal,
        )
            .then((ok) => setAuth(ok ? 'signedIn' : 'signedOut'))
            .catch(() => {
                if (!controller.signal.aborted) setAuth('signedOut');
            });
        return () => controller.abort();
    }, []);

    return (
        <main id="main" className="min-h-dvh py-12">
            <Container width="text">
                {auth === 'checking' && (
                    <p role="status" className="text-mist">
                        {copy.checking}
                    </p>
                )}
                {auth === 'signedOut' && <OwnerLogin onSignedIn={() => setAuth('signedIn')} />}
                {auth === 'signedIn' && <VoiceNotes onSignedOut={() => setAuth('signedOut')} />}
            </Container>
        </main>
    );
}

function OwnerLogin({ onSignedIn }: { onSignedIn: () => void }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const response = await postJson('/api/admin/login', { username, password });
            if (response.status === 204) {
                onSignedIn();
                return;
            }
            setPassword('');
            if (response.status === 429) {
                const seconds = parseRetryAfter(await response.json().catch(() => null));
                setError(
                    fillTemplate(copy.login.rateLimited, {
                        minutes: String(Math.max(1, Math.ceil(seconds / 60))),
                    }),
                );
            } else {
                setError(response.status === 401 ? copy.login.invalid : copy.login.failed);
            }
        } catch {
            setError(copy.login.failed);
        } finally {
            setBusy(false);
        }
    };

    const field =
        'mt-2 block w-full rounded-xl border border-cream/20 bg-dusk px-4 py-3 text-base focus-visible:border-marigold';

    return (
        <form onSubmit={submit} noValidate className="grid gap-5">
            <h1 className="text-title">{copy.login.title}</h1>
            <label className="font-semibold">
                {copy.login.username}
                <input
                    className={field}
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={error === copy.login.invalid || undefined}
                />
            </label>
            <label className="font-semibold">
                {copy.login.password}
                <input
                    className={field}
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={error === copy.login.invalid || undefined}
                />
            </label>
            <p role="alert" className="min-h-6 text-ember">
                {error}
            </p>
            <Button type="submit" disabled={busy || !username || !password}>
                {busy ? copy.login.submitting : copy.login.submit}
            </Button>
        </form>
    );
}

type Load =
    { state: 'loading' } | { state: 'ready'; overview: AdminOverview } | { state: 'failed' };

function VoiceNotes({ onSignedOut }: { onSignedOut: () => void }) {
    const [load, setLoad] = useState<Load>({ state: 'loading' });
    const [notice, setNotice] = useState<string | null>(null);

    const fetchNotes = useCallback(
        (signal?: AbortSignal) =>
            getJson('/api/admin/voice-notes', parseOverview, signal)
                .then((overview) => setLoad({ state: 'ready', overview }))
                .catch((error: unknown) => {
                    if (signal?.aborted) return;
                    if (
                        error instanceof ApiError &&
                        (error.status === 401 || error.status === 403)
                    ) {
                        onSignedOut();
                        return;
                    }
                    console.error('Loading voice notes failed', error);
                    setLoad({ state: 'failed' });
                }),
        [onSignedOut],
    );

    useEffect(() => {
        const controller = new AbortController();
        void fetchNotes(controller.signal);
        return () => controller.abort();
    }, [fetchNotes]);

    const reload = () => {
        setNotice(null);
        setLoad({ state: 'loading' });
        void fetchNotes();
    };

    const signOut = async () => {
        try {
            await postJson('/api/auth/logout');
        } finally {
            onSignedOut();
        }
    };

    const removed = (id: string) => {
        setNotice(copy.deleted);
        setLoad((current) =>
            current.state === 'ready'
                ? {
                      state: 'ready',
                      overview: {
                          ...current.overview,
                          notes: current.overview.notes.filter((note) => note.id !== id),
                      },
                  }
                : current,
        );
    };

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-title">{copy.title}</h1>
                <div className="flex gap-2">
                    <Button variant="secondary" onClick={reload}>
                        {copy.refresh}
                    </Button>
                    <Button variant="quiet" onClick={signOut}>
                        {copy.logout}
                    </Button>
                </div>
            </div>

            <p role="status" className="mt-2 min-h-6 text-sm text-marigold">
                {notice}
            </p>

            {load.state === 'loading' && <p className="mt-6 text-mist">{copy.loading}</p>}

            {load.state === 'failed' && (
                <div role="alert" className="mt-6">
                    <p className="text-ember">{copy.loadFailed}</p>
                    <Button variant="secondary" className="mt-3" onClick={reload}>
                        {copy.retry}
                    </Button>
                </div>
            )}

            {load.state === 'ready' && (
                <>
                    <p className="mt-4 text-mist">
                        {load.overview.storage === 'none'
                            ? copy.notConfigured
                            : fillTemplate(copy.summary, {
                                  storage: copy.storageNames[load.overview.storage],
                                  days: String(load.overview.retentionDays),
                              })}
                    </p>
                    {load.overview.notes.length === 0 ? (
                        <p className="mt-10 font-serif text-2xl text-mist italic">{copy.empty}</p>
                    ) : (
                        <ul className="mt-8 grid gap-4">
                            {load.overview.notes.map((note) => (
                                <NoteCard key={note.id} note={note} onDeleted={removed} />
                            ))}
                        </ul>
                    )}
                </>
            )}

            <ActivityPanel />
            <MessagesPanel />
            <JourneyPanel />
        </div>
    );
}

function NoteCard({ note, onDeleted }: { note: AdminVoiceNote; onDeleted: (id: string) => void }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const [playError, setPlayError] = useState<string | null>(null);
    const confirmRef = useFocusOn<HTMLParagraphElement>(confirming);
    const received = formatWhen(note.createdAt);

    const remove = async () => {
        setBusy(true);
        setFailed(false);
        try {
            const response = await deleteRequest(
                `/api/admin/voice-notes/${encodeURIComponent(note.id)}`,
            );
            if (response.status === 204 || response.status === 404) {
                onDeleted(note.id);
                return;
            }
            setFailed(true);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <li className="border border-cream/10 bg-dusk/80 p-5">
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
                <p>
                    <span className="text-mist">{copy.received}</span>{' '}
                    <span className="font-semibold">{received}</span>
                </p>
                <p className="text-mist tabular-nums">
                    {formatDuration(note.durationSec)} · {formatSize(note.sizeBytes)}
                </p>
            </div>
            {/* The owner listening to a visitor's recording: no captions exist for it. */}
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <audio
                controls
                preload="none"
                src={audioUrl(note.id)}
                aria-label={fillTemplate(copy.player, { label: received })}
                className="mt-3 w-full"
                onError={() => {
                    // Ask again to find out why (the element itself doesn't say).
                    void fetch(audioUrl(note.id), { headers: { Range: 'bytes=0-0' } })
                        .then((response) =>
                            setPlayError(
                                fillTemplate(copy.playFailed, { status: String(response.status) }),
                            ),
                        )
                        .catch(() =>
                            setPlayError(fillTemplate(copy.playFailed, { status: 'network' })),
                        );
                }}
            />
            {playError && (
                <p role="alert" className="mt-2 text-sm text-ember">
                    {playError}
                </p>
            )}
            <p className="mt-2 text-xs text-mist">
                {copy.expires} {formatDay(note.expiresAt)}
            </p>

            {confirming ? (
                <div className="mt-4 bg-ember/15 p-4">
                    <p ref={confirmRef} tabIndex={-1} className="font-semibold">
                        {copy.confirmDelete}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Button onClick={remove} disabled={busy}>
                            {copy.confirmYes}
                        </Button>
                        <Button variant="secondary" onClick={() => setConfirming(false)}>
                            {copy.confirmNo}
                        </Button>
                    </div>
                </div>
            ) : (
                <Button variant="quiet" className="mt-3" onClick={() => setConfirming(true)}>
                    {copy.delete}
                </Button>
            )}
            {failed && (
                <p role="alert" className="mt-2 text-sm text-ember">
                    {copy.deleteFailed}
                </p>
            )}
        </li>
    );
}
