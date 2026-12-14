import { Outlet } from 'react-router';

import { ContentProvider } from '../content/ContentProvider';
import { JourneyProvider } from '../features/journey/JourneyProvider';
import { VisitTracker } from './VisitTracker';

/**
 * Everything after the entry checkpoint. Its route loader (`requireSession`)
 * has already confirmed the session; this layout loads the private content and
 * her journey once, for both the welcome screens and the journey itself, and
 * logs the visit for the owner.
 */
export function ProtectedLayout() {
    return (
        <ContentProvider>
            <JourneyProvider>
                <VisitTracker />
                <Outlet />
            </JourneyProvider>
        </ContentProvider>
    );
}
