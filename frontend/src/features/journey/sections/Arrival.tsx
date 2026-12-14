import { m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';

/** The opening screen: her name, very large, while the dust gathers behind it. */
export function Arrival() {
    const { arrival, meta } = useContent();

    return (
        <section
            id="arrival"
            aria-labelledby="arrival-title"
            className="relative flex min-h-[140svh] flex-col"
        >
            <div className="sticky top-0 flex min-h-svh flex-col justify-end px-6 pt-28 pb-[12svh] sm:px-10">
                <div className="mx-auto w-full max-w-7xl">
                    <m.p
                        className="eyebrow"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1, delay: 0.2 }}
                    >
                        {arrival.kicker}
                    </m.p>
                    <h1 id="arrival-title" className="mt-6 text-hero">
                        <m.span
                            className="block"
                            initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {fillTemplate(arrival.title, { name: meta.recipientName })}
                        </m.span>
                    </h1>
                    <div className="mt-8 grid gap-1 font-serif text-xl text-mist italic sm:text-2xl">
                        {arrival.lines.map((line, i) => (
                            <m.p
                                key={line}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 1, delay: 1 + i * 0.5 }}
                            >
                                {line}
                            </m.p>
                        ))}
                    </div>
                    <m.p
                        className="mt-12 flex items-center gap-4 text-sm font-semibold text-cream"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1, delay: 2.2 }}
                    >
                        <span
                            aria-hidden
                            className="relative block h-10 w-px overflow-hidden bg-cream/20"
                        >
                            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scroll-cue_2s_ease-in-out_infinite] bg-marigold" />
                        </span>
                        {arrival.scrollHint}
                    </m.p>
                </div>
            </div>
        </section>
    );
}
