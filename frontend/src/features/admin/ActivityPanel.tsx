import { useCallback, useEffect, useState } from 'react';

import { adminCopy } from '../../content/admin';
import { formatSpan } from '../../lib/activity';
import { deleteRequest, getJson } from '../../lib/api';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';
import {
    groupActivity,
    parseActivity,
    summarize,
    type ActivityEvent,
    type ActivityGroup,
} from './activityLog';

const copy = adminCopy.activity;
const REFRESH_MS = 20_000;
/** A page that is open and visible pings every 2 minutes. */
const ONLINE_MS = 3 * 60 * 1000;
/** A visit shows its latest lines until expanded. */
const PREVIEW_LINES = 12;

const formatDay = (ms: number) =>
    new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    }).format(ms);
const formatClock = (ms: number) =>
    new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium' }).format(ms);

function ago(ms: number, now: number) {
    const minutes = Math.round((now - ms) / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    return formatDay(ms);
}

/**
 * Everything she does on the site, visit by visit: where she went, what she opened,
 * how long she stayed. Refreshes itself, and says when she is on the site right now.
 */
export function ActivityPanel() {
    const [events, setEvents] = useState<ActivityEvent[] | null | 'failed'>(null);
    const [now, setNow] = useState(() => Date.now());
    const [confirming, setConfirming] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const load = useCallback((signal?: AbortSignal) => {
        getJson('/api/admin/activity?limit=3000', parseActivity, signal)
            .then((result) => {
                setEvents(result.events);
                setNow(Date.now());
            })
            .catch(() => {
                if (!signal?.aborted) setEvents((current) => (current ? current : 'failed'));
            });
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal);
        const timer = window.setInterval(() => load(controller.signal), REFRESH_MS);
        return () => {
            controller.abort();
            window.clearInterval(timer);
        };
    }, [load]);

    const clear = async () => {
        setConfirming(false);
        try {
            const response = await deleteRequest('/api/admin/activity');
            setNotice(response.ok ? copy.cleared : copy.clearFailed);
            if (response.ok) setEvents([]);
        } catch {
            setNotice(copy.clearFailed);
        }
    };

    const ready = Array.isArray(events) ? events : null;
    const groups = ready ? groupActivity(ready) : [];
    const stats = ready ? summarize(ready, groups) : null;
    const latest = groups.find((group) => !group.door);
    // Online: the newest event of a visit is recent, and it isn't her leaving.
    const newest = ready
        ?.filter((event) => event.visit !== null)
        .reduce<ActivityEvent | null>((a, b) => (a && a.at >= b.at ? a : b), null);
    const online = newest != null && now - newest.at < ONLINE_MS && newest.kind !== 'leave';

    return (
        <section
            id="activity"
            aria-labelledby="activity-admin-title"
            className="mt-16 border-t border-cream/10 pt-10"
        >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="activity-admin-title" className="text-3xl">
                    {copy.title}
                </h2>
                {latest && (
                    <p
                        className={`flex items-center gap-2 text-sm font-semibold ${online ? 'text-marigold' : 'text-mist'}`}
                    >
                        <span
                            aria-hidden
                            className={`size-2.5 rounded-full ${online ? 'animate-pulse bg-marigold' : 'bg-mist/50'}`}
                        />
                        {online
                            ? copy.online
                            : fillTemplate(copy.lastSeen, { when: ago(latest.end, now) })}
                    </p>
                )}
            </div>
            <p className="mt-1 text-xs text-mist">{copy.autoRefresh}</p>

            {events === null && <p className="mt-4 text-mist">{copy.loading}</p>}
            {events === 'failed' && <p className="mt-4 text-ember">{copy.loadFailed}</p>}
            {ready && ready.length === 0 && <p className="mt-4 text-mist">{copy.empty}</p>}

            {stats && ready && ready.length > 0 && (
                <>
                    <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {[
                            [String(stats.visits), copy.stats.visits],
                            [formatSpan(stats.timeMs), copy.stats.time],
                            [String(stats.notes), copy.stats.notes],
                            [String(stats.voice), copy.stats.voice],
                            [String(stats.wrong), copy.stats.wrong],
                        ].map(([value, label]) => (
                            <div
                                key={label}
                                className="rounded-xl border border-cream/10 bg-dusk/70 p-3"
                            >
                                <dt className="text-xs text-mist">{label}</dt>
                                <dd className="font-display text-xl font-bold whitespace-nowrap text-marigold tabular-nums">
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <ol className="mt-6 grid gap-4">
                        {groups.map((group, i) => (
                            <VisitCard key={group.key} group={group} open={i === 0} />
                        ))}
                    </ol>
                </>
            )}

            {confirming ? (
                <div className="mt-6 bg-ember/15 p-4">
                    <p className="font-semibold">{copy.confirmClear}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Button onClick={clear}>{copy.confirmYes}</Button>
                        <Button variant="secondary" onClick={() => setConfirming(false)}>
                            {copy.confirmNo}
                        </Button>
                    </div>
                </div>
            ) : (
                ready &&
                ready.length > 0 && (
                    <Button variant="quiet" className="mt-6" onClick={() => setConfirming(true)}>
                        {copy.clear}
                    </Button>
                )
            )}
            <p role="status" className="mt-3 min-h-6 text-sm text-marigold">
                {notice}
            </p>
        </section>
    );
}

function VisitCard({ group, open }: { group: ActivityGroup; open: boolean }) {
    const [expanded, setExpanded] = useState(false);
    const lines = expanded ? group.lines : group.lines.slice(-PREVIEW_LINES);
    const things = group.lines.reduce((sum, line) => sum + line.times, 0);

    return (
        <li className="rounded-2xl border border-cream/10 bg-dusk/80 p-4">
            <details open={open}>
                <summary className="cursor-pointer list-none">
                    <p className="font-semibold">
                        {group.door ? copy.door : copy.visit} · {formatDay(group.start)}
                    </p>
                    <p className="text-sm text-mist">
                        {fillTemplate(copy.visitSummary, {
                            time: formatSpan(group.end - group.start),
                            count: String(things),
                        })}
                        {group.device && ` · ${group.device}`}
                    </p>
                </summary>
                <ol className="mt-3 grid gap-1.5 border-l border-cream/15 pl-4">
                    {lines.map((line) => (
                        <li key={line.id} className="grid grid-cols-[4.5rem_1.5rem_1fr] text-sm">
                            <span className="text-mist tabular-nums">{formatClock(line.at)}</span>
                            <span aria-hidden>{line.icon}</span>
                            <span className="break-words">
                                {line.text}
                                {line.times > 1 && (
                                    <span className="text-mist"> ×{line.times}</span>
                                )}
                            </span>
                        </li>
                    ))}
                </ol>
                {group.lines.length > PREVIEW_LINES && (
                    <Button
                        variant="quiet"
                        className="mt-2"
                        onClick={() => setExpanded((value) => !value)}
                    >
                        {expanded ? copy.showLess : copy.showAll}
                    </Button>
                )}
            </details>
        </li>
    );
}
