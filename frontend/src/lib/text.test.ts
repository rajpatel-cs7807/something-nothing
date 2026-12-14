import { describe, expect, it } from 'vitest';

import { fillTemplate } from './text';

describe('fillTemplate', () => {
    it('fills known placeholders and leaves unknown ones visible', () => {
        expect(fillTemplate('Hi {name}, {mystery}', { name: 'You' })).toBe('Hi You, {mystery}');
    });
});
