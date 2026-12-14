import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

import { track } from '../../lib/activity';
import {
    EMPTY_STATE,
    loadLocal,
    requestCertificate,
    saveJourney,
    saveLocal,
    type Certificate,
    type JourneyState,
} from './journeyState';
import { applyTheme } from '../../theme/themes';

const SAVE_DELAY_MS = 800;

interface JourneyValue {
    state: JourneyState;
    /** Applies a change, mirrors it locally at once and saves it to the server shortly after. */
    update: (recipe: (state: JourneyState) => JourneyState) => void;
    certificate: Certificate | null;
    /** Fetches (or creates) her certificate number. Rejects if the server can't be reached. */
    issueCertificate: () => Promise<Certificate>;
    /** True while the latest change exists only on this device. */
    saveFailed: boolean;
}

const JourneyContext = createContext<JourneyValue | null>(null);

/**
 * Holds her journey for the whole page. It starts from this visit's copy (empty on
 * a new visit) and never loads older visits back, so the site always feels new; each
 * change is still saved to the server. The certificate number is the same every time,
 * but it only appears once she seals it during this visit.
 */
export function JourneyProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<JourneyState>(() => loadLocal() ?? EMPTY_STATE);
    const [certificate, setCertificate] = useState<Certificate | null>(null);
    const [saveFailed, setSaveFailed] = useState(false);
    const saveTimer = useRef<number | undefined>(undefined);
    const latest = useRef(state);

    const scheduleSave = useCallback((next: JourneyState) => {
        window.clearTimeout(saveTimer.current);
        saveTimer.current = window.setTimeout(() => {
            void saveJourney(next).then((ok) => setSaveFailed(!ok));
        }, SAVE_DELAY_MS);
    }, []);

    const update = useCallback(
        (recipe: (state: JourneyState) => JourneyState) => {
            const previous = latest.current;
            const next = recipe(previous);
            if (next === previous) return;
            logChanges(previous, next);
            latest.current = next;
            setState(next);
            saveLocal(next);
            scheduleSave(next);
        },
        [scheduleSave],
    );

    useEffect(() => () => window.clearTimeout(saveTimer.current), []);

    // The theme lives in her journey (so it follows her to other devices); the page shows it.
    useEffect(() => {
        if (state.theme) applyTheme(state.theme);
    }, [state.theme]);

    const issueCertificate = useCallback(async () => {
        const issued = await requestCertificate();
        setCertificate(issued);
        return issued;
    }, []);

    const value = useMemo(
        () => ({ state, update, certificate, issueCertificate, saveFailed }),
        [state, update, certificate, issueCertificate, saveFailed],
    );

    return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}

/** The milestones worth a line in the owner's activity log. */
function logChanges(previous: JourneyState, next: JourneyState) {
    if (next.theme && next.theme !== previous.theme) track('theme', next.theme);
    // Stars one by one; the sky's name is logged when she saves it (typing would log each key).
    const before = previous.sky?.stars.length ?? 0;
    const after = next.sky?.stars.length ?? 0;
    if (after > before) track('star-caught', `${after} in her sky`);
    if (after < before) track('star-removed', after === 0 ? 'cleared the sky' : `${after} left`);
    if (next.sealed && !previous.sealed) track('sealed');
}

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useJourney(): JourneyValue {
    const value = useContext(JourneyContext);
    if (!value) throw new Error('useJourney() must be used inside <JourneyProvider>');
    return value;
}
