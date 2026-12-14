import { useEffect, useState } from 'react';

import { adminCopy } from '../../content/admin';
import { SECTION_IDS } from '../../content/ids';
import { deleteRequest, getJson } from '../../lib/api';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';

const copy = adminCopy.journey;

interface Summary {
    visited: number;
    compliments: number;
    roasts: number;
    sky: string | null;
    certificate: string | null;
}

/** Hand-checked so the admin chunk doesn't pull in zod for one small response. */
function parseSummary(data: unknown): Summary {
    const d = data as {
        state?: {
            visited?: unknown[];
            compliments?: number;
            roasts?: number;
            sky?: { name?: string } | null;
        };
        certificate?: { id?: string } | null;
    };
    if (typeof d !== 'object' || d === null || typeof d.state !== 'object') {
        throw new Error('Unexpected journey response');
    }
    return {
        visited: Array.isArray(d.state.visited) ? d.state.visited.length : 0,
        compliments: Number(d.state.compliments ?? 0),
        roasts: Number(d.state.roasts ?? 0),
        sky: d.state.sky ? (d.state.sky.name ?? '') : null,
        certificate: d.certificate?.id ?? null,
    };
}

/** Her progress at a glance, plus a reset (useful after testing the site yourself). */
export function JourneyPanel() {
    const [summary, setSummary] = useState<Summary | null | 'failed'>(null);
    const [confirming, setConfirming] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        getJson('/api/admin/journey', parseSummary, controller.signal)
            .then(setSummary)
            .catch(() => {
                if (!controller.signal.aborted) setSummary('failed');
            });
        return () => controller.abort();
    }, [attempt]);

    const reset = async () => {
        setConfirming(false);
        try {
            const response = await deleteRequest('/api/admin/journey');
            setNotice(response.ok ? copy.resetDone : copy.resetFailed);
            if (response.ok) setAttempt((n) => n + 1);
        } catch {
            setNotice(copy.resetFailed);
        }
    };

    return (
        <section
            aria-labelledby="journey-admin-title"
            className="mt-16 border-t border-cream/10 pt-10"
        >
            <h2 id="journey-admin-title" className="text-3xl">
                {copy.title}
            </h2>
            {summary === null && <p className="mt-4 text-mist">{copy.loading}</p>}
            {summary === 'failed' && <p className="mt-4 text-ember">{copy.loadFailed}</p>}
            {summary && summary !== 'failed' && (
                <div className="mt-4 grid gap-2 text-sm">
                    <p className="text-mist">
                        {fillTemplate(copy.summary, {
                            visited: String(summary.visited),
                            total: String(SECTION_IDS.length),
                            compliments: String(summary.compliments),
                            roasts: String(summary.roasts),
                        })}
                    </p>
                    <dl className="grid gap-2">
                        <div className="flex gap-2">
                            <dt className="text-mist">{copy.sky}:</dt>
                            <dd>{summary.sky === null ? copy.noSky : summary.sky || '—'}</dd>
                        </div>
                        <div className="flex gap-2">
                            <dt className="text-mist">{copy.certificate}:</dt>
                            <dd className="tabular-nums">
                                {summary.certificate ?? copy.noCertificate}
                            </dd>
                        </div>
                    </dl>
                </div>
            )}

            {confirming ? (
                <div className="mt-6 bg-ember/15 p-4">
                    <p className="font-semibold">{copy.confirmReset}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Button onClick={reset}>{copy.confirmYes}</Button>
                        <Button variant="secondary" onClick={() => setConfirming(false)}>
                            {copy.confirmNo}
                        </Button>
                    </div>
                </div>
            ) : (
                <Button variant="secondary" className="mt-6" onClick={() => setConfirming(true)}>
                    {copy.reset}
                </Button>
            )}
            <p role="status" className="mt-3 min-h-6 text-sm text-marigold">
                {notice}
            </p>
        </section>
    );
}
