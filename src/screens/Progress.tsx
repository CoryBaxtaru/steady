import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Rhythm } from '../components/Rhythm';
import { WeighIn } from '../components/WeighIn';
import { WeightChart } from '../components/WeightChart';
import { toast } from '../components/ui';
import { EXERCISES } from '../data/exercises';
import { duration, kg } from '../lib/format';
import { unlockAt } from '../lib/status';
import { dateKey, formatDay } from '../logic/dates';
import { removeWeight } from '../logic/engine';
import { blockedTags } from '../logic/selection';
import { bestStreak, currentStreak } from '../logic/stats';
import { update, useAppState } from '../store';
import { SessionLines } from './Summary';

export function Progress() {
  const state = useAppState();
  const [weighIn, setWeighIn] = useState(false);
  const profile = state.profile!;
  const today = dateKey();

  const streak = currentStreak(state.sessions, today);
  const best = bestStreak(state.sessions);
  const weights = state.weights;
  const first = weights[0];
  const change = first ? profile.weightKg - first.kg : 0;

  const blocked = blockedTags(profile.weightKg, profile.heightCm);
  const locked = EXERCISES.filter((e) => e.tags.some((t) => blocked.includes(t)));
  const goal = locked.length ? Math.max(...locked.map((e) => unlockAt(e, profile))) : undefined;
  const toGo = goal !== undefined ? Math.max(0.1, Math.round((profile.weightKg - goal) * 10) / 10) : 0;

  const history = [...state.sessions].reverse();

  return (
    <main className="screen">
      <header className="stack" style={{ gap: 8 }}>
        <p className="kicker">Progress</p>
        <h1 className="display">{streak > 0 ? `${streak}-day streak` : 'Start your streak'}</h1>
        <p className="muted">
          {streak > 0
            ? 'A workout every day keeps it going. Light days count.'
            : state.sessions.length > 0
              ? 'Train today to start a new streak. Light days count.'
              : 'Your first workout starts it.'}
        </p>
      </header>

      <Rhythm sessions={state.sessions} today={today} />

      <div className="summary-stats">
        <div className="stat">
          <div className="stat-value">{streak}</div>
          <div className="stat-label">current streak</div>
        </div>
        <div className="stat">
          <div className="stat-value">{best}</div>
          <div className="stat-label">best streak</div>
        </div>
        <div className="stat">
          <div className="stat-value">{state.sessions.length}</div>
          <div className="stat-label">workouts</div>
        </div>
      </div>

      <section className="card stack" style={{ gap: 16 }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <p className="kicker">Weight</p>
            <p className="hero-figure" style={{ marginTop: 6 }}>
              {kg(profile.weightKg)}
              <small>kg</small>
            </p>
            <p className="small muted" style={{ marginTop: 6 }}>
              {weights.length < 2
                ? 'Log again on another day to see your trend.'
                : change === 0
                  ? `No change since ${formatDay(first.date)}`
                  : `${change < 0 ? 'Down' : 'Up'} ${kg(Math.abs(change))} kg since ${formatDay(first.date)}`}
            </p>
          </div>
          <button className="btn btn-small" onClick={() => setWeighIn(true)}>
            <Icon name="plus" />
            Weigh in
          </button>
        </div>

        <WeightChart weights={weights} goalKg={goal} />

        {goal !== undefined && (
          <p className="small muted">
            <strong style={{ color: 'var(--chalk)' }}>{kg(toGo)} kg to go</strong> until the first locked exercises open up (at {kg(goal)} kg).
          </p>
        )}

        {weights.length > 0 && (
          <details>
            <summary className="row between" style={{ minHeight: 48 }}>
              <span className="field-label">All weigh-ins ({weights.length})</span>
              <span className="chev">
                <Icon name="down" />
              </span>
            </summary>
            {[...weights].reverse().map((w) => (
              <div className="history-line" key={w.date} style={{ alignItems: 'center' }}>
                <span>{formatDay(w.date, 'long')}</span>
                <span className="row" style={{ gap: 4 }}>
                  <span className="sets">{kg(w.kg)} kg</span>
                  {weights.length > 1 && (
                    <button
                      className="icon-btn"
                      aria-label={`Delete weigh-in of ${formatDay(w.date)}`}
                      onClick={() => {
                        update((s) => removeWeight(s, w.date));
                        toast('Weigh-in deleted');
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  )}
                </span>
              </div>
            ))}
          </details>
        )}
      </section>

      <section>
        <div className="section-head">
          <h2 className="title">History</h2>
          <span className="small muted">
            {history.length} {history.length === 1 ? 'workout' : 'workouts'}
          </span>
        </div>
        {history.length === 0 ? (
          <div className="list empty">Finished workouts show up here with every set you logged.</div>
        ) : (
          <div className="list">
            {history.map((s) => (
              <details key={s.id}>
                <summary className="list-row" style={{ paddingLeft: 16 }}>
                  <span className="grow">
                    <span className="row-name" style={{ display: 'block' }}>
                      {formatDay(s.date, 'long')}
                    </span>
                    <span className="row-meta" style={{ display: 'block' }}>
                      {s.items.length} exercises · {duration(s.completedAt - s.startedAt)}
                    </span>
                  </span>
                  <span className={s.type === 'hard' ? 'chip chip-ember' : 'chip chip-sage'}>{s.type === 'hard' ? 'Hard' : 'Light'}</span>
                  <span className="chev">
                    <Icon name="down" />
                  </span>
                </summary>
                <div className="history-body">
                  <SessionLines session={s} />
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <WeighIn open={weighIn} onClose={() => setWeighIn(false)} current={profile.weightKg} />
    </main>
  );
}
