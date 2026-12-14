import { Outlet } from 'react-router';

import { ContentProvider } from '../content/ContentProvider';
import { JourneyProvider } from '../features/journey/JourneyProvider';

/**
 * Everything after the entry checkpoint. Its route loader (`requireSession`)
 * has already confirmed the session; this layout loads the private content and
 * her journey once, for both the welcome screens and the journey itself.
 */
export function ProtectedLayout() {
    return (
        <ContentProvider>
            <JourneyProvider>
                <Outlet />
            </JourneyProvider>
        </ContentProvider>
    );
}
