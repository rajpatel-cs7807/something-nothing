import type { StickerId } from '../../../content/ids';
import { COLORS, FONTS, STICKER_STYLES, stickerLineYs, stickerPath } from './art';

/** On-page version of a sticker; matches the PNG produced by `renderSticker`. */
export function Sticker({ id, lines }: { id: StickerId; lines: readonly string[] }) {
    const style = STICKER_STYLES[id];

    return (
        <svg viewBox="0 0 200 200" aria-hidden className="size-full drop-shadow-md">
            <g transform={`rotate(${style.tilt} 100 100) translate(10 10) scale(0.9)`}>
                <path
                    d={stickerPath(id)}
                    fill={style.fill}
                    stroke={COLORS.ivory}
                    strokeWidth={10}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                />
                {style.ring && (
                    <circle
                        cx={100}
                        cy={100}
                        r={70}
                        fill="none"
                        stroke={style.ink}
                        strokeOpacity={0.45}
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                    />
                )}
                {stickerLineYs(id, lines.length).map((y, i) => (
                    <text
                        key={i}
                        x={100}
                        y={y}
                        textAnchor="middle"
                        fill={style.ink}
                        fontFamily={FONTS[style.font]}
                        fontSize={style.size}
                        fontWeight={style.font === 'sans' ? 800 : 600}
                        fontStyle={style.italic ? 'italic' : 'normal'}
                    >
                        {lines[i]}
                    </text>
                ))}
            </g>
        </svg>
    );
}
