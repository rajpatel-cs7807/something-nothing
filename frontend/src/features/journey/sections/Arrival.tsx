import { m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { fillTemplate } from '../../../lib/text';

/**
 * The opening screen: her name, very large. Scrolling the first little bit
 * gathers the dust behind it into the glowing orb; the extra height below the
 * text is that moment, before the camera moves on.
 */
export function Arrival() {
    const { arrival, meta } = useContent();

    return (
        <section id="arrival" aria-labelledby="arrival-title" className="relative min-h-[135svh]">
            <div className="flex min-h-svh flex-col justify-end px-6 pt-24 pb-[10svh] sm:px-10">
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
                    <div className="mt-6 grid gap-1 font-serif text-[clamp(1.15rem,0.9rem+1vw,1.6rem)] text-mist italic">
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
                        className="mt-[clamp(1.5rem,6svh,3rem)] flex items-center gap-4 text-sm font-semibold text-cream"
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
