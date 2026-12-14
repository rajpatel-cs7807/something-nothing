import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, vi } from 'vitest';

// Animations complete instantly in tests: we test behaviour, not easing curves.
MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
});

// jsdom has no layout, so scrolling is a no-op we can observe.
Element.prototype.scrollIntoView = vi.fn();

// jsdom lacks these browser APIs; Motion's in-view and scroll helpers use them.
class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = () => [];
}
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
vi.stubGlobal(
    'ResizeObserver',
    class {
        observe = vi.fn();
        disconnect = vi.fn();
    },
);
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

// No canvas in jsdom: drawing code sees "no context", as on a browser without canvas.
HTMLCanvasElement.prototype.getContext = (() =>
    null) as typeof HTMLCanvasElement.prototype.getContext;

if (!window.matchMedia) {
    window.matchMedia = (query: string) =>
        ({
            matches: false,
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(),
        }) as unknown as MediaQueryList;
}
