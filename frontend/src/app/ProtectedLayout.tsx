import { Outlet } from 'react-router';

import { ContentProvider } from '../content/ContentProvider';

/**
 * Everything after the entry checkpoint. Its route loader (`requireSession`)
 * has already confirmed the session; this layout loads the private content once.
 */
export function ProtectedLayout() {
    return (
        <ContentProvider>
            <Outlet />
        </ContentProvider>
    );
}
