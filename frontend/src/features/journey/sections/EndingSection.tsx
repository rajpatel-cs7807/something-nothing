import { useContent } from '../../../content/ContentProvider';
import { scrollToId } from '../../../lib/scroll';
import { Button } from '../../../ui/Button';
import { Eyebrow, FadeIn, Title } from './Section';

/** The wide shot: everything she made, all at once, and a way back to the start. */
export function EndingSection() {
    const { ending } = useContent();

    return (
        <section
            id="ending"
            aria-labelledby="ending-title"
            className="relative flex min-h-[120svh] items-end"
        >
            <div className="mx-auto w-full max-w-7xl px-6 pb-[14svh] sm:px-10">
                <div className="max-w-2xl lg:max-w-[min(40rem,46vw)]">
                    <Eyebrow>{ending.eyebrow}</Eyebrow>
                    <Title id="ending-title">{ending.title}</Title>
                    <FadeIn delay={0.3} className="mt-10 grid max-w-2xl gap-3 text-xl text-mist">
                        {ending.lines.map((line, i) => (
                            <p
                                key={line}
                                className={
                                    i === ending.lines.length - 1
                                        ? 'font-serif text-3xl text-cream italic'
                                        : undefined
                                }
                            >
                                {line}
                            </p>
                        ))}
                    </FadeIn>
                    <Button
                        variant="secondary"
                        className="mt-12"
                        onClick={() => scrollToId('arrival')}
                    >
                        {ending.again}
                    </Button>
                </div>
            </div>
        </section>
    );
}
