import { useId } from 'react';

import type { CertificateModel } from './certificate';

/**
 * An on-screen likeness of the PDF, in the same A4 landscape proportions and
 * the same layout (see `certificatePdf.ts`).
 *
 * Sizes are in container-width units (`cqw`), so the whole page scales as one
 * piece. 1 PDF point ≈ 0.1188cqw.
 */
export function CertificatePreview({ model }: { model: CertificateModel }) {
    const sealPath = useId();
    const pt = (points: number) => `${(points * 100) / 841.89}cqw`;

    return (
        <div className="@container w-full">
            <div className="relative aspect-[297/210] w-full overflow-hidden bg-ivory text-center font-display text-ink shadow-lift">
                {/* Double frame with corner ornaments. */}
                <div
                    aria-hidden
                    className="absolute border-berry"
                    style={{ inset: pt(24), borderWidth: pt(1.4) }}
                />
                <div
                    aria-hidden
                    className="absolute border-rose"
                    style={{ inset: pt(32), borderWidth: pt(0.5) }}
                />

                <div
                    className="absolute inset-x-0 flex flex-col items-center"
                    style={{ top: pt(88) }}
                >
                    <p
                        className="font-sans font-medium text-berry uppercase"
                        style={{ fontSize: pt(11), letterSpacing: pt(4) }}
                    >
                        {model.smallTitle}
                    </p>
                    <p className="text-berry italic" style={{ fontSize: pt(54), lineHeight: 1.15 }}>
                        {model.largeTitle}
                    </p>
                    <p
                        aria-hidden
                        className="flex items-center text-rose"
                        style={{ gap: pt(10), marginTop: pt(4), fontSize: pt(8) }}
                    >
                        <span className="bg-rose" style={{ width: pt(98), height: pt(0.6) }} />◆
                        <span className="bg-rose" style={{ width: pt(98), height: pt(0.6) }} />
                    </p>
                    <p
                        className="text-ink-soft italic"
                        style={{ fontSize: pt(16), marginTop: pt(14) }}
                    >
                        {model.presented}
                    </p>
                    <p
                        className="border-b border-rose font-semibold italic"
                        style={{
                            fontSize: pt(60),
                            lineHeight: 1.2,
                            paddingInline: pt(60),
                            borderBottomWidth: pt(0.6),
                        }}
                    >
                        {model.name}
                    </p>
                    <p
                        style={{
                            fontSize: pt(15),
                            maxWidth: pt(560),
                            marginTop: pt(16),
                            lineHeight: 1.45,
                        }}
                    >
                        {model.body}
                    </p>
                </div>

                {/* Date, seal and issuer. */}
                <div
                    className="absolute inset-x-0 grid grid-cols-3 items-end"
                    style={{ bottom: pt(96), paddingInline: pt(105) }}
                >
                    <Signature value={model.date} label={model.dateLabel} pt={pt} size={15} />
                    <svg
                        aria-hidden
                        viewBox="-50 -50 100 100"
                        className="justify-self-center"
                        style={{ width: pt(92), marginBottom: pt(-24) }}
                    >
                        <defs>
                            <path id={sealPath} d="M 0 -31.5 A 31.5 31.5 0 1 1 -0.01 -31.5" />
                        </defs>
                        <circle r="46" className="fill-berry" />
                        <circle r="41" fill="none" strokeWidth="0.6" className="stroke-blush" />
                        <circle r="27" fill="none" strokeWidth="0.6" className="stroke-blush" />
                        <text fontSize="6.4" fontWeight="700" className="fill-ivory font-sans">
                            <textPath href={`#${sealPath}`}>{model.seal}</textPath>
                        </text>
                        <text
                            y="7"
                            textAnchor="middle"
                            className="fill-ivory"
                            fontSize="20"
                            fontStyle="italic"
                            fontWeight="700"
                        >
                            SN
                        </text>
                    </svg>
                    <Signature
                        value={model.issuer}
                        label={model.issuerLabel}
                        pt={pt}
                        size={24}
                        italic
                    />
                </div>

                <div className="absolute inset-x-0 text-ink-soft" style={{ bottom: pt(36) }}>
                    <p className="italic" style={{ fontSize: pt(10) }}>
                        {model.terms}
                    </p>
                    <p
                        className="font-sans uppercase"
                        style={{ fontSize: pt(7.5), letterSpacing: pt(1.5), marginTop: pt(4) }}
                    >
                        {model.idLabel} {model.id}
                    </p>
                </div>
            </div>
        </div>
    );
}

function Signature({
    value,
    label,
    pt,
    size,
    italic,
}: {
    value: string;
    label: string;
    pt: (points: number) => string;
    size: number;
    italic?: boolean;
}) {
    return (
        <div className="justify-self-center" style={{ width: pt(190) }}>
            <p
                className={italic ? 'italic' : undefined}
                style={{
                    fontSize: pt(size),
                    borderBottom: `${pt(0.6)} solid var(--color-ink-soft)`,
                    paddingBottom: pt(4),
                }}
            >
                {value}
            </p>
            <p
                className="font-sans text-ink-soft uppercase"
                style={{ fontSize: pt(7.5), letterSpacing: pt(2), marginTop: pt(6) }}
            >
                {label}
            </p>
        </div>
    );
}
