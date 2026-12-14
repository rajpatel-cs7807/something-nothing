import { THEME_IDS, type ThemeId } from '../content/ids';

/**
 * The four looks she can pick. The page's colours and fonts are CSS variables
 * (see `styles/index.css`, one block per `[data-theme]`); this file holds the
 * matching colours for the 3D world and the canvas keepsakes, which can't read CSS.
 */

export interface WorldPalette {
    /** True for the dark themes: glows add light; on light themes they're painted normally. */
    dark: boolean;
    background: string;
    /** Sky light and ground light for the hemisphere light. */
    sky: string;
    ground: string;
    accent: string;
    accent2: string;
    accent3: string;
    /** Placed stars and their halo. */
    star: string;
    /** Paper notes in the jar. */
    chits: string[];
    box: string;
    ribbon: string;
    wax: string;
    petals: string[];
    leaf: string;
    stem: string;
}

/** Colours for the downloadable image of her constellation. */
export interface ArtPalette {
    top: string;
    bottom: string;
    haze: string;
    line: string;
    star: string;
    glow: string;
    text: string;
    soft: string;
    backgroundStars: string;
}

export interface Theme {
    id: ThemeId;
    /** Shown on the picker cards: background, then two accents. */
    swatch: [string, string, string];
    world: WorldPalette;
    art: ArtPalette;
}

export const THEMES: Record<ThemeId, Theme> = {
    midnight: {
        id: 'midnight',
        swatch: ['#0c0a12', '#ffb547', '#f2a7b5'],
        world: {
            dark: true,
            background: '#0c0a12',
            sky: '#f2a7b5',
            ground: '#0c0a12',
            accent: '#ffb547',
            accent2: '#ff7a59',
            accent3: '#f2a7b5',
            star: '#fff6e8',
            chits: ['#f6efe4', '#f6efe4', '#f2a7b5', '#ffb547'],
            box: '#ff7a59',
            ribbon: '#ffb547',
            wax: '#b3263e',
            petals: ['#f2a7b5', '#ffb547', '#ff8f73', '#fff1dc'],
            leaf: '#5d9a62',
            stem: '#4f7d4f',
        },
        art: {
            top: '#07060c',
            bottom: '#1d1328',
            haze: 'rgba(255, 181, 71, 0.18)',
            line: 'rgba(255, 181, 71, 0.9)',
            star: '#fff6e8',
            glow: 'rgba(255, 200, 120, 0.6)',
            text: '#f6efe4',
            soft: '#ffb547',
            backgroundStars: '246, 239, 228',
        },
    },
    lavender: {
        id: 'lavender',
        swatch: ['#f3eefb', '#6a4bd6', '#f4a8c8'],
        world: {
            dark: false,
            background: '#efe8fa',
            sky: '#ffffff',
            ground: '#d8ccf0',
            accent: '#8b6cf0',
            accent2: '#f08bb5',
            accent3: '#7fcfc0',
            star: '#6a4bd6',
            chits: ['#ffffff', '#f6c1d9', '#d9ccff', '#fff1d6'],
            box: '#b7a2f5',
            ribbon: '#f6b3d0',
            wax: '#7d5ce6',
            petals: ['#f6c1d9', '#c9b6ff', '#ffffff', '#ffd9a8'],
            leaf: '#7fb79a',
            stem: '#6aa184',
        },
        art: {
            top: '#f7f2ff',
            bottom: '#dcd0f7',
            haze: 'rgba(240, 139, 181, 0.22)',
            line: 'rgba(106, 75, 214, 0.85)',
            star: '#6a4bd6',
            glow: 'rgba(139, 108, 240, 0.35)',
            text: '#2a2140',
            soft: '#b8336d',
            backgroundStars: '106, 75, 214',
        },
    },
    sunset: {
        id: 'sunset',
        swatch: ['#1f0f1a', '#ffa45c', '#ff7f9b'],
        world: {
            dark: true,
            background: '#1f0f1a',
            sky: '#ffb38a',
            ground: '#1f0f1a',
            accent: '#ffa45c',
            accent2: '#ff6b8b',
            accent3: '#ffd27a',
            star: '#fff0e3',
            chits: ['#fff0e3', '#ffd27a', '#ffb3c2', '#fff0e3'],
            box: '#ff6b8b',
            ribbon: '#ffd27a',
            wax: '#c2304f',
            petals: ['#ff9eb5', '#ffd27a', '#ffa45c', '#fff0e3'],
            leaf: '#6f9a5e',
            stem: '#5c8450',
        },
        art: {
            top: '#2b0f22',
            bottom: '#ff8a5c',
            haze: 'rgba(255, 210, 122, 0.25)',
            line: 'rgba(255, 240, 227, 0.9)',
            star: '#fffaf2',
            glow: 'rgba(255, 210, 122, 0.6)',
            text: '#fff0e3',
            soft: '#ffd27a',
            backgroundStars: '255, 240, 227',
        },
    },
    strawberry: {
        id: 'strawberry',
        swatch: ['#fff3ef', '#c42a5c', '#f7a8bd'],
        world: {
            dark: false,
            background: '#fff0ec',
            sky: '#ffffff',
            ground: '#f8d3d6',
            accent: '#e2557f',
            accent2: '#f59e7a',
            accent3: '#f7a8bd',
            star: '#c42a5c',
            chits: ['#ffffff', '#ffd6e0', '#fff4e3', '#f7a8bd'],
            box: '#f7a8bd',
            ribbon: '#e2557f',
            wax: '#c42a5c',
            petals: ['#ffffff', '#f7a8bd', '#e2557f', '#ffd6a5'],
            leaf: '#86b58a',
            stem: '#72a077',
        },
        art: {
            top: '#fff8f4',
            bottom: '#f9cdd6',
            haze: 'rgba(226, 85, 127, 0.16)',
            line: 'rgba(196, 42, 92, 0.8)',
            star: '#c42a5c',
            glow: 'rgba(226, 85, 127, 0.3)',
            text: '#3b2028',
            soft: '#c42a5c',
            backgroundStars: '196, 42, 92',
        },
    },
};

export const DEFAULT_THEME: ThemeId = 'lavender';

const STORAGE_KEY = 'something-nothing:theme';

export const isThemeId = (value: unknown): value is ThemeId =>
    typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);

/** The theme picked during this visit (each visit starts fresh, see journeyState). */
export function storedTheme(): ThemeId | null {
    try {
        const value = sessionStorage.getItem(STORAGE_KEY);
        return isThemeId(value) ? value : null;
    } catch {
        return null;
    }
}

/** Switches the page's colours (instantly, via CSS variables) and remembers the choice. */
export function applyTheme(id: ThemeId, remember = true) {
    document.documentElement.dataset.theme = id;
    if (!remember) return;
    try {
        sessionStorage.setItem(STORAGE_KEY, id);
    } catch {
        // Private mode: the page still shows it, it just isn't remembered.
    }
}
