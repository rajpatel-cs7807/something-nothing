import { publicCopy } from '../content/public';
import { ButtonLink } from '../ui/Button';
import { Container } from '../ui/Container';

export function NotFoundPage() {
    return (
        <main id="main" className="grid min-h-dvh items-center">
            <Container width="text" className="text-center">
                <p
                    aria-hidden
                    className="font-display text-[9rem] leading-none font-extrabold text-marigold"
                >
                    404
                </p>
                <h1 className="mt-4 text-title">{publicCopy.notFound.title}</h1>
                <p className="mt-4 text-mist">{publicCopy.notFound.body}</p>
                <ButtonLink to="/" variant="secondary" className="mt-10">
                    {publicCopy.notFound.back}
                </ButtonLink>
            </Container>
        </main>
    );
}
