import type { ReactNode } from 'react';

import { cx } from '../lib/cx';

/** Small uppercase label above a heading, e.g. "Chapter 02". Editorial-style. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p
            className={cx(
                'flex items-center gap-3 text-xs font-semibold tracking-[0.22em] uppercase',
                className,
            )}
        >
            <span aria-hidden className="h-px w-8 bg-current opacity-50" />
            {children}
        </p>
    );
}
