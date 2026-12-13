import { useContent } from '../../../content/ContentProvider';
import { Reveal } from '../../../ui/Reveal';

/**
 * Chapter 6: a short, plain note on letter paper. All of its words live in
 * the content file, so the creator can rewrite it freely.
 */
export function NoteChapter() {
    const { note, meta } = useContent();

    return (
        <Reveal>
            <article className="relative mx-auto max-w-2xl rounded-[6px] bg-cream/60 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_2.2rem,rgb(58_22_33/0.07)_2.2rem,rgb(58_22_33/0.07)_calc(2.2rem+1px))] px-8 pt-12 pb-14 shadow-paper sm:px-14">
                {/* A margin rule, like real writing paper. */}
                <span
                    aria-hidden
                    className="absolute inset-y-0 left-6 w-px bg-rose/50 sm:left-10"
                />
                <p className="font-display text-3xl italic">{note.greeting}</p>
                <div className="mt-6 grid gap-[1.1rem] font-display text-xl leading-[2.2rem]">
                    {note.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>
                <p className="mt-10 font-display text-xl leading-[2.2rem]">
                    {note.signoff}
                    <br />
                    <span className="text-2xl text-berry italic">{meta.signature}</span>
                </p>
            </article>
        </Reveal>
    );
}
