import { prefersReducedMotion } from './device';

/** Scrolls an element into view, smoothly unless she prefers reduced motion. */
export function scrollToId(id: string) {
    document.getElementById(id)?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
    });
}
