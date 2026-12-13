import { useLocation } from 'react-router';

import { ContentProvider } from '../content/ContentProvider';
import { ProgressProvider } from './ProgressProvider';
import { RouteTransition } from './RouteTransition';

/**
 * Everything after the entry checkpoint. Its route loader (`requireSession`)
 * has already confirmed the session; this layout loads the private content once
 * and shares it, plus saved progress, across the intro and the main experience.
 */
export function ProtectedLayout() {
    const { pathname } = useLocation();

    return (
        <ContentProvider>
            <ProgressProvider>
                <RouteTransition transitionKey={pathname} />
            </ProgressProvider>
        </ContentProvider>
    );
}
