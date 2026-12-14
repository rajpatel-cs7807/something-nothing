import { AnimatePresence, m } from 'motion/react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { publicCopy } from '../../content/public';
import { cx } from '../../lib/cx';
import { fillTemplate } from '../../lib/text';
import { Button } from '../../ui/Button';
import { Kitty, type KittyMood } from '../../ui/Kitty';
import { homePath, login } from '../auth/session';

const copy = publicCopy.login;
const LETTERS = [...copy.letters];

type Feedback = { tone: 'error' | 'info' | 'success'; lines: string[] } | null;

/**
 * The single-visitor checkpoint, as a small riddle: three clue cards that
 * unlock one after another, and letter tiles she can tap to spell the answer
 * (or she can just type). Hints get more helpful each time; the real check
 * happens on the server, and nothing here contains the answer itself.
 */
export function LoginPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [failures, setFailures] = useState(0);
    const [hintLevel, setHintLevel] = useState(0);
    const [revealed, setRevealed] = useState(0);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const [shakeKey, setShakeKey] = useState(0);

    const ids = {
        user: useId(),
        userHelp: useId(),
        pass: useId(),
        tiles: useId(),
        feedback: useId(),
    };
    const canSubmit = username.trim() !== '' && password.trim() !== '' && !submitting;
    const succeeded = feedback?.tone === 'success';
    const kitty: KittyMood = succeeded
        ? 'happy'
        : submitting
          ? 'idle'
          : feedback?.tone === 'error'
            ? 'sad'
            : revealed === copy.riddle.clues.length
              ? 'wave'
              : 'idle';

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!canSubmit) return;

        setSubmitting(true);
        setFeedback(null);
        const result = await login(username, password);
        setSubmitting(false);

        if (result.ok) {
            setFeedback({ tone: 'success', lines: [copy.door.success] });
            window.setTimeout(() => navigate(homePath(), { replace: true }), 900);
            return;
        }

        setShakeKey((n) => n + 1);
        switch (result.reason) {
            case 'invalid': {
                const lines: string[] = [copy.wrongAttempt[failures % copy.wrongAttempt.length]!];
                if (failures >= 1 && hintLevel === 0) lines.push(copy.hintNudge);
                setFailures(failures + 1);
                setFeedback({ tone: 'error', lines });
                break;
            }
            case 'rate_limited':
                setFeedback({
                    tone: 'info',
                    lines: [
                        fillTemplate(copy.rateLimited, {
                            minutes: String(Math.max(1, Math.ceil(result.retryAfterSeconds / 60))),
                        }),
                    ],
                });
                break;
            case 'network':
                setFeedback({ tone: 'error', lines: [copy.networkError] });
                break;
            case 'server':
                setFeedback({ tone: 'error', lines: [copy.serverError] });
                break;
        }
    }

    return (
        <main
            id="main"
            className="relative isolate mx-auto grid min-h-dvh max-w-7xl content-center gap-[clamp(2rem,5svh,4rem)] overflow-hidden px-5 py-[clamp(4.5rem,10svh,6rem)] sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16"
        >
            <div
                aria-hidden
                className="absolute top-[12%] left-[58%] -z-10 size-[70vmin] -translate-x-1/2 rounded-full bg-marigold/15 blur-[110px] motion-safe:animate-[float_9s_ease-in-out_infinite]"
            />
            <div
                aria-hidden
                className="absolute bottom-[-10%] left-[-10%] -z-10 size-[50vmin] rounded-full bg-rose/15 blur-[110px]"
            />
            {/* The brand at the top matters here: the riddle points at it. */}
            <p className="absolute top-5 left-5 font-display text-sm font-bold tracking-tight sm:left-10">
                {publicCopy.siteName}
            </p>

            <section aria-labelledby="checkpoint-title">
                <p className="eyebrow">{copy.eyebrow}</p>
                <h1 id="checkpoint-title" className="mt-4 text-display">
                    {copy.title}
                </h1>
                <p className="mt-4 max-w-md font-serif text-[clamp(1.15rem,1rem+0.6vw,1.5rem)] text-mist italic">
                    {copy.lead}
                </p>

                <h2 className="sr-only">{copy.riddle.title}</h2>
                <ol className="mt-[clamp(1.25rem,4svh,2.5rem)] grid grid-cols-3 gap-2.5 sm:gap-4">
                    {copy.riddle.clues.map((clue, i) => (
                        <ClueCard
                            key={clue}
                            index={i}
                            text={clue}
                            open={i < revealed}
                            locked={i > revealed}
                            onReveal={() => setRevealed(i + 1)}
                        />
                    ))}
                </ol>

                <HintList level={hintLevel} />
                {hintLevel < copy.hints.length && (
                    <Button
                        variant="quiet"
                        className="mt-4"
                        onClick={() => setHintLevel((level) => level + 1)}
                    >
                        {hintLevel === 0 ? copy.hintButton : copy.moreHintButton}
                    </Button>
                )}
            </section>

            <section aria-label={copy.door.title} className="relative">
                <Kitty
                    spot="login"
                    mood={kitty}
                    fur="grey"
                    className="absolute -top-[clamp(3.8rem,9svh,5.2rem)] right-8 z-10 size-[clamp(5rem,12svh,7rem)]"
                />
                <m.form
                    key={shakeKey}
                    onSubmit={handleSubmit}
                    noValidate
                    animate={shakeKey ? { x: [0, -10, 10, -6, 6, 0] } : undefined}
                    transition={{ duration: 0.45 }}
                    className="relative grid gap-[clamp(1rem,3svh,1.6rem)] rounded-[1.75rem] border border-cream/15 bg-dusk/80 p-[clamp(1.25rem,3.5vw,2.25rem)] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)] backdrop-blur"
                >
                    <div>
                        <label htmlFor={ids.user} className="eyebrow">
                            {copy.door.usernameLabel}
                        </label>
                        <input
                            id={ids.user}
                            name="username"
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={100}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            aria-describedby={`${ids.userHelp} ${ids.feedback}`}
                            aria-invalid={feedback?.tone === 'error' || undefined}
                            className={inputClasses}
                        />
                        <p id={ids.userHelp} className="mt-1.5 text-xs text-mist">
                            {copy.door.usernameHelp}
                        </p>
                    </div>

                    <div>
                        <label htmlFor={ids.pass} className="eyebrow">
                            {copy.door.passwordLabel}
                        </label>
                        <input
                            id={ids.pass}
                            name="password"
                            autoComplete="current-password"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={128}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            aria-describedby={`${ids.tiles} ${ids.feedback}`}
                            aria-invalid={feedback?.tone === 'error' || undefined}
                            className={cx(inputClasses, 'tracking-[0.18em] lowercase')}
                        />
                        <LetterTiles helpId={ids.tiles} value={password} onChange={setPassword} />
                    </div>

                    {/* Always rendered so screen readers announce changes to it. */}
                    <div id={ids.feedback} aria-live="assertive" className="min-h-10 text-sm">
                        <AnimatePresence mode="wait">
                            {feedback && (
                                <m.div
                                    key={feedback.lines.join()}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className={cx(
                                        'border-l-2 pl-4',
                                        feedback.tone === 'error'
                                            ? 'border-ember text-ember'
                                            : 'border-marigold text-cream',
                                    )}
                                >
                                    {feedback.lines.map((line) => (
                                        <p key={line}>{line}</p>
                                    ))}
                                </m.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        className="w-full"
                        disabled={!canSubmit || succeeded}
                    >
                        {submitting ? copy.door.submitting : copy.door.submit}
                    </Button>
                </m.form>
            </section>
        </main>
    );
}

const inputClasses =
    'mt-2 block min-h-12 w-full border-b-2 border-cream/25 bg-transparent font-display text-2xl text-cream ' +
    'transition-colors hover:border-cream/50 focus-visible:border-marigold focus-visible:outline-none ' +
    'aria-invalid:border-ember';

/** A clue on a card that flips over when tapped; each unlocks the next. */
function ClueCard({
    index,
    text,
    open,
    locked,
    onReveal,
}: {
    index: number;
    text: string;
    open: boolean;
    locked: boolean;
    onReveal: () => void;
}) {
    const label = fillTemplate(copy.riddle.clue, { n: String(index + 1) });

    return (
        <li className="[perspective:900px]">
            <button
                type="button"
                onClick={onReveal}
                disabled={locked || open}
                aria-label={
                    open
                        ? `${label}: ${text}`
                        : `${label}. ${locked ? copy.riddle.locked : copy.riddle.reveal}`
                }
                className={cx(
                    'relative block aspect-[4/5] w-full transition-transform duration-700 ease-soft [transform-style:preserve-3d] disabled:cursor-default',
                    open && '[transform:rotateY(180deg)]',
                    !open && !locked && 'hover:-translate-y-1',
                )}
            >
                {/* Front: the question mark. */}
                <span
                    aria-hidden
                    className={cx(
                        'absolute inset-0 grid place-items-center rounded-2xl border [backface-visibility:hidden]',
                        locked
                            ? 'border-cream/10 bg-dusk/40 text-mist/50'
                            : 'border-marigold/50 bg-dusk text-marigold shadow-[0_0_30px_-8px] shadow-marigold/40',
                    )}
                >
                    <span className="grid justify-items-center gap-2">
                        <span className="font-display text-[clamp(2rem,6svh,3rem)] leading-none font-bold">
                            {locked ? '🔒' : '?'}
                        </span>
                        <span className="text-[0.65rem] font-bold tracking-[0.2em] uppercase">
                            {label}
                        </span>
                    </span>
                </span>
                {/* Back: the clue. */}
                <span
                    aria-hidden
                    className="absolute inset-0 grid [transform:rotateY(180deg)] place-items-center rounded-2xl paper p-[clamp(0.5rem,1.5vw,1rem)] [backface-visibility:hidden]"
                >
                    <span className="font-hand text-[clamp(1rem,0.8rem+0.9vw,1.45rem)] leading-tight">
                        {text}
                    </span>
                </span>
            </button>
        </li>
    );
}

/**
 * Tap-to-spell tiles under the password field. A tile greys out once its
 * letter is in the field, so typing and tapping always agree.
 */
function LetterTiles({
    helpId,
    value,
    onChange,
}: {
    helpId: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const [order, setOrder] = useState(() => LETTERS.map((_, i) => i));

    // Which tiles the current value already uses (each typed letter claims one tile).
    const used = useMemo(() => {
        const taken = new Set<number>();
        for (const ch of value.toLowerCase()) {
            const tile = order.find((i) => !taken.has(i) && LETTERS[i] === ch);
            if (tile !== undefined) taken.add(tile);
        }
        return taken;
    }, [value, order]);

    const shuffle = () =>
        setOrder((current) => {
            const next = [...current];
            for (let i = next.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [next[i], next[j]] = [next[j]!, next[i]!];
            }
            return next;
        });

    return (
        <div className="mt-3">
            <p id={helpId} className="text-xs text-mist">
                {copy.door.tilesHelp}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
                {order.map((i) => (
                    <m.button
                        layout
                        key={i}
                        type="button"
                        disabled={used.has(i)}
                        onClick={() => onChange(value + LETTERS[i])}
                        className="grid size-[clamp(2.1rem,5svh,2.6rem)] place-items-center rounded-lg border border-cream/20 bg-night/60 font-display text-lg font-bold text-cream uppercase transition-[opacity,transform,background-color] hover:-translate-y-0.5 hover:border-marigold disabled:translate-y-1 disabled:opacity-25"
                    >
                        {LETTERS[i]}
                    </m.button>
                ))}
            </div>
            <div className="mt-2 flex gap-4">
                <Button variant="quiet" onClick={shuffle}>
                    {copy.door.shuffle}
                </Button>
                <Button variant="quiet" onClick={() => onChange('')} disabled={!value}>
                    {copy.door.clear}
                </Button>
            </div>
        </div>
    );
}

function HintList({ level }: { level: number }) {
    if (level === 0) return null;

    return (
        <ol aria-live="polite" className="mt-6 grid max-w-md gap-2">
            <AnimatePresence initial={false}>
                {copy.hints.slice(0, level).map((hint, i) => (
                    <m.li
                        key={hint}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="flex gap-3 text-sm text-cream"
                    >
                        <span className="font-bold text-marigold tabular-nums" aria-hidden>
                            {i + 1}.
                        </span>
                        {hint}
                    </m.li>
                ))}
            </AnimatePresence>
        </ol>
    );
}
