import { ExerciseImage } from '../components/ExerciseImage';
import { Icon } from '../components/Icon';
import { CHAIN_ORDER, EXERCISES, GROUP_LABEL } from '../data/exercises';
import { JOINT, kg } from '../lib/format';
import { statusOf, unlockAt, type Status } from '../lib/status';
import { blockedTags } from '../logic/selection';
import { useAppState } from '../store';
import type { Group } from '../types';

const GROUPS: Group[] = [...CHAIN_ORDER, 'mobility'];

const GROUP_NOTE: Partial<Record<Group, string>> = {
  triceps: 'An extra for hard days once you do full push-ups.',
  cardio: 'A short finisher at the end of hard days.',
  mobility: 'Warm-ups and light-day stretches. No levels.',
};

function StatusChip({ status }: { status: Status }) {
  if (status.kind === 'open') return null;
  if (status.kind === 'current') return <span className="chip chip-ember">Current</span>;
  if (status.kind === 'done')
    return (
      <span className="chip chip-sage">
        <Icon name="check" />
        Unlocked
      </span>
    );
  if (status.kind === 'locked')
    return (
      <span className="chip chip-line">
        <Icon name="lock" />
        Locked
      </span>
    );
  return <span className="chip chip-line">{status.label}</span>;
}

export function Library({ onOpenExercise }: { onOpenExercise: (id: string) => void }) {
  const state = useAppState();
  const profile = state.profile!;
  const blocked = blockedTags(profile.weightKg, profile.heightCm);
  const lockedByWeight = EXERCISES.filter((e) => e.tags.some((t) => blocked.includes(t)));
  const goal = lockedByWeight.length ? Math.max(...lockedByWeight.map((e) => unlockAt(e, profile))) : null;

  return (
    <main className="screen">
      <header className="stack" style={{ gap: 8 }}>
        <p className="kicker">{EXERCISES.length} exercises</p>
        <h1 className="display">Library</h1>
        <p className="muted">Each chain runs from easiest to hardest. You move up by maxing out your current variation.</p>
      </header>

      {goal !== null && (
        <div className="notice info">
          <Icon name="lock" />
          <div className="grow">
            <div className="notice-title">Joint-friendly mode is on</div>
            <div className="small muted">
              Jumping, hanging, dips and one-leg squats stay locked for now to protect your joints. They start unlocking at {kg(goal)} kg.
            </div>
          </div>
        </div>
      )}

      {GROUPS.map((group) => {
        const list = EXERCISES.filter((e) => e.group === group);
        return (
          <section key={group}>
            <div className="section-head">
              <h2 className="title">{GROUP_LABEL[group]}</h2>
              <span className="small muted">
                {list.length} {list.length === 1 ? 'exercise' : 'exercises'}
              </span>
            </div>
            {GROUP_NOTE[group] && (
              <p className="small muted" style={{ margin: '-6px 0 12px' }}>
                {GROUP_NOTE[group]}
              </p>
            )}
            <div className="list">
              {list.map((ex) => {
                const status = statusOf(ex, state);
                return (
                  <button
                    key={ex.id}
                    className={status.kind === 'locked' ? 'list-row locked' : 'list-row'}
                    onClick={() => onOpenExercise(ex.id)}
                  >
                    <ExerciseImage ex={ex} thumb />
                    <span className="grow">
                      <span className="row-name" style={{ display: 'block' }}>
                        {ex.name}
                      </span>
                      <span className="row-meta" style={{ display: 'block' }}>
                        {ex.level > 0 && `Level ${ex.level} · `}
                        {JOINT[ex.jointLoad]} joint load
                      </span>
                    </span>
                    <StatusChip status={status} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <p className="small muted">
        Photos come from the public-domain Free Exercise DB. Exercises without a photo there are drawn by hand.
      </p>
    </main>
  );
}
