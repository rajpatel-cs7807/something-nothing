import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import type { ThemeId } from '../../content/ids';
import { useContent } from '../../content/ContentProvider';
import { cx } from '../../lib/cx';
import { DEFAULT_THEME, storedTheme, THEMES } from '../../theme/themes';
import { Button } from '../../ui/Button';
import { Kitty } from '../../ui/Kitty';
import { useJourney } from '../journey/JourneyProvider';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Between the entry and the journey: a tiny disclaimer to lower expectations,
 * then she picks the look of the whole site. Picking a theme recolours the
 * page at once, so the cards double as a live preview.
 */
export function WelcomePage() {
    const { welcome } = useContent();
    const { state, update } = useJourney();
    const navigate = useNavigate();
    const [step, setStep] = useState<'disclaimer' | 'theme' | 'leaving'>('disclaimer');
    const current: ThemeId = state.theme || storedTheme() || DEFAULT_THEME;

    const pick = (id: ThemeId) => update((s) => ({ ...s, theme: id }));
    const enter = () => {
        if (!state.theme) pick(current);
        setStep('leaving');
        window.setTimeout(() => navigate('/journey'), 650);
    };

    return (
        <main
            id="main"
            className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-5 py-[clamp(2rem,6svh,5rem)]"
        >
            <Glow />

            <AnimatePresence mode="wait">
                {step === 'disclaimer' && (
                    <m.section
                        key="disclaimer"
                        aria-labelledby="disclaimer-title"
                        initial={{ opacity: 0, y: 30, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -40, scale: 0.96, filter: 'blur(6px)' }}
                        transition={{ duration: 0.6, ease: EASE }}
                        className="relative w-full max-w-lg"
                    >
                        <span className="absolute -top-[clamp(5rem,12svh,7rem)] right-4 z-10 rotate-6 motion-safe:animate-[float_4s_ease-in-out_infinite]">
                            <Kitty
                                spot="disclaimer"
                                mood="shy"
                                className="size-[clamp(6.5rem,16svh,9rem)]"
                            />
                        </span>
                        <div className="rotate-[-1deg] rounded-[1.75rem] paper px-[clamp(1.5rem,5vw,3rem)] py-[clamp(1.75rem,5svh,3rem)]">
                            <p className="font-sans text-xs font-bold tracking-[0.28em] text-ink/70 uppercase">
                                {welcome.disclaimer.eyebrow}
                            </p>
                            <h1
                                id="disclaimer-title"
                                className="mt-3 font-serif text-[clamp(2rem,1.4rem+2.6vw,3rem)] leading-tight font-semibold tracking-tight italic"
                            >
                                {welcome.disclaimer.title}
                            </h1>
                            <ul className="mt-5 grid gap-3 text-[clamp(1rem,0.9rem+0.4vw,1.15rem)] leading-relaxed">
                                {welcome.disclaimer.lines.map((line, i) => (
                                    <m.li
                                        key={line}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.5, delay: 0.35 + i * 0.25 }}
                                        className="flex gap-3"
                                    >
                                        <span
                                            aria-hidden
                                            className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink/40"
                                        />
                                        {line}
                                    </m.li>
                                ))}
                            </ul>
                            <m.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1.2 }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setStep('theme')}
                                    className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-paper transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                                >
                                    {welcome.disclaimer.accept} →
                                </button>
                            </m.div>
                        </div>
                    </m.section>
                )}

                {step !== 'disclaimer' && (
                    <m.section
                        key="theme"
                        aria-labelledby="theme-title"
                        initial={{ opacity: 0, y: 30 }}
                        animate={
                            step === 'leaving'
                                ? { opacity: 0, scale: 1.06, filter: 'blur(10px)' }
                                : { opacity: 1, y: 0 }
                        }
                        transition={{ duration: 0.6, ease: EASE }}
                        className="w-full max-w-5xl"
                    >
                        <p className="text-center eyebrow">{welcome.theme.eyebrow}</p>
                        <div className="relative mx-auto mt-3 max-w-3xl">
                            <h1 id="theme-title" className="text-center text-title">
                                {welcome.theme.title}
                            </h1>
                            <Kitty
                                spot="theme"
                                mood="idle"
                                className="absolute -top-6 -right-2 size-[clamp(4.5rem,11svh,6.5rem)] max-sm:hidden lg:-right-20"
                            />
                        </div>
                        <p className="mx-auto mt-3 max-w-xl text-center text-mist">
                            {welcome.theme.body}
                        </p>

                        <div
                            role="radiogroup"
                            aria-labelledby="theme-title"
                            className="mt-[clamp(1.25rem,4svh,2.5rem)] grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
                        >
                            {welcome.theme.options.map((option, i) => (
                                <ThemeCard
                                    key={option.id}
                                    id={option.id}
                                    name={option.name}
                                    description={option.description}
                                    selected={current === option.id}
                                    onSelect={() => pick(option.id)}
                                    delay={0.15 + i * 0.08}
                                />
                            ))}
                        </div>

                        <div className="mt-[clamp(1.25rem,4svh,2.5rem)] flex justify-center">
                            <Button size="lg" onClick={enter} disabled={step === 'leaving'}>
                                {welcome.theme.go} →
                            </Button>
                        </div>
                    </m.section>
                )}
            </AnimatePresence>
        </main>
    );
}

/** One look: a little preview of its sky, glow and colours, plus its name. */
function ThemeCard({
    id,
    name,
    description,
    selected,
    onSelect,
    delay,
}: {
    id: ThemeId;
    name: string;
    description: string;
    selected: boolean;
    onSelect: () => void;
    delay: number;
}) {
    const [background, accent, accent2] = THEMES[id].swatch;
    const dark = THEMES[id].world.dark;

    return (
        <m.button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={onSelect}
            onKeyDown={(event) => {
                // Arrow keys move between the cards, like any radio group.
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                if (!step) return;
                event.preventDefault();
                const buttons = [
                    ...(event.currentTarget.parentElement?.querySelectorAll('button') ?? []),
                ];
                const next = buttons[(buttons.indexOf(event.currentTarget) + step + 4) % 4];
                next?.focus();
                next?.click();
            }}
            tabIndex={selected ? 0 : -1}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay, ease: EASE }}
            whileHover={{ y: -4 }}
            className={cx(
                'group rounded-[1.4rem] border bg-dusk/70 p-2.5 text-left backdrop-blur transition-colors duration-300',
                selected
                    ? 'border-marigold ring-2 ring-marigold/40'
                    : 'border-cream/15 hover:border-cream/40',
            )}
        >
            <span
                aria-hidden
                className="relative block h-[clamp(5rem,13svh,8rem)] overflow-hidden rounded-[1rem]"
                style={{
                    background: `radial-gradient(120% 90% at 70% 15%, ${accent2}55, transparent 55%), linear-gradient(160deg, ${background}, ${background})`,
                }}
            >
                {[12, 30, 48, 66, 80, 22, 58, 88].map((x, i) => (
                    <span
                        key={i}
                        className="absolute size-1 rounded-full"
                        style={{
                            left: `${x}%`,
                            top: `${((i * 37) % 80) + 8}%`,
                            background: dark ? '#fff8ee' : accent,
                            opacity: 0.45 + (i % 3) * 0.2,
                        }}
                    />
                ))}
                <span
                    className="absolute top-1/2 left-1/2 size-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-500 group-hover:scale-110"
                    style={{
                        background: `radial-gradient(circle at 35% 30%, #ffffffcc, ${accent} 45%, ${accent2})`,
                        boxShadow: `0 0 40px 8px ${accent}66`,
                    }}
                />
                {selected && (
                    <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-marigold text-xs font-bold text-night">
                        ✓
                    </span>
                )}
            </span>
            <span className="mt-3 block px-1 font-display text-lg leading-tight font-semibold">
                {name}
            </span>
            <span className="mt-1 mb-1 block px-1 text-xs leading-snug text-mist">
                {description}
            </span>
        </m.button>
    );
}

/** Two soft blobs of the theme's accent colours, drifting behind everything. */
function Glow() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute top-[-10%] left-[-10%] size-[60vmax] rounded-full bg-marigold/15 blur-[120px] motion-safe:animate-[float_9s_ease-in-out_infinite]" />
            <div className="absolute right-[-15%] bottom-[-20%] size-[55vmax] rounded-full bg-rose/20 blur-[120px] motion-safe:animate-[float_11s_ease-in-out_infinite]" />
        </div>
    );
}
