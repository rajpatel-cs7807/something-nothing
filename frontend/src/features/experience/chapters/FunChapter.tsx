import { useContent } from '../../../content/ContentProvider';
import type { ActivityId } from '../../../content/ids';
import { VibePicker } from '../activities/VibePicker';

/** Implementation for each activity id the content file may list. */
const ACTIVITIES: Record<ActivityId, () => React.JSX.Element> = {
    vibe: VibePicker,
};

/**
 * Chapter 3: the Fun Zone. Renders each activity listed in the content file,
 * in order, as its own card. All optional; none blocks progress.
 */
export function FunChapter() {
    const { fun } = useContent();

    return (
        <div>
            <p className="max-w-xl text-lg text-ink-soft">{fun.intro}</p>
            <div className="mt-10 grid gap-8">
                {fun.activities.map((activity) => {
                    const Activity = ACTIVITIES[activity.id];
                    return (
                        <section
                            key={activity.id}
                            aria-labelledby={`activity-${activity.id}`}
                            className="rounded-[28px] border border-ink/10 bg-ivory/80 p-6 shadow-paper sm:p-10"
                        >
                            <h3
                                id={`activity-${activity.id}`}
                                className="font-display text-3xl text-lavender-deep"
                            >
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
        </div>
    );
}
