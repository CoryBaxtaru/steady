import { Icon } from '../components/Icon';
import { exercise } from '../data/exercises';
import { amount, duration } from '../lib/format';
import { dateKey, formatDay } from '../logic/dates';
import { currentStreak } from '../logic/stats';
import { useAppState } from '../store';
import type { ProgressEvent, Session } from '../types';

export function eventText(e: ProgressEvent): { tone: 'good' | 'down'; title: string; body: string } {
  const ex = exercise(e.exerciseId);
  switch (e.kind) {
    case 'unlock':
      return {
        tone: 'good',
        title: `New exercise unlocked: ${ex.name}`,
        body: e.fromId ? `It replaces ${exercise(e.fromId).name} on your next hard day.` : 'It joins your hard days from now on.',
      };
    case 'reps':
      return { tone: 'good', title: `${ex.name}: target raised`, body: `From ${amount(ex, e.from)} to ${amount(ex, e.to)} per set.` };
    case 'easier':
      return { tone: 'down', title: `${ex.name}: target lowered`, body: `From ${amount(ex, e.from)} to ${amount(ex, e.to)} per set, so you can build back up.` };
    case 'back':
      return { tone: 'down', title: `Back to ${ex.name}`, body: `${exercise(e.fromId).name} was too much for now. You will get back to it.` };
  }
}

export function SessionLines({ session }: { session: Session }) {
  return (
    <>
      {session.items.map((it, i) => {
        const ex = exercise(it.exerciseId);
        return (
          <div className="history-line" key={i}>
            <span>
              {ex.name}
              {it.feedback && <span className="muted"> · {it.feedback === 'hard' ? 'too hard' : 'too easy'}</span>}
            </span>
            <span className="sets">{it.sets.map((v) => amount(ex, v)).join(' · ')}</span>
          </div>
        );
      })}
    </>
  );
}

/** The screen right after finishing: what you did, and what changed because of it. */
export function Summary({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const state = useAppState();
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) return null;

  const sets = session.items.reduce((n, it) => n + it.sets.length, 0);
  const streak = currentStreak(state.sessions, dateKey());

  return (
    <main className="screen has-dock" style={{ paddingBottom: 'calc(var(--safe-b) + 116px)' }}>
      <header className="stack" style={{ gap: 8 }}>
        <p className="kicker">
          {formatDay(session.date, 'long')} · {session.type} day
        </p>
        <h1 className="display">Workout done</h1>
      </header>

      <div className="summary-stats">
        <div className="stat">
          <div className="stat-value">{duration(session.completedAt - session.startedAt).replace(' min', '')}</div>
          <div className="stat-label">minutes</div>
        </div>
        <div className="stat">
          <div className="stat-value">{sets}</div>
          <div className="stat-label">sets</div>
        </div>
        <div className="stat">
          <div className="stat-value">{streak}</div>
          <div className="stat-label">day streak</div>
        </div>
      </div>

      {session.events.length > 0 && (
        <section className="stack">
          <p className="kicker">What changes next time</p>
          {session.events.map((e, i) => {
            const t = eventText(e);
            return (
              <div key={i} className={t.tone === 'good' ? 'event good' : 'event down'}>
                <Icon name={t.tone === 'good' ? 'up' : 'back'} />
                <div className="grow">
                  <div className="notice-title">{t.title}</div>
                  <div className="small muted">{t.body}</div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section>
        <p className="kicker" style={{ marginBottom: 4 }}>
          What you did
        </p>
        <SessionLines session={session} />
      </section>

      <div className="dock" style={{ bottom: 0, paddingBottom: 'calc(var(--safe-b) + 16px)' }}>
        <button className="btn btn-primary btn-block" onClick={onDone}>
          Done
        </button>
      </div>
    </main>
  );
}
