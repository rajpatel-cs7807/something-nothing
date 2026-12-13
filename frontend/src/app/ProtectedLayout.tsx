import { useLocation } from 'react-router';

import { ContentProvider } from '../content/ContentProvider';
import { RouteTransition } from './RouteTransition';

/**
 * Everything after the entry checkpoint. Its route loader (`requireSession`)
 * has already confirmed the session; this layout loads the private content once
 * and shares it across the intro and the main experience.
 */
export function ProtectedLayout() {
    const { pathname } = useLocation();

    return (
        <ContentProvider>
            <RouteTransition transitionKey={pathname} />
        </ContentProvider>
    );
}
