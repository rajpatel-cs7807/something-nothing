import type { SiteContent } from '../../../content/schema';
import { fillTemplate } from '../../../lib/text';
import { MIN_STARS, type JourneyState } from '../journeyState';

/** Little "achievements" from what she actually did: shown at the ceremony and on the certificate. */
export function achievements(content: SiteContent, state: JourneyState): string[] {
    const a = content.achievements;
    const hasSky = (state.sky?.stars.length ?? 0) >= MIN_STARS;
    return [
        state.notes > 0 ? fillTemplate(a.jar, { count: String(state.notes) }) : a.jarNone,
        hasSky
            ? fillTemplate(a.sky, { sky: state.sky!.name.trim() || content.sky.defaultName })
            : a.skyNone,
        state.giftOpened ? a.gift : a.giftNone,
    ];
}
