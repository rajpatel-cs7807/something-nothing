import type { ComponentProps } from 'react';

import { cx } from '../../../lib/cx';

/**
 * A large, tappable answer card used by the Fun Zone games.
 * Pass `aria-pressed` to show it as the chosen answer.
 */
export function ChoiceButton({ className, ...props }: ComponentProps<'button'>) {
    return (
        <button
            type="button"
            className={cx(
                'flex min-h-20 w-full items-center justify-center rounded-3xl border px-5 py-4 text-center text-base font-semibold text-balance',
                'border-ink/10 bg-cream shadow-paper transition-[background-color,border-color,color,transform,box-shadow] duration-200 ease-soft',
                'hover:-translate-y-0.5 hover:border-lavender-deep/50 hover:shadow-lift active:translate-y-0 active:scale-[0.98]',
                'aria-pressed:border-lavender-deep aria-pressed:bg-lavender-deep aria-pressed:text-ivory',
                'disabled:pointer-events-none disabled:opacity-50',
                className,
            )}
            {...props}
        />
    );
}

/** The small "or" between two choices. */
export function Or({ children }: { children: string }) {
    return (
        <span
            aria-hidden
            className="grid place-items-center font-display text-xl text-lavender-deep italic"
        >
            {children}
        </span>
    );
}
