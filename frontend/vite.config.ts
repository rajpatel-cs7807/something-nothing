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
            // The largest chunk is three.js for the welcome scene (~530 kB raw, ~130 kB gzip).
            // It is lazy-loaded and only fetched on capable devices, so allow it,
            // but still warn if anything grows beyond that.
            chunkSizeWarningLimit: 560,
        },
        test: {
            environment: 'jsdom',
            setupFiles: ['./src/test/setup.ts'],
            css: false,
            restoreMocks: true,
        },
    };
});
