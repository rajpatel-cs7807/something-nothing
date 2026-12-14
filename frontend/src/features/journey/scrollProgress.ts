import { SECTION_IDS } from '../../content/ids';

/**
 * Where she is on the page, for the 3D world (read every frame, so it is a
 * plain mutable object rather than React state):
 *
 * - `position`: a section index with a fraction. Whole numbers mean "settled on
 *   that section"; the fraction only moves while the border between two sections
 *   crosses the middle band of the screen. So scrolling a little to see the end
 *   of a section never starts the next section's camera move, and the move is
 *   finished by the time the next section's content is in view.
 * - `intro`: 0 to 1 over the first screen of scrolling (the opening animation).
 *
 * It follows the browser's own scrolling (no scroll hijacking or pinning):
 * section offsets are measured on resize, and each scroll event just looks up
 * the position.
 */
export const scrollProgress = { position: 0, intro: 0 };

/** Half the height of the band, as a share of the screen: the move runs from 75% to 25%. */
const BAND = 0.25;

let tops: number[] = [];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function measure() {
    tops = SECTION_IDS.map((id) => {
        const element = document.getElementById(id);
        return element ? element.getBoundingClientRect().top + window.scrollY : 0;
    });
    update();
}

function update() {
    if (tops.length === 0) return;
    const height = window.innerHeight;
    const middle = window.scrollY + height / 2;
    let position = 0;
    for (let i = 1; i < tops.length; i++) {
        const t = clamp01((middle - (tops[i]! - height * BAND)) / (height * BAND * 2));
        position += t * t * (3 - 2 * t);
    }
    scrollProgress.position = position;
    scrollProgress.intro = clamp01(window.scrollY / (height * 0.6));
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
