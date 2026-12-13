import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CHAPTER_IDS } from '../../../content/ids';
import { saveProgress } from '../../../lib/progress';
import { mockApi, realContent as content } from '../../../test/mockApi';
import { renderRoute } from '../../../test/renderRoute';

const { fun, surprise } = content;
const title = (id: string) => fun.activities.find((a) => a.id === id)!.title;

/** Opens /space with every chapter unlocked and returns a user for interactions. */
async function openSpace() {
    const user = userEvent.setup();
    saveProgress({ completedChapters: [...CHAPTER_IDS] });
    mockApi({ loggedIn: true });
    renderRoute('/space');
    await screen.findByRole('heading', { level: 2, name: content.chapters[0]!.title });
    return user;
}

/** Selects a Fun Zone tab and returns its panel. */
async function openGame(user: ReturnType<typeof userEvent.setup>, id: string) {
    await user.click(screen.getByRole('tab', { name: new RegExp(title(id)) }));
    return within(screen.getByRole('tabpanel', { name: new RegExp(title(id)) }));
}

describe('Fun Zone shelf', () => {
    it('shows one game at a time and moves between tabs with the arrow keys', async () => {
        const user = await openSpace();
        const tabs = screen.getAllByRole('tab');
        expect(tabs).toHaveLength(fun.activities.length);
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(screen.getAllByRole('tabpanel')).toHaveLength(1);

        tabs[0]!.focus();
        await user.keyboard('{ArrowRight}');
        expect(tabs[1]).toHaveFocus();
        expect(tabs[1]).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{End}');
        expect(tabs.at(-1)).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(tabs[0]).toHaveFocus();
    });

    it('keeps a game in progress when switching away and back', async () => {
        const user = await openSpace();
        let game = await openGame(user, 'thisOrThat');
        await user.click(game.getByRole('button', { name: fun.thisOrThat.pairs[0]!.a.label }));

        await openGame(user, 'quiz');
        game = await openGame(user, 'thisOrThat');
        expect(game.getByText(`2 of ${fun.thisOrThat.pairs.length}`)).toBeInTheDocument();
    });
});

describe('This or that', () => {
    it('summarises the picks with a verdict, then replays', async () => {
        const user = await openSpace();
        const game = await openGame(user, 'thisOrThat');

        // Always the cosy option, whichever side it's on.
        for (const pair of fun.thisOrThat.pairs) {
            const cosy = pair.a.lean === 'cosy' ? pair.a : pair.b;
            await user.click(game.getByRole('button', { name: cosy.label }));
        }

        const summary = game.getByRole('heading', { name: fun.thisOrThat.summaryTitle });
        expect(summary).toHaveFocus();
        expect(game.getByText(fun.thisOrThat.verdicts.cosy)).toBeInTheDocument();
        expect(game.getAllByRole('listitem')).toHaveLength(fun.thisOrThat.pairs.length);

        await user.click(game.getByRole('button', { name: fun.thisOrThat.replay }));
        expect(game.getByText(`1 of ${fun.thisOrThat.pairs.length}`)).toBeInTheDocument();
        expect(game.getByRole('button', { name: fun.thisOrThat.pairs[0]!.a.label })).toHaveFocus();
    });
});

describe('Would you rather', () => {
    const { questions } = fun.wouldYouRather;

    it('responds to each choice, allows a change of mind, and can start over', async () => {
        const user = await openSpace();
        const game = await openGame(user, 'wouldYouRather');
        const first = questions[0]!;

        await user.click(game.getByRole('button', { name: first.a.label }));
        expect(game.getByText(first.a.response)).toBeInTheDocument();
        expect(game.getByRole('button', { name: first.a.label })).toHaveAttribute(
            'aria-pressed',
            'true',
        );

        await user.click(game.getByRole('button', { name: first.b.label }));
        expect(game.getByText(first.b.response)).toBeInTheDocument();
        expect(game.queryByText(first.a.response)).not.toBeInTheDocument();

        for (const question of questions) {
            await user.click(game.getByRole('button', { name: question.b.label }));
            await user.click(game.getByRole('button', { name: fun.wouldYouRather.next }));
        }
        expect(game.getByText(fun.wouldYouRather.finished)).toHaveFocus();

        await user.click(game.getByRole('button', { name: fun.wouldYouRather.restart }));
        expect(game.getByRole('button', { name: first.a.label })).toBeInTheDocument();
    });
});

describe('Personality quiz', () => {
    const { quiz } = fun;

    it('says it is just for fun, scores the answers, and can be retaken', async () => {
        const user = await openSpace();
        const game = await openGame(user, 'quiz');
        expect(game.getByText(quiz.disclaimer)).toBeInTheDocument();

        const target = quiz.archetypes[1]!;
        for (const question of quiz.questions) {
            const option = question.options.find((o) => o.archetype === target.id)!;
            await user.click(game.getByRole('button', { name: option.label }));
        }

        expect(game.getByRole('heading', { name: target.title })).toHaveFocus();
        expect(game.getByText(target.description)).toBeInTheDocument();
        expect(game.getByText(quiz.disclaimer)).toBeInTheDocument();

        await user.click(game.getByRole('button', { name: quiz.retake }));
        expect(game.getByRole('heading', { name: quiz.questions[0]!.prompt })).toHaveFocus();
    });

    it('goes back to change the previous answer', async () => {
        const user = await openSpace();
        const game = await openGame(user, 'quiz');
        expect(game.queryByRole('button', { name: quiz.back })).not.toBeInTheDocument();

        await user.click(game.getByRole('button', { name: quiz.questions[0]!.options[0]!.label }));
        expect(game.getByRole('heading', { name: quiz.questions[1]!.prompt })).toBeInTheDocument();

        await user.click(game.getByRole('button', { name: quiz.back }));
        expect(game.getByRole('heading', { name: quiz.questions[0]!.prompt })).toHaveFocus();
    });
});

describe('Fortune department', () => {
    const { fortune } = fun;
    const shownFortune = (game: ReturnType<typeof within>) =>
        fortune.fortunes.find((text) => game.queryByText(text));

    it('deals a different fortune each time', async () => {
        const user = await openSpace();
        const game = await openGame(user, 'fortune');
        expect(game.getByText(fortune.disclaimer)).toBeInTheDocument();

        await user.click(game.getByRole('button', { name: fortune.reveal }));
        const first = shownFortune(game);
        expect(first).toBeDefined();

        await user.click(game.getByRole('button', { name: fortune.another }));
        const second = shownFortune(game);
        expect(second).toBeDefined();
        expect(second).not.toBe(first);
    });

    it('copies the fortune, and says so kindly when copying fails', async () => {
        // After setup: user-event installs its own clipboard stub, which this replaces.
        const user = await openSpace();
        const writeText = vi
            .fn()
            .mockResolvedValueOnce(undefined)
            .mockRejectedValueOnce(new Error());
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        const game = await openGame(user, 'fortune');

        await user.click(game.getByRole('button', { name: fortune.reveal }));
        await user.click(game.getByRole('button', { name: fortune.copy }));
        expect(writeText).toHaveBeenCalledWith(`${shownFortune(game)} ${fortune.shareSuffix}`);
        expect(
            await game.findByRole('button', { name: `✓ ${fortune.copied}` }),
        ).toBeInTheDocument();

        await user.click(game.getByRole('button', { name: fortune.another }));
        await user.click(game.getByRole('button', { name: fortune.copy }));
        expect(await game.findByText(fortune.copyFailed)).toBeInTheDocument();
    });

    it('offers Share only where the browser supports it', async () => {
        const user = await openSpace();
        let game = await openGame(user, 'fortune');
        await user.click(game.getByRole('button', { name: fortune.reveal }));
        expect(game.queryByRole('button', { name: fortune.share })).not.toBeInTheDocument();

        const share = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'share', { value: share, configurable: true });
        // Switch tabs to re-render with the new capability.
        await openGame(user, 'vibe');
        game = await openGame(user, 'fortune');
        await user.click(game.getByRole('button', { name: fortune.share }));
        expect(share).toHaveBeenCalled();
        Reflect.deleteProperty(navigator, 'share');
    });
});

describe('Compliment or gentle roast', () => {
    const game = fun.complimentRoast;

    it('reveals from the chosen mode and keeps each mode separate', async () => {
        const user = await openSpace();
        const panel = await openGame(user, 'complimentRoast');
        expect(panel.getByRole('radio', { name: game.compliment })).toBeChecked();

        await user.click(panel.getByRole('button', { name: game.reveal }));
        const compliment = game.compliments.find((c) => panel.queryByText(c));
        expect(compliment).toBeDefined();
        expect(panel.queryByText(game.roastNote)).not.toBeInTheDocument();

        await user.click(panel.getByRole('radio', { name: game.roast }));
        expect(panel.getByRole('button', { name: game.reveal })).toBeInTheDocument();
        await user.click(panel.getByRole('button', { name: game.reveal }));
        expect(game.roasts.some((r) => panel.queryByText(r))).toBe(true);
        expect(panel.getByText(game.roastNote)).toBeInTheDocument();

        await user.click(panel.getByRole('radio', { name: game.compliment }));
        expect(panel.getByText(compliment!)).toBeInTheDocument();
    });
});

describe('Mystery gift', () => {
    const gift = surprise.mystery;
    const room = () => within(document.getElementById('chapter-surprise')!);

    it('opens once the tag is found, and can be wrapped up again', async () => {
        const user = await openSpace();
        expect(room().queryByRole('button', { name: gift.pull })).not.toBeInTheDocument();

        await user.click(room().getByRole('button', { name: gift.turnLeft }));
        expect(room().getByText(`This side says: ${gift.faces[1]}`)).toBeInTheDocument();
        await user.click(room().getByRole('button', { name: gift.turnLeft }));
        expect(room().getByText(`This side says: ${gift.faces[2]}`)).toBeInTheDocument();

        await user.click(room().getByRole('button', { name: gift.pull }));
        expect(room().getByRole('heading', { name: gift.opened.title })).toHaveFocus();

        await user.click(room().getByRole('button', { name: gift.rewrap }));
        expect(room().queryByRole('heading', { name: gift.opened.title })).not.toBeInTheDocument();
        expect(room().queryByRole('button', { name: gift.pull })).not.toBeInTheDocument();
        expect(room().getByRole('button', { name: gift.turnLeft })).toHaveFocus();
    });

    it('turns with the arrow keys from either turn button', async () => {
        const user = await openSpace();
        room().getByRole('button', { name: gift.turnRight }).focus();

        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(room().getByText(`This side says: ${gift.faces[2]}`)).toBeInTheDocument();
        expect(room().getByRole('button', { name: gift.pull })).toBeInTheDocument();
    });

    it('never dead-ends: hints, then a way to open it anyway', async () => {
        const user = await openSpace();

        await user.click(room().getByRole('button', { name: gift.hint }));
        expect(room().getByText(gift.hints[0]!)).toBeInTheDocument();
        for (let i = 1; i < gift.hints.length; i++) {
            await user.click(room().getByRole('button', { name: gift.moreHint }));
        }
        for (const hint of gift.hints) expect(room().getByText(hint)).toBeInTheDocument();

        await user.click(room().getByRole('button', { name: gift.openAnyway }));
        expect(room().getByRole('heading', { name: gift.opened.title })).toBeInTheDocument();
    });
});
