import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { postJson } from '../../../lib/api';
import { scrollToId } from '../../../lib/scroll';
import { Button } from '../../../ui/Button';
import { Kitty } from '../../../ui/Kitty';
import { Eyebrow, FadeIn, Title } from './Section';

const HELLO_KEY = 'something-nothing:hello';
/** After a hi gets through, the button rests on this device for a while. */

/** The wide shot: everything she made, all at once, a way to say hi, and a way back to the start. */
export function EndingSection() {
    const { ending } = useContent();

    return (
        <section
            id="ending"
            aria-labelledby="ending-title"
            className="relative flex min-h-[115svh] items-end"
        >
            <div className="mx-auto w-full max-w-7xl px-6 pb-[12svh] sm:px-10">
                <div className="max-w-2xl lg:max-w-[min(40rem,46vw)]">
                    <Eyebrow>{ending.eyebrow}</Eyebrow>
                    <Title id="ending-title">{ending.title}</Title>
                    <FadeIn delay={0.3} className="mt-8 grid max-w-2xl gap-3 text-xl text-mist">
                        {ending.lines.map((line, i) => (
                            <p
                                key={line}
                                className={
                                    i === ending.lines.length - 1
                                        ? 'font-hand text-[clamp(2rem,1.6rem+1.4vw,2.8rem)] leading-tight text-cream'
                                        : undefined
                                }
                            >
                                {line}
                            </p>
                        ))}
                    </FadeIn>
                    <SayHi />
                    <Button variant="quiet" className="mt-10" onClick={() => scrollToId('arrival')}>
                        {ending.again}
                    </Button>
                </div>
            </div>
        </section>
    );
}

type Hello = 'ready' | 'sending' | 'done' | 'already' | 'failed';

function restedRecently() {
    try {
        return sessionStorage.getItem(HELLO_KEY) !== null;
    } catch {
        return false;
    }
}

/**
 * "Say hi" for whenever she comes back. Each hi is counted on the server (at
 * most once an hour there, and the button rests here after one gets through),
 * and the page only says thanks once the server has really received it.
 */
function SayHi() {
    const copy = useContent().ending.hello;
    const [state, setState] = useState<Hello>(() => (restedRecently() ? 'already' : 'ready'));

    const sayHi = async () => {
        setState('sending');
        try {
            const response = await postJson('/api/hello');
            if (!response.ok) throw new Error(`Hello failed: ${response.status}`);
            const { counted } = (await response.json()) as { counted?: boolean };
            try {
                sessionStorage.setItem(HELLO_KEY, String(Date.now()));
            } catch {
                // Private mode: the server's own limit still applies.
            }
            // Not counted means the server got it but had one very recently: still received.
            setState(counted === false ? 'already' : 'done');
        } catch (error) {
            console.error('Saying hi failed', error);
            setState('failed');
        }
    };

    const happy = state === 'done' || state === 'already';
    return (
        <div className="relative mt-10 flex items-center gap-5 rounded-[1.75rem] border border-cream/15 bg-dusk/80 p-5 backdrop-blur">
            <Kitty spot="ending" mood={happy ? 'happy' : 'wave'} className="size-20 shrink-0" />
            <div className="min-w-0" aria-live="polite">
                {happy ? (
                    <p className="font-hand text-2xl leading-snug">
                        {state === 'done' ? copy.done : copy.already}
                    </p>
                ) : (
                    <>
                        <p className="text-sm">{copy.prompt}</p>
                        <Button className="mt-3" onClick={sayHi} disabled={state === 'sending'}>
                            {state === 'sending' ? copy.sending : copy.button}
                        </Button>
                        {state === 'failed' && (
                            <p role="alert" className="mt-2 text-sm text-ember">
                                {copy.failed}
                            </p>
                        )}
                    </>
                )}
            </div>
            {/* A few hearts float up when the hi gets through. */}
            <AnimatePresence>
                {state === 'done' &&
                    [0, 1, 2, 3, 4].map((i) => (
                        <m.span
                            key={i}
                            aria-hidden
                            initial={{ opacity: 0, y: 0, scale: 0.6 }}
                            animate={{ opacity: [0, 1, 0], y: -90 - i * 12, scale: 1.1 }}
                            transition={{ duration: 1.6, delay: i * 0.12 }}
                            className="pointer-events-none absolute bottom-10 text-xl"
                            style={{ left: `${14 + i * 7}%` }}
                        >
                            💗
                        </m.span>
                    ))}
            </AnimatePresence>
        </div>
    );
}
