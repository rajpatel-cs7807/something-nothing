import type { SiteContent } from '../../../content/schema';
import { fillTemplate } from '../../../lib/text';
import { MIN_STARS, type Certificate, type JourneyState, type Star } from '../journeyState';

/** Everything printed on the certificate, already worded. */
export interface CertificateModel {
    eyebrow: string;
    smallTitle: string;
    largeTitle: string;
    tagline: string;
    presented: string;
    name: string;
    body: string;
    findingsTitle: string;
    findings: string[];
    stars: Star[];
    privileges: string;
    dateLabel: string;
    date: string;
    issuerLabel: string;
    issuer: string;
    idLabel: string;
    id: string;
    seal: string;
}

/** Turns what she actually did on the site into the certificate's "official findings". */
export function certificateModel(
    content: SiteContent,
    state: JourneyState,
    certificate: Certificate,
): CertificateModel {
    const copy = content.certificate;
    const f = copy.findings;
    const counts = { compliments: String(state.compliments), roasts: String(state.roasts) };
    const hasSky = (state.sky?.stars.length ?? 0) >= MIN_STARS;
    const mood = content.mood.options.find((option) => option.id === state.mood);

    const findings = [
        state.compliments + state.roasts === 0
            ? f.jarNone
            : fillTemplate(state.roasts > state.compliments ? f.jarRoasty : f.jar, counts),
        hasSky
            ? fillTemplate(f.sky, { sky: state.sky!.name.trim() || content.sky.defaultName })
            : f.skyNone,
        ...(mood ? [fillTemplate(f.mood, { mood: mood.label })] : []),
        state.giftOpened ? f.gift : f.giftNone,
    ];

    return {
        eyebrow: 'Something Nothing',
        smallTitle: copy.smallTitle,
        largeTitle: copy.largeTitle,
        tagline: copy.tagline,
        presented: copy.presented,
        name: content.meta.recipientName,
        body: copy.body,
        findingsTitle: copy.findingsTitle,
        findings,
        stars: hasSky ? state.sky!.stars : [],
        privileges: copy.privileges,
        dateLabel: copy.dateLabel,
        date: certificate.issuedAt.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }),
        issuerLabel: copy.issuerLabel,
        issuer: content.meta.signature,
        idLabel: copy.idLabel,
        id: certificate.id,
        seal: copy.seal,
    };
}
