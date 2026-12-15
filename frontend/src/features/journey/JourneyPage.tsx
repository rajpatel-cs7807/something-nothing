import { useCallback, useEffect, useState } from 'react';

import type { SectionId } from '../../content/ids';
import { useContent } from '../../content/ContentProvider';
import { track } from '../../lib/activity';
import { canRender3D } from '../../lib/device';
import { Backdrop } from './Backdrop';
import { ChapterRail } from './ChapterRail';
import { useJourney } from './JourneyProvider';
import { trackScroll } from './scrollProgress';
import { AfterpartySection } from './sections/AfterpartySection';
import { Arrival } from './sections/Arrival';
import { CeremonySection } from './sections/CeremonySection';
import { EndingSection } from './sections/EndingSection';
import { GiftSection } from './sections/GiftSection';
import { JarSection } from './sections/JarSection';
import { NoteSection } from './sections/NoteSection';
import { SkySection } from './sections/SkySection';
import { StageProvider } from './stage';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useActiveSection } from './useActiveSection';
import { WorldModeContext, type WorldMode } from './worldMode';

/** The whole experience: one page, one scroll, with the 3D world behind it. */
export function JourneyPage() {
    return (
        <StageProvider>
            <Journey />
        </StageProvider>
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

    // For the owner's log: a section counts once she stays on it for a moment.
    const { sections } = useContent();
    useEffect(() => {
        if (!active) return;
        const label = sections.find((section) => section.id === active)?.navLabel ?? active;
        const settled = window.setTimeout(() => track('section', label), 1500);
        return () => window.clearTimeout(settled);
    }, [active, sections]);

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
                <p className="pointer-events-none absolute top-5 left-6 z-30 font-display text-sm font-bold tracking-tight sm:left-10">
                    Something Nothing
                </p>
                <ThemeSwitcher />
                <ChapterRail active={active} visited={state.visited} />

                <main id="main" className="relative z-10">
                    <Arrival />
                    <JarSection />
                    <SkySection />
                    <GiftSection />
                    <NoteSection />
                    <CeremonySection />
                    <AfterpartySection />
                    <EndingSection />
                </main>

                {saveFailed && ui.saveFailed && (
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
