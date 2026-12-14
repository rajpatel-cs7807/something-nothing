import type { ThemeId } from '../../content/ids';
import { DEFAULT_THEME, storedTheme, THEMES, type WorldPalette } from '../../theme/themes';
import { useJourney } from './JourneyProvider';

/** The look she picked (or this device's last pick, or the default). */
export function useThemeId(): ThemeId {
    const { state } = useJourney();
    return state.theme || storedTheme() || DEFAULT_THEME;
}

/** Colours for the 3D world and the canvas keepsakes, following her theme. */
export function useWorldPalette(): WorldPalette {
    return THEMES[useThemeId()].world;
}
