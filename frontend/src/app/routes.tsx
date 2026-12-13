import type { RouteObject } from 'react-router';

import { StartPage } from '../features/start/StartPage';
import { NotFoundPage } from './NotFoundPage';
import { RootLayout } from './RootLayout';

/**
 * All routes in one place. Exported as plain objects so tests can mount them
 * in a memory router.
 *
 * Everything behind the entry screen is lazy-loaded: the first paint only
 * downloads what the entry screen needs.
 */
export const routes: RouteObject[] = [
    {
        element: <RootLayout />,
        children: [
            { path: '/', element: <StartPage /> },
            {
                path: '/space',
                lazy: () =>
                    import('../features/experience/ExperiencePage').then((m) => ({
                        Component: m.ExperiencePage,
                    })),
            },
            { path: '*', element: <NotFoundPage /> },
        ],
    },
];
