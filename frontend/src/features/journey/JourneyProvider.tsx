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

import {
    EMPTY_STATE,
    fetchJourney,
    loadLocal,
    mergeStates,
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
 * Holds her journey for the whole page. It starts from this device's copy so the
 * page never waits on the network, then merges in the server's copy when it arrives.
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
            const next = recipe(latest.current);
            if (next === latest.current) return;
            latest.current = next;
            setState(next);
            saveLocal(next);
            scheduleSave(next);
        },
        [scheduleSave],
    );

    useEffect(() => {
        const controller = new AbortController();
        fetchJourney(controller.signal)
            .then((snapshot) => {
                const merged = mergeStates(snapshot.state, loadLocal());
                latest.current = merged;
                setState(merged);
                saveLocal(merged);
                setCertificate(snapshot.certificate);
                if (JSON.stringify(merged) !== JSON.stringify(snapshot.state)) scheduleSave(merged);
            })
            .catch((error: unknown) => {
                // Offline or asleep: carry on with this device's copy.
                if (!controller.signal.aborted) console.warn('Journey load failed', error);
            });
        return () => {
            controller.abort();
            window.clearTimeout(saveTimer.current);
        };
    }, [scheduleSave]);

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

// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useJourney(): JourneyValue {
    const value = useContext(JourneyContext);
    if (!value) throw new Error('useJourney() must be used inside <JourneyProvider>');
    return value;
}
