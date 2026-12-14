import { redirect, type RouteObject } from 'react-router';

import { redirectIfLoggedIn, requireSession } from '../features/auth/session';
import { LoginPage } from '../features/login/LoginPage';
import { NotFoundPage } from './NotFoundPage';
import { RootLayout } from './RootLayout';

/**
 * All routes in one place. Exported as plain objects so tests can mount them
 * in a memory router.
 *
 * - `/`        entry checkpoint (public)
 * - `/welcome` a short disclaimer, then she picks the look (requires a session)
 * - `/journey` the whole experience, one scrolling page (requires a session)
 * - `/admin`   owner only (separate login, never linked)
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
                        path: '/welcome',
                        lazy: () =>
                            import('../features/welcome/WelcomePage').then((m) => ({
                                Component: m.WelcomePage,
                            })),
                    },
                    {
                        path: '/journey',
                        lazy: () =>
                            import('../features/journey/JourneyPage').then((m) => ({
                                Component: m.JourneyPage,
                            })),
                    },
                ],
            },
            // Addresses from the first version of the site, so old links still work.
            ...['/hello', '/hello/welcome', '/space', '/finale'].map((path) => ({
                path,
                loader: () => redirect('/journey'),
            })),
            {
                // The owner's voice-note review. Not linked from anywhere; it checks its
                // own (separate) session, so it sits outside the visitor's guard.
                id: 'admin',
                path: '/admin',
                lazy: () =>
                    import('../features/admin/AdminPage').then((m) => ({ Component: m.AdminPage })),
            },
            { id: 'not-found', path: '*', element: <NotFoundPage /> },
        ],
    },
];
