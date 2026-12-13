import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { Button } from '../../../ui/Button';

/** "Pick your vibe": choose one setting, get a playful forecast, pick again if you like. */
export function VibePicker() {
    const { vibe } = useContent().fun;
    const [choice, setChoice] = useState<string | null>(null);
    const picked = vibe.options.find((option) => option.id === choice);

    return (
        <div>
            <fieldset>
                <legend className="font-semibold">{vibe.prompt}</legend>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {vibe.options.map((option, i) => (
                        <label
                            key={option.id}
                            className={cx(
                                'flex min-h-16 cursor-pointer items-center justify-center rounded-2xl border px-4 py-3 text-center text-sm font-semibold transition-[background-color,border-color,transform] duration-200',
                                'hover:-translate-y-0.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-berry',
                                choice === option.id
                                    ? 'border-lavender-deep bg-lavender-deep text-ivory'
                                    : 'border-ink/10 bg-cream hover:border-lavender-deep/50',
                                // A slight alternating tilt keeps the grid playful, not dashboard-y.
                                i % 2 === 0 ? 'rotate-[-0.6deg]' : 'rotate-[0.6deg]',
                            )}
                        >
                            <input
                                type="radio"
                                name="vibe"
                                value={option.id}
                                checked={choice === option.id}
                                onChange={() => setChoice(option.id)}
                                className="sr-only"
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div aria-live="polite" className="mt-6 min-h-24">
                <AnimatePresence mode="wait" initial={false}>
                    {picked && (
                        <m.div
                            key={picked.id}
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.3 }}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-lavender/30 px-5 py-4"
                        >
                            <p className="max-w-xl">{picked.result}</p>
                            <Button variant="quiet" onClick={() => setChoice(null)}>
                                {vibe.again}
                            </Button>
                        </m.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
