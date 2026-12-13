import { ButtonLink } from '../../ui/Button';
import { Container } from '../../ui/Container';
import { Eyebrow } from '../../ui/Eyebrow';
import { Reveal } from '../../ui/Reveal';

/**
 * Public landing route. Temporary: the playful login replaces this screen in
 * the next phase. Kept intentionally free of personal content, because
 * everything on this route ships in the public bundle.
 */
export function StartPage() {
    return (
        <main id="main" className="grid min-h-dvh items-center py-20">
            <Container>
                <Reveal>
                    <Eyebrow className="text-berry">Under construction, tastefully</Eyebrow>
                    <h1 className="mt-6 max-w-4xl text-display">
                        Something <em className="text-berry">Nothing</em>
                    </h1>
                    <p className="mt-8 max-w-xl text-lg text-ink-soft">
                        The front door is still being fitted. The rooms behind it are already taking
                        shape.
                    </p>
                    <ButtonLink to="/space" size="lg" className="mt-10">
                        Look around
                    </ButtonLink>
                </Reveal>
            </Container>
        </main>
    );
}
