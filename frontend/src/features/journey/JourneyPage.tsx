import { useCallback, useEffect, useState } from 'react';

import type { SectionId } from '../../content/ids';
import { useContent } from '../../content/ContentProvider';
import { canRender3D } from '../../lib/device';
import { Backdrop } from './Backdrop';
import { ChapterRail } from './ChapterRail';
import { JourneyProvider, useJourney } from './JourneyProvider';
import { trackScroll } from './scrollProgress';
import { AfterpartySection } from './sections/AfterpartySection';
import { Arrival } from './sections/Arrival';
import { CeremonySection } from './sections/CeremonySection';
import { EndingSection } from './sections/EndingSection';
import { GiftSection } from './sections/GiftSection';
import { JarSection } from './sections/JarSection';
import { Mood } from './sections/Mood';
import { NoteSection } from './sections/NoteSection';
import { SkySection } from './sections/SkySection';
import { StageProvider } from './stage';
import { useActiveSection } from './useActiveSection';
import { WorldModeContext, type WorldMode } from './worldMode';

/** The whole experience: one page, one scroll, with the 3D world behind it. */
export function JourneyPage() {
    return (
        <JourneyProvider>
            <StageProvider>
                <Journey />
            </StageProvider>
        </JourneyProvider>
    );
}

function Journey() {
    const { ui } = useContent();
    const { state, update, saveFailed } = useJourney();
    const [mode, setMode] = useState<WorldMode>(() => (canRender3D() ? '3d' : 'flat'));
    const [root, setRoot] = useState<HTMLDivElement | null>(null);

    const reach = useCallback(
        (id: SectionId) =>
            update((s) => (s.visited.includes(id) ? s : { ...s, visited: [...s.visited, id] })),
        [update],
    );
    const active = useActiveSection(reach);

    useEffect(() => (root ? trackScroll(root) : undefined), [root]);

    return (
        <WorldModeContext.Provider value={mode}>
            <div ref={setRoot} className="relative">
                <Backdrop
                    mode={mode}
                    eventSource={root}
                    onFail={() => setMode('flat')}
                    loadingLabel={ui.loadingWorld}
                />
                <p className="pointer-events-none fixed top-5 left-6 z-30 font-display text-sm font-bold tracking-tight sm:left-10">
                    Something Nothing
                </p>
                <ChapterRail active={active} visited={state.visited} />

                <main id="main" className="relative z-10">
                    <Arrival />
                    <Mood />
                    <JarSection />
                    <SkySection />
                    <GiftSection />
                    <NoteSection />
                    <CeremonySection />
                    <AfterpartySection />
                    <EndingSection />
                </main>

                {saveFailed && (
                    <p
                        role="status"
                        className="fixed bottom-4 left-4 z-30 max-w-xs bg-dusk px-4 py-3 text-xs text-mist max-lg:right-28"
                    >
                        {ui.saveFailed}
                    </p>
                )}
            </div>
        </WorldModeContext.Provider>
    );
}
