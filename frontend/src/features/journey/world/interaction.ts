import type { ThreeEvent } from '@react-three/fiber';

/**
 * The 3D world listens for clicks on the whole page, so a click on a page
 * button would also land on whatever object sits behind it. Objects call this
 * first and ignore clicks that were really meant for the page's own controls.
 */
export function meantForPage(event: ThreeEvent<PointerEvent | MouseEvent>): boolean {
    const target = event.nativeEvent.target;
    return (
        target instanceof Element &&
        target.closest('button, a, input, textarea, select, label, audio, [data-page-only]') !==
            null
    );
}
