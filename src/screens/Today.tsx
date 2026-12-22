import { useState } from 'react';
import { BackupReminder, InstallNotice } from '../components/DataSafety';
import { Icon } from '../components/Icon';
import { Rhythm } from '../components/Rhythm';
import { WeighIn } from '../components/WeighIn';
import { exercise } from '../data/exercises';
import { amount, duration, kg, perLabel, prescription } from '../lib/format';
import { dataAtRisk } from '../lib/platform';
import { dateKey, daysBetween, formatDay } from '../logic/dates';
import { backupDue, dismissNotice } from '../logic/engine';
import { buildItems, dayTypeFor, estimateMinutes } from '../logic/plan';
import { currentStreak } from '../logic/stats';
import { update, useAppState } from '../store';
import type { ItemRole, WorkoutItem } from '../types';

const ROLE_LABEL: Record<ItemRole, string> = {
  warmup: 'Warm-up',
  strength: 'Strength',
  finisher: 'Finisher',
  mobility: 'Stretch',
  walk: 'Walk',
};

function groupByRole(items: WorkoutItem[]) {
  const groups: { role: ItemRole; items: WorkoutItem[] }[] = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (last && last.role === it.role) last.items.push(it);
    else groups.push({ role: it.role, items: [it] });
  }
  return groups;
}

export function Today({ onStart, onOpenExercise }: { onStart: () => void; onOpenExercise: (id: string) => void }) {
  const state = useAppState();
  const [weighIn, setWeighIn] = useState(false);
  const profile = state.profile!;
  const today = dateKey();

  const done = [...state.sessions].reverse().find((s) => s.date === today);
  const type = state.active?.type ?? dayTypeFor(state.sessions, today);
  const items = state.active?.items ?? buildItems(state, type);
  const minutes = estimateMinutes(items, state.settings.restSec);
  const streak = currentStreak(state.sessions, today);
  const lastWeighIn = state.weights[state.weights.length - 1];
  const weighedAgo = lastWeighIn ? daysBetween(lastWeighIn.date, today) : null;
  const tomorrow = type === 'hard' ? 'light' : 'hard';

  return (
    <main className={done ? 'screen' : 'screen has-dock'}>
      <header className="stack" style={{ gap: 8 }}>
        <div className="row between">
          <p className="kicker">{formatDay(today, 'long')}</p>
          <span className={streak > 0 ? 'chip chip-ember' : 'chip'}>
            <Icon name="flame" />
            {streak > 0 ? `${streak}-day streak` : 'No streak yet'}
          </span>
        </div>
        <h1 className="display">{done ? 'Done for today' : type === 'hard' ? 'Hard day' : 'Light day'}</h1>
        <p className="muted">
          {done
            ? `${done.items.length} exercises in ${duration(done.completedAt - done.startedAt)}. Tomorrow is a ${tomorrow} day.`
            : type === 'hard'
              ? `${items.length} exercises · about ${minutes} min · full strength session`
              : `${items.length} exercises · about ${minutes} min · easy sets, stretching and a walk`}
        </p>
      </header>

      <Rhythm sessions={state.sessions} today={today} />

      {dataAtRisk() ? <InstallNotice hasData /> : backupDue(state, today) && <BackupReminder />}

      {state.notices.map((n) => (
        <div key={n.id} className={n.tone === 'good' ? 'notice' : 'notice info'} role="status">
          <Icon name={n.tone === 'good' ? 'up' : 'info'} />
          <div className="grow">
            <div className="notice-title">{n.title}</div>
            <div className="small muted">{n.body}</div>
          </div>
          <button className="icon-btn" aria-label="Dismiss" onClick={() => update((s) => dismissNotice(s, n.id))}>
            <Icon name="x" />
          </button>
        </div>
      ))}

      <section aria-label={done ? 'What you did today' : "Today's exercises"}>
        {done ? (
          <ul className="plan-list">
            {done.items.map((it, i) => {
              const ex = exercise(it.exerciseId);
              return (
                <li key={i}>
                  <button className="plan-row" onClick={() => onOpenExercise(ex.id)}>
                    <span className="name">{ex.name}</span>
                    <span className="amount">{it.sets.map((v) => amount(ex, v)).join(' · ')}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          groupByRole(items).map((g, gi) => (
            <div className="plan-group" key={gi}>
              <p className="kicker" style={{ marginBottom: 8 }}>
                {ROLE_LABEL[g.role]}
              </p>
              <ul className="plan-list">
                {g.items.map((it, i) => {
                  const ex = exercise(it.exerciseId);
                  const per = perLabel(ex);
                  return (
                    <li key={i}>
                      <button className="plan-row" onClick={() => onOpenExercise(ex.id)}>
                        <span className="name">
                          {ex.name}
                          {per && <span className="muted small"> · {per}</span>}
                        </span>
                        <span className="amount">{prescription(ex, it)}</span>
                        <Icon name="right" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      <section className="card row between">
        <div>
          <p className="kicker">Weight</p>
          <p className="hero-figure" style={{ fontSize: 40, marginTop: 6 }}>
            {kg(profile.weightKg)}
            <small>kg</small>
          </p>
          <p className="small muted" style={{ marginTop: 4 }}>
            {weighedAgo === null ? 'Not logged yet' : weighedAgo === 0 ? 'Logged today' : weighedAgo === 1 ? 'Logged yesterday' : `Logged ${weighedAgo} days ago`}
          </p>
        </div>
        <button className="btn" onClick={() => setWeighIn(true)}>
          <Icon name="scale" />
          Weigh in
        </button>
      </section>

      {!done && (
        <div className="dock">
          <button className="btn btn-primary btn-block" onClick={onStart}>
            {state.active ? 'Resume workout' : 'Start workout'}
          </button>
        </div>
      )}

      <WeighIn open={weighIn} onClose={() => setWeighIn(false)} current={profile.weightKg} />
    </main>
  );
}
