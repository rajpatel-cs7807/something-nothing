import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useNavigate } from 'react-router';

import { ApiError, getJson } from '../lib/api';
import { StatusMessage } from '../ui/StatusMessage';
import { publicCopy } from './public';
import { siteContentSchema, type SiteContent } from './schema';

const ContentContext = createContext<SiteContent | null>(null);

type State =
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; content: SiteContent };

/**
 * Loads the private site content once and makes it available to everything below.
 * Children only render once the content is ready, so `useContent()` never has
 * to deal with a loading state.
 */
export function ContentProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<State>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        const controller = new AbortController();

        getJson('/api/content', (data) => siteContentSchema.parse(data), controller.signal)
            .then((content) => setState({ status: 'ready', content }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                // Session expired (e.g. server restart): back to the checkpoint, no scary error.
                if (error instanceof ApiError && error.status === 401) {
                    navigate('/', { replace: true });
                    return;
                }
                console.error('Could not load site content', error);
                setState({ status: 'error' });
            });

        return () => controller.abort();
    }, [attempt, navigate]);

    const retry = useCallback(() => {
        setState({ status: 'loading' });
        setAttempt((n) => n + 1);
    }, []);

    if (state.status === 'loading') {
        return <StatusMessage kind="loading" title={publicCopy.loading} />;
    }

    if (state.status === 'error') {
        return (
            <StatusMessage
                kind="error"
                title={publicCopy.loadError.title}
                body={publicCopy.loadError.body}
                action={{ label: publicCopy.loadError.retry, onClick: retry }}
            />
        );
    }

    return <ContentContext.Provider value={state.content}>{children}</ContentContext.Provider>;
}

/** Access the loaded site content. Must be used inside `<ContentProvider>`. */
// eslint-disable-next-line react-refresh/only-export-components -- hook belongs with its provider
export function useContent(): SiteContent {
    const content = useContext(ContentContext);
    if (!content) {
        throw new Error('useContent() must be used inside <ContentProvider>');
    }
    return content;
}
