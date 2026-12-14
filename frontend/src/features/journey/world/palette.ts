import type { MoodId } from '../../../content/ids';

/** Fixed colours of the world, matching the CSS tokens. */
export const COLORS = {
    night: '#0c0a12',
    cream: '#f6efe4',
    marigold: '#ffb547',
    ember: '#ff7a59',
    rose: '#f2a7b5',
    plum: '#2a1d33',
} as const;

/** The light that fills the world for each mood (and before she picks one). */
export const MOOD_LIGHT: Record<MoodId | '', string> = {
    '': '#ffb547',
    sunny: '#ffc94d',
    sleepy: '#8fa7ff',
    chaos: '#ff5d73',
    filmy: '#d98cff',
};
