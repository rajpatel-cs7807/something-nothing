import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useState, type MouseEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { downloadBlob } from '../../../lib/download';
import { fillTemplate } from '../../../lib/text';
import { THEMES } from '../../../theme/themes';
import { Button } from '../../../ui/Button';
import { useJourney } from '../JourneyProvider';
import { MAX_SKY_NAME, MAX_STARS, MIN_STARS, type Star } from '../journeyState';
import { randomStar, withClearedSky, withoutLastStar, withSkyName, withStar } from '../sky';
import { useStage } from '../stage';
import { useThemeId } from '../useTheme';
import { useWorldMode } from '../worldMode';
import { Eyebrow, FadeIn, Section, Title } from './Section';

type Saving = 'idle' | 'saving' | 'saved' | 'failed' | 'needMore';

const FILE_NAME = 'a-little-something.png';

/**
 * "A little something": she lights stars on the 3D sky (or the flat pad when
 * there's no 3D), each one getting a small reaction, names the constellation,
 * makes a wish, and saves it as a piece of art in her theme's colours.
 */
export function SkySection() {
    const { sky: copy, meta } = useContent();
    const { state, update } = useJourney();
    const { makeWish, wishes } = useStage();
    const themeId = useThemeId();
    const mode = useWorldMode();
    const [saving, setSaving] = useState<Saving>('idle');
    const [preview, setPreview] = useState<string | null>(null);
    const nameId = useId();

    const stars = state.sky?.stars ?? [];
    const name = state.sky?.name ?? '';
    const full = stars.length >= MAX_STARS;
    const enough = stars.length >= MIN_STARS;
    // A different reaction for each new star, without keeping any extra state.
    const reaction =
        stars.length > 0 ? copy.reactions[(stars.length * 5) % copy.reactions.length] : null;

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
                <p className="mt-5 text-lg text-mist">{copy.body}</p>

                {mode === 'flat' && (
                    <FlatSkyPad
                        stars={stars}
                        label={copy.tapHint}
                        wishes={wishes}
                        onPlace={(star) => update((s) => withStar(s, star))}
                    />
                )}

                <div className="mt-5 flex min-h-7 flex-wrap items-baseline gap-x-3 text-sm">
                    {mode === '3d' && <span className="font-semibold">{copy.tapHint}.</span>}
                    <span className="font-semibold text-marigold tabular-nums" aria-live="polite">
                        {fillTemplate(copy.starCount, { count: String(stars.length) })}
                    </span>
                    <AnimatePresence mode="wait">
                        {reaction && (
                            <m.span
                                key={stars.length}
                                aria-hidden
                                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6 }}
                                className="font-hand text-xl text-cream"
                            >
                                {reaction}
                            </m.span>
                        )}
                    </AnimatePresence>
                </div>
                <p className="mt-1 text-xs text-mist">
                    {fillTemplate(copy.limits, { min: String(MIN_STARS), max: String(MAX_STARS) })}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                    <Button
                        variant="quiet"
                        disabled={full}
                        onClick={() => update((s) => withStar(s, randomStar(s.sky?.stars ?? [])))}
                    >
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

                <label htmlFor={nameId} className="mt-6 block text-sm font-semibold">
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

                <div className="mt-5 flex flex-wrap items-center gap-3">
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
    onPlace,
}: {
    stars: readonly Star[];
    label: string;
    wishes: number;
    onPlace: (star: Star) => void;
}) {
    const place = (event: MouseEvent<SVGSVGElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        onPlace({
            x: (event.clientX - box.left) / box.width,
            y: (event.clientY - box.top) / box.height,
        });
    };

    return (
        // Pointer only: the "random star" button is the keyboard way to add stars.
        <svg
            role="img"
            aria-label={label}
            viewBox="0 0 160 100"
            onClick={place}
            className="mt-6 aspect-[16/10] w-full cursor-crosshair rounded-xl border border-cream/15 bg-dusk"
        >
            <polyline
                points={stars.map((s) => `${s.x * 160},${s.y * 100}`).join(' ')}
                fill="none"
                stroke="var(--color-marigold)"
                strokeWidth={0.6}
            />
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
