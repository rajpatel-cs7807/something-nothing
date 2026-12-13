import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../test/renderRoute';

describe('routes', () => {
    it('renders the public start page with a single h1 and a skip link', () => {
        renderRoute('/');

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
            'href',
            '#main',
        );
        expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    });

    it('shows the not-found page for unknown paths', () => {
        renderRoute('/definitely-not-a-page');

        expect(screen.getByRole('heading', { level: 1, name: 'Nothing here.' })).toBeVisible();
        expect(screen.getByRole('link', { name: 'Back to the start' })).toHaveAttribute(
            'href',
            '/',
        );
    });
});
