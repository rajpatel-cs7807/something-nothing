import { Button } from './Button';

interface StatusMessageProps {
    kind: 'loading' | 'error';
    title: string;
    body?: string;
    action?: { label: string; onClick: () => void };
}

/**
 * Full-height loading / error state. Announced to screen readers:
 * politely while loading, immediately (`role="alert"`) on error.
 */
export function StatusMessage({ kind, title, body, action }: StatusMessageProps) {
    return (
        <div
            role={kind === 'error' ? 'alert' : 'status'}
            className="grid min-h-[60dvh] place-items-center px-6 text-center"
        >
            <div className="max-w-md">
                {kind === 'loading' && (
                    <span
                        aria-hidden
                        className="mx-auto mb-6 block size-3 animate-ping rounded-full bg-marigold"
                    />
                )}
                <p className="font-display text-3xl text-cream">{title}</p>
                {body && <p className="mt-3 text-mist">{body}</p>}
                {action && (
                    <Button className="mt-8" onClick={action.onClick}>
                        {action.label}
                    </Button>
                )}
            </div>
        </div>
    );
}
