import { m } from 'motion/react';

import { useContent } from '../../../content/ContentProvider';
import { Eyebrow, Section } from './Section';

/** A short letter, set as type rather than in a box; each line arrives as she reads. */
export function NoteSection() {
    const { note, meta } = useContent();

    return (
        <Section id="note" layout="flow">
            <div className="mx-auto max-w-2xl">
                <Eyebrow>{note.eyebrow}</Eyebrow>
                <h2
                    id="note-title"
                    className="mt-8 font-serif text-[clamp(4rem,10vw,8rem)] leading-none font-normal tracking-normal italic"
                >
                    {note.greeting}
                </h2>
                <div className="mt-12 grid gap-8 text-[clamp(1.2rem,1rem+0.7vw,1.6rem)] leading-relaxed">
                    {note.lines.map((line) => (
                        <m.p
                            key={line}
                            initial={{ opacity: 0.08 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ margin: '0px 0px -30% 0px' }}
                            transition={{ duration: 0.8 }}
                        >
                            {line}
                        </m.p>
                    ))}
                </div>
                <p className="mt-14 text-right font-serif text-4xl text-marigold italic">
                    — {meta.signature}
                </p>
            </div>
        </Section>
    );
}
