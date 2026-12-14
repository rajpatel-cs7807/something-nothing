import { SECTION_IDS } from '../../content/ids';

/**
 * Where she is on the page, as a section index with a fraction: 0 is the top of
 * the first section, 2.5 is halfway through the third. The 3D camera reads it
 * every frame, so it is a plain mutable object rather than React state.
 *
 * It follows the browser's own scrolling (no scroll hijacking): section offsets
 * are measured on resize, and each scroll event just looks up the position.
 */
export const scrollProgress = { position: 0 };

let tops: number[] = [];

function measure() {
    tops = SECTION_IDS.map((id) => {
        const element = document.getElementById(id);
        return element ? element.getBoundingClientRect().top + window.scrollY : 0;
    });
    update();
}

function update() {
    if (tops.length === 0) return;
    // The camera settles on a section when its top reaches a third of the screen.
    const y = window.scrollY + window.innerHeight / 3;
    let index = 0;
    while (index < tops.length - 1 && y >= tops[index + 1]!) index++;
    const start = tops[index]!;
    const end = tops[index + 1] ?? document.documentElement.scrollHeight;
    const fraction = end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : 0;
    scrollProgress.position = index + fraction;
}

/** Starts tracking. Call once the sections are in the DOM; returns the cleanup. */
export function trackScroll(container: HTMLElement): () => void {
    const resizes = new ResizeObserver(measure);
    resizes.observe(container);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => {
        resizes.disconnect();
        window.removeEventListener('scroll', update);
        window.removeEventListener('resize', measure);
    };
}
