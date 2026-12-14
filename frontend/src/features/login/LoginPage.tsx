import { AnimatePresence, m } from 'motion/react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { publicCopy } from '../../content/public';
import { cx } from '../../lib/cx';
import { fillTemplate, highlightSubsequence } from '../../lib/text';
import { Button } from '../../ui/Button';
import { homePath, login } from '../auth/session';

const copy = publicCopy.login;

type Feedback = { tone: 'error' | 'info'; lines: string[] } | null;

/**
 * The playful single-visitor checkpoint.
 *
 * Everything needed to get in is on this page: the username is "your first name",
 * and the password is spelled out by highlighted letters in the clue sentence.
 * Progressive hints end by simply giving the answer, so nobody gets stuck.
 * The real check happens on the server.
 */
export function LoginPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [succeeded, setSucceeded] = useState(false);
    const [failures, setFailures] = useState(0);
    const [hintLevel, setHintLevel] = useState(0);
    const [feedback, setFeedback] = useState<Feedback>(null);

    const ids = { user: useId(), userHelp: useId(), pass: useId(), feedback: useId() };
    const canSubmit = username.trim() !== '' && password.trim() !== '' && !submitting;
    const hintsLeft = hintLevel < copy.hints.length;

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!canSubmit) return;

        setSubmitting(true);
        setFeedback(null);
        const result = await login(username, password);
        setSubmitting(false);

        if (result.ok) {
            setSucceeded(true);
            navigate(homePath(), { replace: true });
            return;
        }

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
            className="relative isolate mx-auto grid min-h-dvh max-w-7xl content-center gap-16 overflow-hidden px-6 py-20 sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-24"
        >
            {/* One warm light in the dark: the only decoration on this page. */}
            <div
                aria-hidden
                className="absolute top-[18%] left-[62%] -z-10 size-[70vmin] -translate-x-1/2 rounded-full bg-marigold/15 blur-[100px] motion-safe:animate-pulse"
            />

            <section aria-labelledby="checkpoint-title">
                <p className="eyebrow">{copy.eyebrow}</p>
                <h1 id="checkpoint-title" className="mt-6 text-display">
                    {copy.title}
                </h1>
                <p className="mt-5 max-w-md font-serif text-2xl text-mist italic">{copy.lead}</p>

                <Clue />

                <HintList level={hintLevel} />
                {hintsLeft && (
                    <Button
                        variant="quiet"
                        className="mt-5"
                        onClick={() => setHintLevel((level) => level + 1)}
                    >
                        {hintLevel === 0 ? copy.hintButton : copy.moreHintButton}
                    </Button>
                )}
            </section>

            <section aria-label={copy.eyebrow}>
                <form onSubmit={handleSubmit} noValidate className="grid gap-8">
                    <div>
                        <label htmlFor={ids.user} className="eyebrow">
                            {copy.form.usernameLabel}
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
                        <p id={ids.userHelp} className="mt-2 text-xs text-mist">
                            {copy.form.usernameHelp}
                        </p>
                    </div>

                    <div>
                        <label htmlFor={ids.pass} className="eyebrow">
                            {copy.form.passwordLabel}
                        </label>
                        <div className="relative">
                            <input
                                id={ids.pass}
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                maxLength={128}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                aria-describedby={ids.feedback}
                                aria-invalid={feedback?.tone === 'error' || undefined}
                                className={cx(inputClasses, 'pr-20')}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((shown) => !shown)}
                                aria-pressed={showPassword}
                                aria-controls={ids.pass}
                                className="absolute right-0 bottom-2 min-h-10 px-2 text-xs font-semibold text-marigold hover:text-cream"
                            >
                                {showPassword ? copy.form.hidePassword : copy.form.showPassword}
                            </button>
                        </div>
                    </div>

                    {/* Always rendered so screen readers announce changes to it. */}
                    <div id={ids.feedback} aria-live="assertive" className="min-h-12 text-sm">
                        {feedback && (
                            <div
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
                            </div>
                        )}
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        className="w-full sm:w-auto"
                        disabled={!canSubmit}
                    >
                        {succeeded
                            ? copy.form.success
                            : submitting
                              ? copy.form.submitting
                              : copy.form.submit}
                    </Button>
                </form>
            </section>
        </main>
    );
}

const inputClasses =
    'mt-3 block min-h-14 w-full border-b-2 border-cream/25 bg-transparent font-display text-3xl text-cream ' +
    'transition-colors hover:border-cream/50 focus-visible:border-marigold focus-visible:outline-none ' +
    'aria-invalid:border-ember';

/** The clue sentence, with the secret word's letters subtly picked out. */
function Clue() {
    const parts = useMemo(() => highlightSubsequence(copy.clueSentence, copy.secretWord), []);

    return (
        <p className="mt-12 max-w-xl text-xl leading-relaxed text-mist">
            {parts
                ? parts.map((part, i) =>
                      part.highlighted ? (
                          // Colour *and* weight, so the clue doesn't rely on colour alone.
                          <span key={i} data-clue className="font-extrabold text-marigold">
                              {part.text}
                          </span>
                      ) : (
                          <span key={i}>{part.text}</span>
                      ),
                  )
                : copy.clueSentence}
        </p>
    );
}

function HintList({ level }: { level: number }) {
    if (level === 0) return null;

    return (
        <ol aria-live="polite" className="mt-8 grid max-w-md gap-3">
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
                        {fillTemplate(hint, { word: copy.secretWord })}
                    </m.li>
                ))}
            </AnimatePresence>
        </ol>
    );
}
