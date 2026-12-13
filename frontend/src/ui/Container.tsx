import type { HTMLAttributes } from 'react';

import { cx } from '../lib/cx';

/** Centers content with comfortable, responsive side padding. */
export function Container({
    width = 'wide',
    className,
    ...props
}: HTMLAttributes<HTMLDivElement> & { width?: 'wide' | 'text' }) {
    return (
        <div
            className={cx(
                'mx-auto w-full px-5 sm:px-8',
                width === 'wide' ? 'max-w-6xl' : 'max-w-2xl',
                className,
            )}
            {...props}
        />
    );
}
