import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router';

import { cx } from '../lib/cx';

type Variant = 'primary' | 'secondary' | 'quiet';
type Size = 'md' | 'lg';

const base =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold ' +
    'transition-[background-color,color,border-color,transform] duration-200 ease-soft ' +
    'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40';

const variants: Record<Variant, string> = {
    primary: 'bg-marigold text-night hover:bg-cream',
    secondary: 'border border-cream/25 text-cream hover:border-marigold hover:text-marigold',
    quiet: 'text-mist underline decoration-cream/30 underline-offset-4 hover:text-cream hover:decoration-marigold',
};

const sizes: Record<Size, string> = {
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-base',
};

interface StyleProps {
    variant?: Variant;
    size?: Size;
}

/** Shared class list so links can look exactly like buttons. */
function buttonClasses({ variant = 'primary', size = 'md' }: StyleProps, className?: string) {
    return cx(base, variants[variant], variant !== 'quiet' && sizes[size], className);
}

export function Button({
    variant,
    size,
    className,
    type = 'button',
    ...props
}: ComponentProps<'button'> & StyleProps) {
    return (
        <button type={type} className={buttonClasses({ variant, size }, className)} {...props} />
    );
}

/** A router link styled as a button. Use for navigation; use `Button` for actions. */
export function ButtonLink({ variant, size, className, ...props }: LinkProps & StyleProps) {
    return <Link className={buttonClasses({ variant, size }, className)} {...props} />;
}
