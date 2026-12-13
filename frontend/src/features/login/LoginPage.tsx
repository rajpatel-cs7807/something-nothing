import { AnimatePresence, m } from 'motion/react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { publicCopy } from '../../content/public';
import { cx } from '../../lib/cx';
import { fillTemplate, highlightSubsequence } from '../../lib/text';
import { Button } from '../../ui/Button';
import { Eyebrow } from '../../ui/Eyebrow';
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
            className="mx-auto grid min-h-dvh max-w-6xl content-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-20"
        >
            <section aria-labelledby="checkpoint-title">
                <Eyebrow className="text-berry">{copy.eyebrow}</Eyebrow>
                <h1 id="checkpoint-title" className="mt-6 text-display">
                    {copy.title}
                </h1>
                <p className="mt-4 font-display text-2xl text-rose-deep italic">{copy.lead}</p>

                <Clue />

                <p className="mt-4 max-w-md text-ink-soft">{copy.guestNote}</p>

                <HintList level={hintLevel} />
                {hintsLeft && (
                    <Button
                        variant="quiet"
                        className="mt-4"
                        onClick={() => setHintLevel((level) => level + 1)}
                    >
                        {hintLevel === 0 ? copy.hintButton : copy.moreHintButton}
                    </Button>
                )}
            </section>

            <section aria-labelledby="pass-title">
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="relative rounded-[28px] border border-ink/10 bg-ivory p-7 shadow-lift sm:p-9"
                >
                    {/* Ticket stub: perforation with a notch on each side. */}
                    <div
                        aria-hidden
                        className="absolute inset-x-6 top-[4.75rem] border-t border-dashed border-ink/20"
                    />
                    <span
                        aria-hidden
                        className="absolute top-[4.75rem] -left-3 size-6 -translate-y-1/2 rounded-full bg-ivory shadow-[inset_-1px_0_0_rgb(58_22_33/0.1)]"
                    />
                    <span
                        aria-hidden
                        className="absolute top-[4.75rem] -right-3 size-6 -translate-y-1/2 rounded-full bg-ivory shadow-[inset_1px_0_0_rgb(58_22_33/0.1)]"
                    />

                    <h2 id="pass-title" className="font-display text-2xl italic">
                        {copy.form.title}
                    </h2>

                    <div className="mt-12 grid gap-6">
                        <div>
                            <label htmlFor={ids.user} className="text-sm font-semibold">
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
                            <p id={ids.userHelp} className="mt-1.5 text-xs text-ink-soft">
                                {copy.form.usernameHelp}
                            </p>
                        </div>

                        <div>
                            <label htmlFor={ids.pass} className="text-sm font-semibold">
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
                                    className="absolute top-1/2 right-2 mt-1 min-h-9 -translate-y-1/2 rounded-full px-3 text-xs font-semibold text-berry hover:bg-blush/50"
                                >
                                    {showPassword ? copy.form.hidePassword : copy.form.showPassword}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Always rendered so screen readers announce changes to it. */}
                    <div id={ids.feedback} aria-live="assertive" className="mt-5 min-h-12 text-sm">
                        {feedback && (
                            <div
                                className={cx(
                                    'rounded-2xl px-4 py-3',
                                    feedback.tone === 'error'
                                        ? 'bg-blush/50 text-berry-deep'
                                        : 'bg-lavender/30 text-ink',
                                )}
                            >
                                {feedback.lines.map((line) => (
                                    <p key={line}>{line}</p>
                                ))}
                            </div>
                        )}
                    </div>

                    <Button type="submit" size="lg" className="mt-4 w-full" disabled={!canSubmit}>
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
    'mt-2 block min-h-12 w-full rounded-2xl border border-ink/15 bg-cream/40 px-4 text-base text-ink ' +
    'transition-colors placeholder:text-ink-soft/70 hover:border-ink/30 ' +
    'focus-visible:border-berry focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry/30 ' +
    'aria-invalid:border-rose-deep';

/** The clue sentence, with the secret word's letters subtly picked out. */
function Clue() {
    const parts = useMemo(() => highlightSubsequence(copy.clueSentence, copy.secretWord), []);

    return (
        <p className="mt-10 max-w-lg text-lg leading-relaxed text-ink-soft">
            {parts
                ? parts.map((part, i) =>
                      part.highlighted ? (
                          // Colour *and* weight, so the clue doesn't rely on colour alone.
                          <span key={i} data-clue className="font-bold text-berry">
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
        <ol aria-live="polite" className="mt-8 grid max-w-md gap-2">
            <AnimatePresence initial={false}>
                {copy.hints.slice(0, level).map((hint, i) => (
                    <m.li
                        key={hint}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="flex gap-3 rounded-2xl border border-ink/10 bg-cream/60 px-4 py-3 text-sm"
                    >
                        <span className="font-display text-rose-deep italic" aria-hidden>
                            {i + 1}.
                        </span>
                        {fillTemplate(hint, { word: copy.secretWord })}
                    </m.li>
                ))}
            </AnimatePresence>
        </ol>
    );
}
