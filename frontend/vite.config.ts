/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [react(), tailwindcss()],
        server: {
            // In development the backend runs separately; proxy API calls to it so the
            // browser still sees a single origin (same as production, no CORS needed).
            proxy: {
                '/api': env.VITE_DEV_API_TARGET ?? 'http://localhost:8080',
            },
        },
        build: {
            // Modern browsers only; keeps the output small.
            target: 'es2022',
            // The largest chunk is the 3D world (three.js, react-three-fiber and the drei
            // helpers it uses: ~1 MB raw, ~280 kB gzip). It is lazy-loaded and only fetched
            // on devices that can render it, so allow it, but warn if anything grows past it.
            chunkSizeWarningLimit: 1100,
        },
        test: {
            environment: 'jsdom',
            setupFiles: ['./src/test/setup.ts'],
            css: false,
            restoreMocks: true,
            // The on-disk module cache sometimes reloads the setup file outside a test
            // run ("failed to find the current suite") after files are added; the suite
            // is small, so a cold start costs little.
            fsModuleCache: false,
        },
    };
});
