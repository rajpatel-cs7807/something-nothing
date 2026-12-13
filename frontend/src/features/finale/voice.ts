/** Voice-note helpers shared by the afterparty and its tests. */

/** What the backend says about voice notes (`GET /api/voice-notes/config`). */
export interface VoiceConfig {
    enabled: boolean;
    maxSeconds: number;
    maxBytes: number;
    retentionDays: number;
}

/** Hand-written check of the config response (fields we rely on only). */
export function parseVoiceConfig(data: unknown): VoiceConfig {
    const d = (data ?? {}) as Record<string, unknown>;
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
    const maxSeconds = num(d.maxSeconds);
    const maxBytes = num(d.maxBytes);
    const retentionDays = num(d.retentionDays);
    if (typeof d.enabled !== 'boolean' || !maxSeconds || !maxBytes || !retentionDays) {
        throw new Error('Unexpected voice-note config');
    }
    return { enabled: d.enabled, maxSeconds, maxBytes, retentionDays };
}

/** Used until the config arrives, and if it can't be loaded. */
export const FALLBACK_SECONDS = 120;

export const EXTENSIONS: Record<string, string> = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mp4': 'm4a',
};

/** "1:05" */
export const formatClock = (seconds: number) => {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
