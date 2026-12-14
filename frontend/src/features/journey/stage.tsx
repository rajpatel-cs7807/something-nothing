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
import type { JarNote } from '../../content/schema';
import { track } from '../../lib/activity';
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

export interface JarPull {
    note: JarNote;
    /** Increments on every pull, so the world can animate each one. */
    count: number;
}

interface StageValue {
    jarPull: JarPull | null;
    pullFromJar: () => void;

    /** Increments on every wish, so the sky can replay its shooting star. */
    wishes: number;
    makeWish: () => void;
    /** Increments on every tap that misses a shooting star, for a playful reaction. */
    misses: number;
    missStar: () => void;
    /** Increments each time she asks what the stars say: the sky gathers into a heart. */
    reveals: number;
    revealSky: () => void;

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

    const [jarPull, setJarPull] = useState<JarPull | null>(null);
    const deck = useRef<Deck | null>(null);
    const [wishes, setWishes] = useState(0);
    const [misses, setMisses] = useState(0);
    const [reveals, setReveals] = useState(0);

    const [giftPhase, setGiftPhase] = useState<GiftPhase>(() =>
        state.giftOpened ? 'open' : 'closed',
    );
    const [shakes, setShakes] = useState(0);
    const sealPress = useRef(0);

    const pullFromJar = useCallback(() => {
        // A shuffled deck: every note comes out once before any repeats.
        deck.current = drawCard(deck.current, jar.notes.length);
        const note = jar.notes[currentCard(deck.current)]!;
        setJarPull((previous) => ({ note, count: (previous?.count ?? 0) + 1 }));
        track('jar-note', `${jar.kinds[note.kind]}: ${note.text}`);
        update((s) => ({ ...s, notes: Math.min(9999, s.notes + 1) }));
    }, [jar, update]);

    const makeWish = useCallback(() => {
        setWishes((n) => n + 1);
        track('star-caught');
    }, []);
    const missStar = useCallback(() => {
        setMisses((n) => n + 1);
        track('star-missed');
    }, []);
    const revealSky = useCallback(() => {
        setReveals((n) => n + 1);
        track('sky-reward');
    }, []);

    const advanceGift = useCallback(() => {
        const next = GIFT_PHASES[GIFT_PHASES.indexOf(giftPhase) + 1];
        if (!next) return;
        if (next === 'shaken') setShakes((n) => n + 1);
        if (next === 'open') update((s) => (s.giftOpened ? s : { ...s, giftOpened: true }));
        track('gift', next);
        setGiftPhase(next);
    }, [giftPhase, update]);

    const rewrapGift = useCallback(() => {
        setGiftPhase('closed');
        track('gift', 'wrapped it up again');
    }, []);

    const value = useMemo(
        () => ({
            jarPull,
            pullFromJar,
            wishes,
            makeWish,
            misses,
            missStar,
            reveals,
            revealSky,
            giftPhase,
            advanceGift,
            rewrapGift,
            shakes,
            sealPress,
        }),
        [
            jarPull,
            pullFromJar,
            wishes,
            makeWish,
            misses,
            missStar,
            reveals,
            revealSky,
            giftPhase,
            advanceGift,
            rewrapGift,
            shakes,
        ],
    );

    return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useStage(): StageValue {
    const value = useContext(StageContext);
    if (!value) throw new Error('useStage() must be used inside <StageProvider>');
    return value;
}
