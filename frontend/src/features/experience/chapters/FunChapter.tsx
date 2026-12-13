import { useRef, useState, type KeyboardEvent } from 'react';

import { useContent } from '../../../content/ContentProvider';
import type { ActivityId } from '../../../content/ids';
import { cx } from '../../../lib/cx';
import { ComplimentRoast } from '../activities/ComplimentRoast';
import { FortuneGenerator } from '../activities/FortuneGenerator';
import { PersonalityQuiz } from '../activities/PersonalityQuiz';
import { ThisOrThat } from '../activities/ThisOrThat';
import { VibePicker } from '../activities/VibePicker';
import { WouldYouRather } from '../activities/WouldYouRather';

/** Implementation for each activity id the content file lists. */
const ACTIVITIES: Record<ActivityId, () => React.JSX.Element> = {
    vibe: VibePicker,
    thisOrThat: ThisOrThat,
    wouldYouRather: WouldYouRather,
    quiz: PersonalityQuiz,
    fortune: FortuneGenerator,
    complimentRoast: ComplimentRoast,
};

/**
 * Chapter 3: the Fun Zone. A shelf of games presented as tabs, one game
 * showing at a time.
 *
 * - Keyboard: the arrow keys, Home and End move between tabs (the WAI-ARIA tabs pattern).
 * - Every game stays mounted while hidden, so switching tabs never loses a game in progress.
 * - All games are optional; none blocks progress.
 */
export function FunChapter() {
    const { fun } = useContent();
    const [selected, setSelected] = useState<ActivityId>(fun.activities[0]!.id);
    const tabRefs = useRef(new Map<ActivityId, HTMLButtonElement>());

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const ids = fun.activities.map((activity) => activity.id);
        const index = ids.indexOf(selected);
        const target =
            event.key === 'ArrowRight' || event.key === 'ArrowDown'
                ? ids[(index + 1) % ids.length]
                : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
                  ? ids[(index - 1 + ids.length) % ids.length]
                  : event.key === 'Home'
                    ? ids[0]
                    : event.key === 'End'
                      ? ids[ids.length - 1]
                      : undefined;
        if (!target) return;
        event.preventDefault();
        setSelected(target);
        tabRefs.current.get(target)?.focus();
    };

    return (
        <div>
            <p className="max-w-xl text-lg text-ink-soft">{fun.intro}</p>

            <div
                role="tablist"
                aria-label={fun.shelfLabel}
                className="-mx-6 mt-10 flex snap-x gap-2 overflow-x-auto px-6 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
            >
                {fun.activities.map((activity, i) => {
                    const active = activity.id === selected;
                    return (
                        <button
                            key={activity.id}
                            ref={(element) => {
                                if (element) tabRefs.current.set(activity.id, element);
                                else tabRefs.current.delete(activity.id);
                            }}
                            type="button"
                            role="tab"
                            id={`tab-${activity.id}`}
                            aria-selected={active}
                            aria-controls={`panel-${activity.id}`}
                            tabIndex={active ? 0 : -1}
                            onClick={() => setSelected(activity.id)}
                            onKeyDown={onKeyDown}
                            className={cx(
                                'flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap',
                                'transition-[background-color,border-color,color] duration-200',
                                active
                                    ? 'border-lavender-deep bg-lavender-deep text-ivory'
                                    : 'border-ink/10 bg-ivory/80 text-ink hover:border-lavender-deep/50',
                            )}
                        >
                            <span
                                aria-hidden
                                className={cx(
                                    'font-display text-xs italic',
                                    active ? 'text-ivory/70' : 'text-lavender-deep',
                                )}
                            >
                                {String(i + 1).padStart(2, '0')}
                            </span>
                            {activity.title}
                        </button>
                    );
                })}
            </div>

            {fun.activities.map((activity) => {
                const Activity = ACTIVITIES[activity.id];
                return (
                    <section
                        key={activity.id}
                        role="tabpanel"
                        id={`panel-${activity.id}`}
                        aria-labelledby={`tab-${activity.id}`}
                        hidden={activity.id !== selected}
                        className="mt-6 rounded-[28px] border border-ink/10 bg-ivory/80 p-6 shadow-paper sm:p-10"
                    >
                        <h3 className="font-display text-3xl text-lavender-deep">
                            {activity.title}
                        </h3>
                        <p className="mt-2 text-ink-soft">{activity.description}</p>
                        <div className="mt-8">
                            <Activity />
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
