import { useEffect, useRef } from 'react';

/**
 * Moves keyboard focus to the returned ref whenever `key` changes (but not on
 * first render). Games use it so that after a choice re-renders the screen,
 * focus lands on the new question instead of falling back to the page.
 */
export function useFocusOn<T extends HTMLElement>(key: unknown) {
    const ref = useRef<T>(null);
    const previous = useRef(key);

    useEffect(() => {
        if (previous.current === key) return;
        previous.current = key;
        ref.current?.focus({ preventScroll: true });
    }, [key]);

    return ref;
}
