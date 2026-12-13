import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

import { cx } from '../lib/cx';

type Variant = 'primary' | 'secondary' | 'quiet';
type Size = 'md' | 'lg';

const base =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-medium tracking-wide ' +
    'transition-[background-color,color,box-shadow,transform] duration-200 ease-soft ' +
    'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
    primary: 'bg-berry text-ivory shadow-paper hover:bg-berry-deep hover:shadow-lift',
    secondary: 'border border-ink/15 bg-ivory/70 text-ink hover:border-berry/40 hover:bg-cream',
    quiet: 'text-berry underline-offset-4 hover:underline',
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
}: ButtonHTMLAttributes<HTMLButtonElement> & StyleProps) {
    return (
        <button type={type} className={buttonClasses({ variant, size }, className)} {...props} />
    );
}

/** A router link styled as a button. Use for navigation; use `Button` for actions. */
export function ButtonLink({ variant, size, className, ...props }: LinkProps & StyleProps) {
    return <Link className={buttonClasses({ variant, size }, className)} {...props} />;
}
