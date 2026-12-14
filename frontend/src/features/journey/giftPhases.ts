/** The gift's steps, in order: wrapped, shaken, ribbon off, lid off. */
export type GiftPhase = 'closed' | 'shaken' | 'untied' | 'open';
export const GIFT_PHASES: readonly GiftPhase[] = ['closed', 'shaken', 'untied', 'open'];
