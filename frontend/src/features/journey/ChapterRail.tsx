import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { SectionId } from '../../content/ids';
import { useContent } from '../../content/ContentProvider';
import { cx } from '../../lib/cx';
import { scrollToId } from '../../lib/scroll';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Where she is, and a way to jump anywhere. A vertical rail on wide screens;
 * on phones, a small "03 / 09" button that opens the list.
 */
export function ChapterRail({
    active,
    visited,
}: {
    active: SectionId;
    visited: readonly SectionId[];
}) {
    const { sections, ui } = useContent();
    const [open, setOpen] = useState(false);
    const toggle = useRef<HTMLButtonElement>(null);
    const index = sections.findIndex((s) => s.id === active);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                toggle.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const go = (id: SectionId) => {
        setOpen(false);
        scrollToId(id);
    };

    return (
        <>
            <nav
                aria-label={ui.railLabel}
                className="fixed top-1/2 right-6 z-30 hidden -translate-y-1/2 lg:block"
            >
                <ol className="grid gap-1">
                    {sections.map((section, i) => {
                        const current = section.id === active;
                        return (
                            <li key={section.id}>
                                <a
                                    href={`#${section.id}`}
                                    onClick={(event) => {
                                        event.preventDefault();
                                        go(section.id);
                                    }}
                                    aria-current={current ? 'location' : undefined}
                                    className="group flex min-h-8 items-center justify-end gap-3 text-xs font-semibold"
                                >
                                    <span
                                        className={cx(
                                            'transition-opacity duration-200',
                                            current
                                                ? 'text-cream opacity-100'
                                                : 'text-mist opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                                        )}
                                    >
                                        {section.navLabel}
                                    </span>
                                    <span className="w-5 text-right text-mist tabular-nums">
                                        {pad(i + 1)}
                                    </span>
                                    <span
                                        aria-hidden
                                        className={cx(
                                            'h-px transition-all duration-300',
                                            current
                                                ? 'w-8 bg-marigold'
                                                : visited.includes(section.id)
                                                  ? 'w-4 bg-cream/60'
                                                  : 'w-3 bg-cream/20',
                                        )}
                                    />
                                </a>
                            </li>
                        );
                    })}
                </ol>
            </nav>

            <div className="fixed right-4 bottom-4 z-30 lg:hidden">
                <button
                    ref={toggle}
                    type="button"
                    aria-expanded={open}
                    aria-controls="section-menu"
                    onClick={() => setOpen((v) => !v)}
                    className="min-h-11 rounded-full border border-cream/25 bg-night/90 px-4 text-sm font-semibold tabular-nums"
                >
                    <span className="sr-only">{ui.jumpMenu} </span>
                    {pad(index + 1)} / {pad(sections.length)}
                </button>
            </div>
            <AnimatePresence>
                {open && (
                    <m.nav
                        id="section-menu"
                        aria-label={ui.jumpMenu}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.25 }}
                        className="fixed inset-x-4 bottom-18 z-30 border border-cream/15 bg-night px-5 py-4 lg:hidden"
                    >
                        <ol className="grid">
                            {sections.map((section, i) => (
                                <li key={section.id}>
                                    <button
                                        type="button"
                                        onClick={() => go(section.id)}
                                        aria-current={
                                            section.id === active ? 'location' : undefined
                                        }
                                        className={cx(
                                            'flex min-h-11 w-full items-center gap-4 text-left',
                                            section.id === active ? 'text-marigold' : 'text-cream',
                                        )}
                                    >
                                        <span className="w-6 text-xs text-mist tabular-nums">
                                            {pad(i + 1)}
                                        </span>
                                        {section.navLabel}
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="mt-2 min-h-11 text-sm text-mist underline underline-offset-4"
                        >
                            {ui.closeMenu}
                        </button>
                    </m.nav>
                )}
            </AnimatePresence>
        </>
    );
}
