import { adminCopy } from '../../content/admin';
import { fillTemplate } from '../../lib/text';

const copy = adminCopy.activity;

/** One logged event, as the owner API returns it. */
export interface ActivityEvent {
    id: number;
    visit: string | null;
    kind: string;
    detail: string;
    at: number;
}

/** A visit (one browser tab), or a run of riddle attempts before one. */
export interface ActivityGroup {
    key: string;
    door: boolean;
    start: number;
    end: number;
    device: string;
    /** In time order, without the "still here" pings. Repeats are folded into `times`. */
    lines: { id: number; at: number; icon: string; text: string; times: number }[];
}

/** Hand-checked so the admin chunk doesn't pull in zod. */
export function parseActivity(data: unknown): { total: number; events: ActivityEvent[] } {
    const d = data as { total?: unknown; events?: unknown };
    if (typeof d?.total !== 'number' || !Array.isArray(d.events)) {
        throw new Error('Unexpected activity response');
    }
    return {
        total: d.total,
        events: d.events.map((raw) => {
            const e = raw as Record<string, unknown>;
            if (
                typeof e.id !== 'number' ||
                typeof e.kind !== 'string' ||
                typeof e.at !== 'string' ||
                (e.visit !== null && typeof e.visit !== 'string')
            ) {
                throw new Error('Unexpected activity event');
            }
            return {
                id: e.id,
                visit: e.visit,
                kind: e.kind,
                detail: typeof e.detail === 'string' ? e.detail : '',
                at: Date.parse(e.at),
            };
        }),
    };
}

/** The icon and sentence for one event. */
export function describe(event: Pick<ActivityEvent, 'kind' | 'detail'>): [string, string] {
    const [icon, template] = copy.kinds[event.kind] ?? ['•', `${event.kind}: {detail}`];
    let detail = event.detail;
    if (event.kind === 'voice') detail = copy.voiceSteps[detail] ?? detail;
    if (event.kind === 'gift') detail = copy.giftSteps[detail] ?? detail;
    const text = fillTemplate(template, { detail }).trim();
    return [icon, text.charAt(0).toUpperCase() + text.slice(1)];
}

/** Riddle attempts more than this far apart are shown as separate runs. */
const DOOR_GAP_MS = 30 * 60 * 1000;

/**
 * Groups events (any order) into visits, newest visit first. Attempts at the riddle
 * have no visit, so each run of them gets its own group.
 */
export function groupActivity(events: ActivityEvent[]): ActivityGroup[] {
    const ordered = [...events].sort((a, b) => a.at - b.at || a.id - b.id);
    const groups = new Map<string, ActivityGroup>();
    let door: ActivityGroup | null = null;

    for (const event of ordered) {
        let group: ActivityGroup | undefined;
        if (event.visit === null) {
            if (!door || event.at - door.end > DOOR_GAP_MS) {
                door = {
                    key: `door-${event.id}`,
                    door: true,
                    start: event.at,
                    end: event.at,
                    device: '',
                    lines: [],
                };
                groups.set(door.key, door);
            }
            group = door;
        } else {
            group = groups.get(event.visit);
            if (!group) {
                group = {
                    key: event.visit,
                    door: false,
                    start: event.at,
                    end: event.at,
                    device: '',
                    lines: [],
                };
                groups.set(event.visit, group);
            }
        }
        group.end = Math.max(group.end, event.at);
        if (event.kind === 'visit-start' && !group.device) group.device = event.detail;
        if (event.kind === 'ping') continue;

        const [icon, text] = describe(event);
        const last = group.lines[group.lines.length - 1];
        if (last && last.text === text) {
            last.times += 1;
        } else {
            group.lines.push({ id: event.id, at: event.at, icon, text, times: 1 });
        }
    }
    return [...groups.values()].sort((a, b) => b.end - a.end);
}

/** Numbers for the top of the panel. */
export function summarize(events: ActivityEvent[], groups: ActivityGroup[]) {
    const count = (kind: string, detail?: (d: string) => boolean) =>
        events.filter((e) => e.kind === kind && (!detail || detail(e.detail))).length;
    const visits = groups.filter((g) => !g.door);
    return {
        visits: visits.length,
        timeMs: visits.reduce((sum, g) => sum + (g.end - g.start), 0),
        notes: count('jar-note'),
        voice: count('voice', (d) => d.startsWith('sent')),
        wrong: count('riddle-wrong'),
    };
}
