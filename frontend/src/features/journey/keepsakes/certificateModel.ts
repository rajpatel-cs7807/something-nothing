import type { SiteContent } from '../../../content/schema';
import { fillTemplate } from '../../../lib/text';
import { MIN_STARS, type Certificate, type JourneyState, type Star } from '../journeyState';
import { achievements } from './achievements';

/** Everything printed on the certificate, already worded. */
export interface CertificateModel {
    eyebrow: string;
    smallTitle: string;
    largeTitle: string;
    tagline: string;
    presented: string;
    name: string;
    certifiedAs: string;
    titles: string[];
    achievementsTitle: string;
    achievements: string[];
    statsTitle: string;
    /** Playful "official stats", each with a meter from 0 to 1. */
    stats: { label: string; value: string; level: number }[];
    stamp: string;
    finePrint: string;
    stars: Star[];
    dateLabel: string;
    date: string;
    signoff: string;
    idLabel: string;
    id: string;
    seal: string;
}

/** Builds the certificate from the content and what she actually did on the site. */
export function certificateModel(
    content: SiteContent,
    state: JourneyState,
    certificate: Certificate,
): CertificateModel {
    const copy = content.certificate;
    const hasSky = (state.sky?.stars.length ?? 0) >= MIN_STARS;

    return {
        eyebrow: 'Something Nothing',
        smallTitle: copy.smallTitle,
        largeTitle: copy.largeTitle,
        tagline: copy.tagline,
        presented: copy.presented,
        name: content.meta.recipientName,
        certifiedAs: copy.certifiedAs,
        titles: copy.titles,
        achievementsTitle: copy.achievementsTitle,
        achievements: achievements(content, state),
        statsTitle: copy.statsTitle,
        stats: copy.stats,
        stamp: copy.stamp,
        finePrint: copy.finePrint,
        stars: hasSky ? state.sky!.stars : [],
        dateLabel: copy.dateLabel,
        date: certificate.issuedAt.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }),
        signoff: fillTemplate(copy.signoff, { name: content.meta.signature }),
        idLabel: copy.idLabel,
        id: certificate.id,
        seal: copy.seal,
    };
}
