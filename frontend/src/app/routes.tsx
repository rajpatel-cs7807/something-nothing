import type { RouteObject } from 'react-router';

import { redirectIfLoggedIn, requireSession } from '../features/auth/session';
import { LoginPage } from '../features/login/LoginPage';
import { NotFoundPage } from './NotFoundPage';
import { RootLayout } from './RootLayout';

/**
 * All routes in one place. Exported as plain objects so tests can mount them
 * in a memory router.
 *
 * - `/`              entry checkpoint (public)
 * - `/hello`         disclaimer        ┐
 * - `/hello/welcome` welcome animation ├ require a session (checked by the backend)
 * - `/space`         main experience   │
 * - `/finale`        challenge, certificate, voice note ┘
 *
 * Everything behind the checkpoint is lazy-loaded, so the first visit only
 * downloads the entry screen.
 */
export const routes: RouteObject[] = [
    {
        id: 'root',
        element: <RootLayout />,
        children: [
            { id: 'login', path: '/', loader: redirectIfLoggedIn, element: <LoginPage /> },
            {
                id: 'private',
                loader: requireSession,
                lazy: () =>
                    import('./ProtectedLayout').then((m) => ({ Component: m.ProtectedLayout })),
                children: [
                    {
                        path: '/hello',
                        lazy: () =>
                            import('../features/intro/DisclaimerPage').then((m) => ({
                                Component: m.DisclaimerPage,
                            })),
                    },
                    {
                        path: '/hello/welcome',
                        lazy: () =>
                            import('../features/intro/WelcomePage').then((m) => ({
                                Component: m.WelcomePage,
                            })),
                    },
                    {
                        path: '/space',
                        lazy: () =>
                            import('../features/experience/ExperiencePage').then((m) => ({
                                Component: m.ExperiencePage,
                            })),
                    },
                    {
                        path: '/finale',
                        lazy: () =>
                            import('../features/finale/FinalePage').then((m) => ({
                                Component: m.FinalePage,
                            })),
                    },
                ],
            },
            { id: 'not-found', path: '*', element: <NotFoundPage /> },
        ],
    },
];
