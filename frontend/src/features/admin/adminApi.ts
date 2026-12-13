/** Owner API: types and hand-written response checks (no zod needed for three fields). */

export interface AdminVoiceNote {
    id: string;
    createdAt: string;
    expiresAt: string;
    contentType: string;
    sizeBytes: number;
    durationSec: number;
}

export interface AdminOverview {
    storage: 'local' | 'imagekit' | 'none';
    retentionDays: number;
    notes: AdminVoiceNote[];
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function parseNote(data: unknown): AdminVoiceNote {
    const d = (data ?? {}) as Record<string, unknown>;
    if (
        !isString(d.id) ||
        !isString(d.createdAt) ||
        !isString(d.expiresAt) ||
        !isString(d.contentType) ||
        !isNumber(d.sizeBytes) ||
        !isNumber(d.durationSec)
    ) {
        throw new Error('Unexpected voice note');
    }
    return {
        id: d.id,
        createdAt: d.createdAt,
        expiresAt: d.expiresAt,
        contentType: d.contentType,
        sizeBytes: d.sizeBytes,
        durationSec: d.durationSec,
    };
}

export function parseOverview(data: unknown): AdminOverview {
    const d = (data ?? {}) as Record<string, unknown>;
    if (
        (d.storage !== 'local' && d.storage !== 'imagekit' && d.storage !== 'none') ||
        !isNumber(d.retentionDays) ||
        !Array.isArray(d.notes)
    ) {
        throw new Error('Unexpected voice-note overview');
    }
    return { storage: d.storage, retentionDays: d.retentionDays, notes: d.notes.map(parseNote) };
}

export const audioUrl = (id: string) => `/api/admin/voice-notes/${encodeURIComponent(id)}/audio`;
