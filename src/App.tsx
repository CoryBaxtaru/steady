import { useState } from 'react';
import { ExerciseInfo } from './components/ExerciseInfo';
import { Icon, type IconName } from './components/Icon';
import { Sheet, ToastHost } from './components/ui';
import { exercise, hasExercise } from './data/exercises';
import { statusOf } from './lib/status';
import { unlockAudio } from './lib/signal';
import { dateKey } from './logic/dates';
import { startWorkout } from './logic/engine';
import { Library } from './screens/Library';
import { Profile } from './screens/Profile';
import { Progress } from './screens/Progress';
import { Setup } from './screens/Setup';
import { Summary } from './screens/Summary';
import { Today } from './screens/Today';
import { Workout } from './screens/Workout';
import { update, useAppState } from './store';

type Tab = 'today' | 'library' | 'progress' | 'profile';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'library', label: 'Library', icon: 'library' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
];

export function App() {
  const state = useAppState();
  const [tab, setTab] = useState<Tab>('today');
  const [inWorkout, setInWorkout] = useState(false);
  const [summaryId, setSummaryId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  if (!state.profile) {
    return (
      <>
        <Setup />
        <ToastHost />
      </>
    );
  }

  const start = () => {
    unlockAudio(); // sound is only allowed after a tap, so unlock it here
    update((s) => startWorkout(s, dateKey(), Date.now()));
    setInWorkout(true);
  };

  const go = (next: Tab) => {
    setTab(next);
    window.scrollTo(0, 0);
  };

  const detail = detailId && hasExercise(detailId) ? exercise(detailId) : null;

  if (summaryId) {
    return (
      <>
        <Summary
          sessionId={summaryId}
          onDone={() => {
            setSummaryId(null);
            go('today');
          }}
        />
        <ToastHost />
      </>
    );
  }

  return (
    <>
      {tab === 'today' && <Today onStart={start} onOpenExercise={setDetailId} />}
      {tab === 'library' && <Library onOpenExercise={setDetailId} />}
      {tab === 'progress' && <Progress />}
      {tab === 'profile' && <Profile />}

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className="tab" aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>

      {inWorkout && state.active && (
        <Workout
          onPause={() => setInWorkout(false)}
          onFinished={(id) => {
            setInWorkout(false);
            setSummaryId(id);
            window.scrollTo(0, 0);
          }}
        />
      )}

      <Sheet open={detail !== null} onClose={() => setDetailId(null)} title={detail?.name ?? ''}>
        {detail && <ExerciseInfo ex={detail} status={statusOf(detail, state)} />}
      </Sheet>

      <ToastHost />
    </>
  );
}
