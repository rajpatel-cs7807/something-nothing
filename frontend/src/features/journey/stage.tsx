import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

import { useContent } from '../../content/ContentProvider';
import { currentCard, drawCard, type Deck } from '../../lib/random';
import { GIFT_PHASES, type GiftPhase } from './giftPhases';
import { useJourney } from './JourneyProvider';

/**
 * Moment-to-moment state shared by the page's controls and the 3D world: things
 * that matter while she is here but aren't worth saving. Every action can be
 * started from either side (tapping the 3D jar or pressing its button), so the
 * logic lives here rather than in a component. Values that change every frame
 * (the seal press) live in a ref so they never cause re-renders.
 */

export type JarKind = 'compliment' | 'roast';

export interface JarPull {
    kind: JarKind;
    text: string;
    /** Increments on every pull, so the world can animate each one. */
    count: number;
}

interface StageValue {
    jarKind: JarKind;
    setJarKind: (kind: JarKind) => void;
    jarPull: JarPull | null;
    pullFromJar: () => void;

    giftPhase: GiftPhase;
    /** Moves the gift on by one step: shake, untie, open. */
    advanceGift: () => void;
    rewrapGift: () => void;
    /** Increments on every shake, so the world can replay the wobble. */
    shakes: number;

    /** The seal press, from 0 (untouched) to 1 (sealed). Written by the hold control. */
    sealPress: { current: number };
}

const StageContext = createContext<StageValue | null>(null);

export function StageProvider({ children }: { children: ReactNode }) {
    const { jar } = useContent();
    const { state, update } = useJourney();

    const [jarKind, setJarKind] = useState<JarKind>('compliment');
    const [jarPull, setJarPull] = useState<JarPull | null>(null);
    const decks = useRef<Record<JarKind, Deck | null>>({ compliment: null, roast: null });

    const [giftPhase, setGiftPhase] = useState<GiftPhase>(() =>
        state.giftOpened ? 'open' : 'closed',
    );
    const [shakes, setShakes] = useState(0);
    const sealPress = useRef(0);

    const pullFromJar = useCallback(() => {
        const lines = jarKind === 'compliment' ? jar.compliments : jar.roasts;
        const deck = drawCard(decks.current[jarKind], lines.length);
        decks.current[jarKind] = deck;
        setJarPull((previous) => ({
            kind: jarKind,
            text: lines[currentCard(deck)]!,
            count: (previous?.count ?? 0) + 1,
        }));
        update((s) =>
            jarKind === 'compliment'
                ? { ...s, compliments: Math.min(9999, s.compliments + 1) }
                : { ...s, roasts: Math.min(9999, s.roasts + 1) },
        );
    }, [jar, jarKind, update]);

    const advanceGift = useCallback(() => {
        const next = GIFT_PHASES[GIFT_PHASES.indexOf(giftPhase) + 1];
        if (!next) return;
        if (next === 'shaken') setShakes((n) => n + 1);
        if (next === 'open') update((s) => (s.giftOpened ? s : { ...s, giftOpened: true }));
        setGiftPhase(next);
    }, [giftPhase, update]);

    const rewrapGift = useCallback(() => setGiftPhase('closed'), []);

    const value = useMemo(
        () => ({
            jarKind,
            setJarKind,
            jarPull,
            pullFromJar,
            giftPhase,
            advanceGift,
            rewrapGift,
            shakes,
            sealPress,
        }),
        [jarKind, jarPull, pullFromJar, giftPhase, advanceGift, rewrapGift, shakes],
    );

    return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useStage(): StageValue {
    const value = useContext(StageContext);
    if (!value) throw new Error('useStage() must be used inside <StageProvider>');
    return value;
}
