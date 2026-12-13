import { useState, type ReactNode } from 'react';

import { useContent } from '../../../content/ContentProvider';
import { cx } from '../../../lib/cx';
import { fillTemplate } from '../../../lib/text';
import { Button } from '../../../ui/Button';
import {
    downloadCanvas,
    renderCard,
    renderSticker,
    renderWallpaper,
    type WallpaperSize,
} from '../surprise/art';
import { MysteryGift } from '../surprise/MysteryGift';
import { Sticker } from '../surprise/Sticker';

/** Friendly file names: lowercase, dashes, no surprises. */
const fileName = (...parts: string[]) =>
    `${parts
        .join('-')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}.png`;

/**
 * Wraps an image export: shows a busy state while drawing and a gentle
 * message if the browser can't make the file.
 */
function useExport() {
    const [busy, setBusy] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    const run = async (key: string, make: () => Promise<HTMLCanvasElement>, name: string) => {
        setBusy(key);
        setFailed(false);
        try {
            await downloadCanvas(await make(), name);
        } catch (error) {
            console.error('Image export failed', error);
            setFailed(true);
        } finally {
            setBusy(null);
        }
    };

    return { busy, failed, run };
}

/** Chapter 5: digital gifts to open, download and keep. */
export function SurpriseChapter() {
    const { surprise } = useContent();
    const exporter = useExport();

    return (
        <div>
            <p className="max-w-xl text-lg text-ink-soft">{surprise.intro}</p>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
                <CardGift exporter={exporter} />
                <WallpaperGift exporter={exporter} />
                <StickerGift exporter={exporter} />
                <PlaylistGift />
                <GiftTile
                    title={surprise.mystery.title}
                    description={surprise.mystery.description}
                    className="lg:col-span-2"
                >
                    <MysteryGift />
                </GiftTile>
            </div>

            <p role="alert" className="mt-4 min-h-6 text-sm text-berry-deep">
                {exporter.failed && surprise.exportFailed}
            </p>
        </div>
    );
}

type Exporter = ReturnType<typeof useExport>;

function GiftTile({
    title,
    description,
    children,
    className,
}: {
    title: string;
    description?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cx(
                'rounded-[28px] border border-ink/10 bg-ivory/80 p-6 shadow-paper sm:p-8',
                className,
            )}
        >
            <h3 className="font-display text-2xl">{title}</h3>
            {description && <p className="mt-2 text-ink-soft">{description}</p>}
            <div className="mt-6">{children}</div>
        </section>
    );
}

function CardGift({ exporter }: { exporter: Exporter }) {
    const { card } = useContent().surprise;
    const [open, setOpen] = useState(false);

    return (
        <GiftTile title={card.title} className="lg:row-span-2">
            {/* A CSS 3D flip: two faces back to back, rotated as one. */}
            <div className="[perspective:1400px]">
                <div
                    className="relative aspect-[4/5] w-full transition-transform duration-700 ease-soft [transform-style:preserve-3d]"
                    style={{ transform: open ? 'rotateY(180deg)' : 'none' }}
                >
                    <div
                        aria-hidden={open}
                        className="absolute inset-0 flex flex-col justify-end overflow-hidden rounded-[20px] bg-berry p-8 text-ivory [backface-visibility:hidden]"
                    >
                        <span
                            aria-hidden
                            className="absolute -top-10 -right-10 size-56 rounded-full bg-blush/25"
                        />
                        <span
                            aria-hidden
                            className="absolute top-20 right-16 size-24 rounded-full border border-ivory/30"
                        />
                        <p className="relative font-display text-4xl leading-tight italic">
                            {card.front}
                        </p>
                    </div>
                    <div
                        aria-hidden={!open}
                        className="absolute inset-0 grid [transform:rotateY(180deg)] place-items-center rounded-[20px] border border-ink/10 bg-cream p-8 [backface-visibility:hidden]"
                    >
                        <p className="font-display text-xl leading-relaxed sm:text-2xl">
                            {card.back}
                        </p>
                    </div>
                </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
                <Button aria-pressed={open} onClick={() => setOpen((o) => !o)}>
                    {open ? card.flipBack : card.flip}
                </Button>
                <Button
                    variant="secondary"
                    disabled={exporter.busy !== null}
                    onClick={() =>
                        exporter.run(
                            'card',
                            () => renderCard(card.front, card.back),
                            fileName('a-card'),
                        )
                    }
                >
                    {exporter.busy === 'card' ? '…' : card.save}
                </Button>
            </div>
        </GiftTile>
    );
}

function WallpaperGift({ exporter }: { exporter: Exporter }) {
    const { wallpaper } = useContent().surprise;
    const sizes: Array<[WallpaperSize, string]> = [
        ['phone', wallpaper.phone],
        ['desktop', wallpaper.desktop],
    ];

    return (
        <GiftTile title={wallpaper.title} description={wallpaper.description}>
            {/* A small live preview of the design. */}
            <div
                aria-hidden
                className="relative flex aspect-video items-end overflow-hidden rounded-2xl bg-gradient-to-br from-ivory to-cream p-5"
            >
                <span className="absolute -top-8 -left-8 size-40 rounded-full bg-blush blur-2xl" />
                <span className="absolute top-2 right-0 size-32 rounded-full bg-lavender/60 blur-2xl" />
                <span className="absolute -right-4 -bottom-10 size-40 rounded-full bg-rose/40 blur-2xl" />
                <p className="relative font-display text-xl text-berry italic">{wallpaper.text}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
                {sizes.map(([size, label]) => (
                    <Button
                        key={size}
                        variant="secondary"
                        disabled={exporter.busy !== null}
                        onClick={() =>
                            exporter.run(
                                `wallpaper-${size}`,
                                () => renderWallpaper(size, wallpaper.text),
                                fileName('wallpaper', size),
                            )
                        }
                    >
                        {exporter.busy === `wallpaper-${size}` ? '…' : label}
                    </Button>
                ))}
            </div>
        </GiftTile>
    );
}

function StickerGift({ exporter }: { exporter: Exporter }) {
    const { stickers } = useContent().surprise;

    return (
        <GiftTile title={stickers.title} description={stickers.description}>
            <ul className="grid grid-cols-3 gap-2">
                {stickers.items.map((item) => {
                    const name = item.lines.join(' ');
                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                aria-label={fillTemplate(stickers.download, { name })}
                                disabled={exporter.busy !== null}
                                onClick={() =>
                                    exporter.run(
                                        `sticker-${item.id}`,
                                        () => renderSticker(item.id, item.lines),
                                        fileName('sticker', item.id),
                                    )
                                }
                                className="block aspect-square w-full rounded-2xl p-1 transition-transform duration-200 ease-soft hover:-translate-y-1 hover:rotate-2 disabled:opacity-60"
                            >
                                <Sticker id={item.id} lines={item.lines} />
                            </button>
                        </li>
                    );
                })}
            </ul>
        </GiftTile>
    );
}

function PlaylistGift() {
    const { playlist } = useContent().surprise;

    return (
        <GiftTile title={playlist.title} description={playlist.description}>
            {playlist.url ? (
                <a
                    href={playlist.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-berry px-5 py-2.5 text-sm font-medium text-ivory shadow-paper hover:bg-berry-deep"
                >
                    {playlist.open}
                    <span aria-hidden>↗</span>
                </a>
            ) : (
                // Placeholder until the creator adds a link in the content file.
                <p className="rounded-2xl border border-dashed border-ink/20 px-4 py-3 text-sm text-ink-soft italic">
                    {playlist.placeholder}
                </p>
            )}
        </GiftTile>
    );
}
