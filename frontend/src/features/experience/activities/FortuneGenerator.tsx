import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { currentCard, drawCard, type Deck } from '../../../lib/random';
import { Button } from '../../../ui/Button';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * The fortune department: deals made-up, upbeat predictions from a shuffled
 * deck (no repeats until every fortune has come up), with copy and share.
 */
export function FortuneGenerator() {
    const game = useContent().fun.fortune;
    const [deck, setDeck] = useState<Deck | null>(null);
    const [copyState, setCopyState] = useState<CopyState>('idle');
    const fortune = deck ? game.fortunes[currentCard(deck)] : undefined;

    // "Copied" is a short confirmation, not a permanent label.
    useEffect(() => {
        if (copyState !== 'copied') return;
        const timer = window.setTimeout(() => setCopyState('idle'), 2000);
        return () => window.clearTimeout(timer);
    }, [copyState]);

    const draw = () => {
        setDeck((current) => drawCard(current, game.fortunes.length));
        setCopyState('idle');
    };

    const shareText = fortune ? `${fortune} ${game.shareSuffix}` : '';
    const canCopy = typeof navigator !== 'undefined' && !!navigator.clipboard?.writeText;
    const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(shareText);
            setCopyState('copied');
        } catch {
            setCopyState('failed');
        }
    };

    const share = async () => {
        try {
            await navigator.share({ text: shareText });
        } catch {
            // Closing the share sheet counts as an error; there's nothing to report.
        }
    };

    return (
        <div>
            <p className="text-sm text-ink-soft italic">{game.disclaimer}</p>

            <div aria-live="polite" className="mt-6 grid min-h-36 place-items-center">
                <AnimatePresence mode="wait" initial={false}>
                    {fortune && (
                        <m.blockquote
                            key={fortune}
                            initial={{ opacity: 0, scaleY: 0.4, rotate: -1.5 }}
                            animate={{ opacity: 1, scaleY: 1, rotate: -0.6 }}
                            exit={{ opacity: 0, scaleY: 0.6 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="relative w-full max-w-xl origin-top rounded-md border border-dashed border-rose/60 bg-ivory px-6 py-5 text-center font-display text-xl text-balance shadow-paper"
                        >
                            {fortune}
                        </m.blockquote>
                    )}
                </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={draw}>{fortune ? game.another : game.reveal}</Button>
                {fortune && canCopy && (
                    <Button variant="secondary" onClick={copy}>
                        {copyState === 'copied' ? `✓ ${game.copied}` : game.copy}
                    </Button>
                )}
                {fortune && canShare && (
                    <Button variant="secondary" onClick={share}>
                        {game.share}
                    </Button>
                )}
            </div>
            <p role="status" className="mt-3 min-h-5 text-sm text-berry-deep">
                {copyState === 'failed' ? game.copyFailed : ''}
            </p>
        </div>
    );
}
