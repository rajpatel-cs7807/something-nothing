import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useContent } from '../../content/ContentProvider';
import { cx } from '../../lib/cx';
import { THEMES } from '../../theme/themes';
import { useJourney } from './JourneyProvider';
import { useThemeId } from './useTheme';

/** A small palette button in the corner: change the look of everything, any time. */
export function ThemeSwitcher() {
    const { ui, welcome } = useContent();
    const { update } = useJourney();
    const current = useThemeId();
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    // Close on Escape or a click elsewhere.
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
        const onClick = (event: MouseEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onClick);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('click', onClick);
        };
    }, [open]);

    const [, accent, accent2] = THEMES[current].swatch;
    return (
        <div ref={root} className="fixed top-3 right-4 z-40 sm:right-6">
            <button
                type="button"
                aria-expanded={open}
                aria-controls="theme-menu"
                onClick={() => setOpen((v) => !v)}
                className="grid size-11 place-items-center rounded-full border border-cream/20 bg-night/70 backdrop-blur transition-colors hover:border-marigold"
            >
                <span className="sr-only">{ui.themeButton}</span>
                <span
                    aria-hidden
                    className="size-5 rounded-full"
                    style={{ background: `conic-gradient(${accent}, ${accent2}, ${accent})` }}
                />
            </button>
            <AnimatePresence>
                {open && (
                    <m.ul
                        id="theme-menu"
                        aria-label={ui.themeButton}
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.18 }}
                        className="absolute top-13 right-0 grid w-60 gap-1 rounded-2xl border border-cream/15 bg-dusk p-2 shadow-2xl"
                    >
                        {welcome.theme.options.map((option) => {
                            const [background, a, b] = THEMES[option.id].swatch;
                            return (
                                <li key={option.id}>
                                    <button
                                        type="button"
                                        aria-pressed={current === option.id}
                                        onClick={() => {
                                            update((s) => ({ ...s, theme: option.id }));
                                            setOpen(false);
                                        }}
                                        className={cx(
                                            'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors',
                                            current === option.id
                                                ? 'bg-cream/10 text-cream'
                                                : 'text-mist hover:bg-cream/5 hover:text-cream',
                                        )}
                                    >
                                        <span
                                            aria-hidden
                                            className="size-6 shrink-0 rounded-full border border-cream/20"
                                            style={{
                                                background: `radial-gradient(circle at 35% 35%, ${a}, ${b} 60%, ${background})`,
                                            }}
                                        />
                                        {option.name}
                                    </button>
                                </li>
                            );
                        })}
                    </m.ul>
                )}
            </AnimatePresence>
        </div>
    );
}
