import { m, useScroll } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';

import { publicCopy } from '../../content/public';
import type { Chapter } from '../../content/schema';
import { cx } from '../../lib/cx';
import { formatChapterNumber } from '../../lib/format';

/**
 * Sticky top bar for the main experience: wordmark, chapter links and a thin
 * reading-progress line. On small screens the links fold into a disclosure menu.
 */
export function ExperienceHeader({ chapters }: { chapters: readonly Chapter[] }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuId = useId();
    // Motion tracks scroll with a passive, frame-synced listener and updates the
    // bar's transform directly, so scrolling never re-renders React.
    const { scrollYProgress } = useScroll();

    // Let Escape close the mobile menu.
    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [menuOpen]);

    const links = chapters.map((chapter) => (
        <li key={chapter.id}>
            <a
                href={`#chapter-${chapter.id}`}
                onClick={() => setMenuOpen(false)}
                className="group flex items-baseline gap-2 rounded-full px-3 py-2 text-sm text-ink-soft transition-colors hover:text-berry"
            >
                <span className="font-display text-xs text-rose-deep italic">
                    {formatChapterNumber(chapter.number)}
                </span>
                {chapter.navLabel}
            </a>
        </li>
    ));

    return (
        <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/85 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
                <Link to="/space" className="font-display text-lg tracking-tight italic">
                    {publicCopy.siteName}
                </Link>

                <nav aria-label={publicCopy.nav.label} className="hidden lg:block">
                    <ul className="flex items-center gap-1">{links}</ul>
                </nav>

                <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium lg:hidden"
                    aria-expanded={menuOpen}
                    aria-controls={menuId}
                    aria-label={menuOpen ? publicCopy.nav.close : publicCopy.nav.open}
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    {publicCopy.nav.label}
                    <span
                        aria-hidden
                        className={cx('transition-transform', menuOpen && 'rotate-45')}
                    >
                        +
                    </span>
                </button>
            </div>

            {menuOpen && (
                <nav
                    id={menuId}
                    aria-label={publicCopy.nav.label}
                    className="border-t border-ink/10 bg-ivory px-3 py-3 lg:hidden"
                >
                    <ul className="grid gap-1 sm:grid-cols-2">{links}</ul>
                </nav>
            )}

            <m.div
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-berry"
                style={{ scaleX: scrollYProgress }}
            />
        </header>
    );
}
