/** True when the visitor has asked their OS for less motion. */
export function prefersReducedMotion(): boolean {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Whether it's worth rendering a WebGL scene on this device. Says no when:
 * - reduced motion is requested,
 * - data saver is on,
 * - the device looks low-powered (≤ 2 cores or < 4 GB memory, where reported),
 * - WebGL isn't available at all.
 * Callers then show the 2D fallback, which looks intentional rather than broken.
 */
export function canRender3D(): boolean {
    if (prefersReducedMotion()) return false;

    const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
    };
    if (nav.connection?.saveData) return false;
    if ((nav.hardwareConcurrency ?? 8) <= 2) return false;
    if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;

    try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
    } catch {
        return false;
    }
}
