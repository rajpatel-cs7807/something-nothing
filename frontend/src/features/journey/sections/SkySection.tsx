import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useState, type MouseEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { track } from '../../../lib/activity';
import { downloadBlob } from '../../../lib/download';
import { fillTemplate } from '../../../lib/text';
import { THEMES } from '../../../theme/themes';
import { Button } from '../../../ui/Button';
import { Kitty } from '../../../ui/Kitty';
import { catchComet, cometAt, isCaught, skyClock } from '../comets';
import { useJourney } from '../JourneyProvider';
import { MAX_SKY_NAME, MAX_STARS, MIN_STARS, type Star } from '../journeyState';
import {
    randomStar,
    traitAt,
    traitsFor,
    withClearedSky,
    withoutLastStar,
    withSkyName,
    withStar,
} from '../sky';
import { useStage } from '../stage';
import { useThemeId } from '../useTheme';
import { useWorldMode } from '../worldMode';
import { Eyebrow, FadeIn, Section, Title } from './Section';
import { SkyReward } from './SkyReward';

type Saving = 'idle' | 'saving' | 'saved' | 'failed' | 'needMore';

const FILE_NAME = 'a-little-something.png';

/**
 * "A little something": shooting stars pass across the 3D sky (or the flat pad
 * when there's no 3D) and she catches them. Each caught star stays, joins the
 * constellation and reveals a word about her; misses get a cheeky line. Then she
 * names it, makes a wish, and saves it as a piece of art in her theme's colours.
 */
export function SkySection() {
    const { sky: copy, meta } = useContent();
    const { state, update } = useJourney();
    const { makeWish, wishes, misses, missStar } = useStage();
    const themeId = useThemeId();
    const mode = useWorldMode();
    const [saving, setSaving] = useState<Saving>('idle');
    const [preview, setPreview] = useState<string | null>(null);
    const nameId = useId();

    const stars = state.sky?.stars ?? [];
    const name = state.sky?.name ?? '';
    const full = stars.length >= MAX_STARS;
    const enough = stars.length >= MIN_STARS;

    // What just happened, worked out by comparing with the previous render.
    const [seen, setSeen] = useState({ stars: stars.length, misses });
    const [moment, setMoment] = useState<'catch' | 'miss' | null>(null);
    if (seen.stars !== stars.length || seen.misses !== misses) {
        setMoment(stars.length > seen.stars ? 'catch' : misses !== seen.misses ? 'miss' : null);
        setSeen({ stars: stars.length, misses });
    }
    const reaction =
        moment === 'catch' && stars.length > 0
            ? `${traitAt(copy.traits, stars.length - 1)}! ${copy.reactions[(stars.length * 5) % copy.reactions.length]}`
            : moment === 'miss'
              ? copy.missed[misses % copy.missed.length]
              : null;

    const catchOne = () => {
        const caught = catchComet(skyClock()) ?? randomStar(stars);
        update((s) => withStar(s, caught));
    };

    useEffect(
        () => () => {
            if (preview) URL.revokeObjectURL(preview);
        },
        [preview],
    );

    const save = async () => {
        if (!enough) {
            setSaving('needMore');
            return;
        }
        setSaving('saving');
        try {
            const { renderCreation } = await import('../keepsakes/creation');
            const blob = await renderCreation(
                { name, stars },
                {
                    labels: traitsFor(copy.traits, stars.length),
                    heading: copy.artTitle,
                    name: name.trim() || copy.defaultName,
                    credit: fillTemplate(copy.credit, { name: meta.recipientName }),
                    date: new Date().toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                    }),
                },
                THEMES[themeId].art,
            );
            downloadBlob(blob, FILE_NAME);
            track('sky-named', `"${name.trim() || copy.defaultName}" with ${stars.length} stars`);
            track('keepsake', 'saved her constellation picture');
            setPreview(URL.createObjectURL(blob));
            setSaving('saved');
        } catch (error) {
            console.error('Saving the creation failed', error);
            setSaving('failed');
        }
    };

    const status = {
        idle: null,
        saving: copy.saving,
        saved: copy.saved,
        failed: copy.failed,
        needMore: copy.needMore,
    }[saving];

    return (
        <Section id="sky">
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <Title id="sky-title">{copy.title}</Title>
            <FadeIn delay={0.2}>
                <p className="mt-4 text-lg text-mist">{copy.body}</p>

                {mode === 'flat' && (
                    <FlatSkyPad
                        stars={stars}
                        label={copy.tapHint}
                        wishes={wishes}
                        onTap={(point) => {
                            const caught = catchComet(skyClock(), point);
                            if (caught) update((s) => withStar(s, caught));
                            else missStar();
                        }}
                    />
                )}

                <div className="mt-4 flex items-center gap-3">
                    <Kitty
                        key={moment === 'miss' ? `miss-${misses}` : `catch-${stars.length}`}
                        spot="sky"
                        mood={moment === 'miss' ? 'sad' : moment === 'catch' ? 'happy' : 'idle'}
                        className="size-[clamp(3.5rem,9svh,5rem)] shrink-0"
                    />
                    <div className="min-w-0 text-sm">
                        <p className="flex flex-wrap items-baseline gap-x-3">
                            {mode === '3d' && (
                                <span className="font-semibold">{copy.tapHint}.</span>
                            )}
                            <span
                                className="font-semibold text-marigold tabular-nums"
                                aria-live="polite"
                            >
                                {fillTemplate(copy.starCount, { count: String(stars.length) })}
                            </span>
                            <span className="text-xs text-mist">
                                {fillTemplate(copy.limits, {
                                    min: String(MIN_STARS),
                                    max: String(MAX_STARS),
                                })}
                            </span>
                        </p>
                        <div className="min-h-8" aria-live="polite">
                            <AnimatePresence mode="wait">
                                {reaction && (
                                    <m.p
                                        key={`${moment}-${stars.length}-${misses}`}
                                        initial={{ opacity: 0, y: 8, scale: 0.9 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        className="font-hand text-2xl text-cream"
                                    >
                                        {reaction}
                                    </m.p>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {stars.length > 0 && (
                    <div className="mt-2">
                        <p className="text-xs font-semibold text-mist">{copy.traitsTitle}</p>
                        <ul className="mt-1.5 flex flex-wrap gap-1.5">
                            {traitsFor(copy.traits, stars.length).map((trait, i) => (
                                <m.li
                                    key={trait}
                                    initial={{ opacity: 0, scale: 0.4, y: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    transition={{
                                        type: 'spring',
                                        stiffness: 380,
                                        damping: 18,
                                        delay: i === stars.length - 1 ? 0.1 : 0,
                                    }}
                                    className="rounded-full border border-marigold/40 bg-marigold/10 px-3 py-0.5 text-sm font-semibold text-cream"
                                >
                                    ✦ {trait}
                                </m.li>
                            ))}
                        </ul>
                    </div>
                )}

                <SkyReward caught={stars.length} />

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                    <Button variant="quiet" disabled={full} onClick={catchOne}>
                        {copy.addRandom}
                    </Button>
                    <Button
                        variant="quiet"
                        disabled={stars.length === 0}
                        onClick={() => update(withoutLastStar)}
                    >
                        {copy.undo}
                    </Button>
                    <Button
                        variant="quiet"
                        disabled={stars.length === 0}
                        onClick={() => update(withClearedSky)}
                    >
                        {copy.clear}
                    </Button>
                </div>

                <label htmlFor={nameId} className="mt-4 block text-sm font-semibold">
                    {copy.nameLabel}
                </label>
                <input
                    id={nameId}
                    value={name}
                    maxLength={MAX_SKY_NAME}
                    placeholder={copy.namePlaceholder}
                    onChange={(event) => update((s) => withSkyName(s, event.target.value))}
                    className="mt-1 min-h-11 w-full max-w-xs border-b-2 border-cream/30 bg-transparent font-serif text-2xl text-cream italic placeholder:text-mist/60 focus-visible:border-marigold focus-visible:outline-none sm:w-80"
                />

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button variant="secondary" disabled={!enough} onClick={makeWish}>
                        ✨ {copy.wish}
                    </Button>
                    <Button onClick={save} disabled={saving === 'saving'}>
                        {copy.save}
                    </Button>
                </div>
                <div aria-live="polite" className="mt-3 min-h-6 text-sm">
                    {wishes > 0 && saving === 'idle' && (
                        <m.p
                            key={wishes}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1.2 }}
                            className="font-hand text-xl text-cream"
                        >
                            {copy.wished}
                        </m.p>
                    )}
                    {status && (
                        <p
                            role={saving === 'failed' ? 'alert' : undefined}
                            className={saving === 'failed' ? 'text-ember' : 'text-mist'}
                        >
                            {status}
                        </p>
                    )}
                </div>
                {preview && (
                    <m.a
                        href={preview}
                        download={FILE_NAME}
                        initial={{ opacity: 0, y: 20, rotate: 0 }}
                        animate={{ opacity: 1, y: 0, rotate: -3 }}
                        className="mt-4 inline-block rounded-lg bg-cream/10 p-1.5 shadow-[0_20px_40px_-20px_rgb(0_0_0/0.6)]"
                    >
                        <img
                            src={preview}
                            alt={name.trim() || copy.defaultName}
                            className="h-[clamp(7rem,18svh,10rem)] w-auto rounded"
                        />
                    </m.a>
                )}
            </FadeIn>
        </Section>
    );
}

/** A flat version of the sky board for when the 3D world isn't showing. */
function FlatSkyPad({
    stars,
    label,
    wishes,
    onTap,
}: {
    stars: readonly Star[];
    label: string;
    wishes: number;
    onTap: (point: Star) => void;
}) {
    const [now, setNow] = useState(skyClock);
    useEffect(() => {
        let frame = requestAnimationFrame(function tick() {
            setNow(skyClock());
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, []);
    const comet = cometAt(now);
    const showComet = comet && !isCaught(comet.id) && stars.length < MAX_STARS;

    const tap = (event: MouseEvent<SVGSVGElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        onTap({
            x: (event.clientX - box.left) / box.width,
            y: (event.clientY - box.top) / box.height,
        });
    };

    return (
        // Pointer only: the "catch one" button is the keyboard way to catch stars.
        <svg
            role="img"
            aria-label={label}
            viewBox="0 0 160 100"
            onClick={tap}
            className="mt-5 aspect-[16/10] w-full cursor-crosshair rounded-xl border border-cream/15 bg-dusk"
        >
            <polyline
                points={stars.map((s) => `${s.x * 160},${s.y * 100}`).join(' ')}
                fill="none"
                stroke="var(--color-marigold)"
                strokeWidth={0.6}
            />
            {showComet && comet && (
                <g transform={`translate(${comet.x * 160} ${comet.y * 100})`}>
                    <line
                        x1={0}
                        y1={0}
                        x2={-comet.dx * 40}
                        y2={-comet.dy * 25}
                        stroke="var(--color-marigold)"
                        strokeWidth={0.8}
                        strokeLinecap="round"
                        opacity={0.6}
                    />
                    <circle r={1.8} fill="var(--color-cream)" />
                </g>
            )}
            {stars.map((s, i) => (
                <circle
                    key={`${i}-${wishes}`}
                    cx={s.x * 160}
                    cy={s.y * 100}
                    r={1.4}
                    fill="var(--color-cream)"
                    className="origin-center [transform-box:fill-box] motion-safe:animate-[float_0.6s_ease-out_1]"
                />
            ))}
        </svg>
    );
}
