import { useId, useState, type MouseEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { downloadBlob } from '../../../lib/download';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import { useJourney } from '../JourneyProvider';
import { MAX_SKY_NAME, MAX_STARS, MIN_STARS, type Star } from '../journeyState';
import { randomStar, withClearedSky, withoutLastStar, withSkyName, withStar } from '../sky';
import { useWorldMode } from '../worldMode';
import { Eyebrow, FadeIn, Section, Title } from './Section';

type Saving = 'idle' | 'saving' | 'saved' | 'failed' | 'needMore';

/**
 * Her constellation. In 3D she taps the sky board; the buttons here do the
 * same from the page (and the flat pad stands in when there is no 3D). Once it
 * has a few stars she can download it as a phone wallpaper.
 */
export function SkySection() {
    const { sky: copy, meta } = useContent();
    const { state, update } = useJourney();
    const mode = useWorldMode();
    const [saving, setSaving] = useState<Saving>('idle');
    const nameId = useId();

    const stars = state.sky?.stars ?? [];
    const name = state.sky?.name ?? '';
    const full = stars.length >= MAX_STARS;

    const saveWallpaper = async () => {
        if (stars.length < MIN_STARS) {
            setSaving('needMore');
            return;
        }
        setSaving('saving');
        try {
            const { renderWallpaper } = await import('../keepsakes/wallpaper');
            const title = name.trim() || copy.defaultName;
            const blob = await renderWallpaper(
                { name: title, stars },
                title,
                fillTemplate(copy.credit, { name: meta.recipientName }),
            );
            downloadBlob(blob, 'apna-aasmaan.png');
            setSaving('saved');
        } catch (error) {
            console.error('Wallpaper failed', error);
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
                <p className="mt-6 text-lg text-mist">{copy.body}</p>

                {mode === 'flat' && (
                    <FlatSkyPad
                        stars={stars}
                        label={copy.tapHint}
                        onPlace={(star) => update((s) => withStar(s, star))}
                    />
                )}

                <p className="mt-6 text-sm text-mist">
                    {mode === '3d' && (
                        <span className="font-semibold text-cream">{copy.tapHint}. </span>
                    )}
                    {fillTemplate(copy.limits, { min: String(MIN_STARS), max: String(MAX_STARS) })}{' '}
                    <span className="text-marigold tabular-nums" aria-live="polite">
                        {fillTemplate(copy.starCount, { count: String(stars.length) })}
                    </span>
                </p>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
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

                <label htmlFor={nameId} className="mt-8 block text-sm font-semibold">
                    {copy.nameLabel}
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                    <input
                        id={nameId}
                        value={name}
                        maxLength={MAX_SKY_NAME}
                        placeholder={copy.namePlaceholder}
                        onChange={(event) => update((s) => withSkyName(s, event.target.value))}
                        className="min-h-12 w-full max-w-xs border-b-2 border-cream/30 bg-transparent font-serif text-2xl text-cream italic placeholder:text-mist/60 focus-visible:border-marigold focus-visible:outline-none sm:w-72"
                    />
                    <Button onClick={saveWallpaper} disabled={saving === 'saving'}>
                        {copy.save}
                    </Button>
                </div>
                <p
                    role={saving === 'failed' ? 'alert' : 'status'}
                    className="mt-4 min-h-12 text-sm text-mist"
                >
                    {status}
                </p>
            </FadeIn>
        </Section>
    );
}

/** A flat version of the sky board for when the 3D world isn't showing. */
function FlatSkyPad({
    stars,
    label,
    onPlace,
}: {
    stars: readonly Star[];
    label: string;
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
            className="mt-8 aspect-[16/10] w-full cursor-crosshair border border-cream/15 bg-dusk"
        >
            <polyline
                points={stars.map((s) => `${s.x * 160},${s.y * 100}`).join(' ')}
                fill="none"
                stroke="#ffb547"
                strokeWidth={0.5}
            />
            {stars.map((s, i) => (
                <circle key={i} cx={s.x * 160} cy={s.y * 100} r={1.3} fill="#f6efe4" />
            ))}
        </svg>
    );
}
