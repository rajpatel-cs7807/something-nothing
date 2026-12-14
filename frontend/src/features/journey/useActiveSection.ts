import { useEffect, useState } from 'react';

import { SECTION_IDS, type SectionId } from '../../content/ids';

/**
 * The section crossing the middle of the screen. Calls `onReach` the first time
 * each one gets there, which is how the journey records where she has been.
 */
export function useActiveSection(onReach: (id: SectionId) => void): SectionId {
    const [active, setActive] = useState<SectionId>(SECTION_IDS[0]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const id = entry.target.id as SectionId;
                    setActive(id);
                    onReach(id);
                }
            },
            { rootMargin: '-50% 0px -50% 0px' },
        );
        for (const id of SECTION_IDS) {
            const element = document.getElementById(id);
            if (element) observer.observe(element);
        }
        return () => observer.disconnect();
    }, [onReach]);

    return active;
}
