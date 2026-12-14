import { createContext, useContext } from 'react';

/**
 * Whether the 3D world is showing. When it isn't (no WebGL, reduced motion,
 * a low-power device, or the scene failed), sections show flat stand-ins for
 * the things she would otherwise tap in 3D.
 */
export type WorldMode = '3d' | 'flat';

export const WorldModeContext = createContext<WorldMode>('flat');

export const useWorldMode = () => useContext(WorldModeContext);
