import { useEffect, useRef, useState } from 'react';
import { ExerciseImage } from '../components/ExerciseImage';
import { ExerciseInfo } from '../components/ExerciseInfo';
import { Icon } from '../components/Icon';
import { Sheet, Stepper, toast } from '../components/ui';
import { exercise } from '../data/exercises';
import { amount, clock, perLabel, prescription, range, unitWord } from '../lib/format';
import { signal, unlockAudio, useNow, useWakeLock } from '../lib/signal';
import {
  addRest,
  easierOption,
  endRest,
  finishWorkout,
  logSet,
  setFeedback,
  skipExercise,
  swapEasier,
} from '../logic/engine';
import { update, useAppState } from '../store';
import type { ActiveWorkout, Exercise, Feedback, Settings, WorkoutItem } from '../types';

interface Props {
  /** Leave workout mode but keep the workout to resume later. */
  onPause: () => void;
  /** The workout was closed. `sessionId` is null when nothing was logged. */
  onFinished: (sessionId: string | null) => void;
}

export function Workout({ onPause, onFinished }: Props) {
  const state = useAppState();
  const aw = state.active;
  const [sheet, setSheet] = useState<'howto' | 'hard' | 'menu' | null>(null);
  useWakeLock(Boolean(aw));

  if (!aw) return null;

  const finished = aw.index >= aw.items.length;
  const item = finished ? null : aw.items[aw.index];
  const ex = item ? exercise(item.exerciseId) : null;
  const easier = easierOption(state);

  const finish = () => {
    let id: string | null = null;
    update((s) => {
      const out = finishWorkout(s, Date.now());
      id = out.sessionId;
      return out.state;
    });
    onFinished(id);
  };

  const give = (index: number, fb: Feedback) => {
    const current = aw.items[index]?.feedback;
    const next = current === fb ? undefined : fb;
    update((s) => setFeedback(s, index, next));
    if (next === 'hard') toast('Noted. This will be easier next time.');
    if (next === 'easy') toast('Noted. This will be harder next time.');
  };

  const tooHard = () => {
    if (!item) return;
    if (item.feedback !== 'hard' && easier) setSheet('hard');
    else give(aw.index, 'hard');
  };

  return (
    <div className={aw.type === 'light' ? 'workout light-day' : 'workout'}>
      <div className="workout-inner">
        <div className="w-top">
          <div className="w-progress" role="img" aria-label={`Exercise ${Math.min(aw.index + 1, aw.items.length)} of ${aw.items.length}`}>
            {aw.items.map((_, i) => (
              <i key={i} className={i < aw.index ? 'done' : i === aw.index ? 'now' : ''} />
            ))}
          </div>
          <button className="icon-btn" aria-label="Pause or end workout" onClick={() => setSheet('menu')}>
            <Icon name="x" />
          </button>
        </div>

        {item && ex ? (
          <>
            <div className="w-scroll">
              <button className="w-image" onClick={() => setSheet('howto')} aria-label={`How to do ${ex.name}`}>
                <ExerciseImage ex={ex} />
                <span className="chip w-howto">
                  <Icon name="info" />
                  How to
                </span>
              </button>

              <div>
                <h1 className="w-name">{ex.name}</h1>
                <p className="w-target">
                  {item.sets > 1 && `Set ${item.done.length + 1} of ${item.sets} · `}
                  aim for <strong>{range(ex, item.bottom, item.target)}</strong>
                  {ex.unit === 'reps' && ` ${unitWord(ex)}`}
                  {ex.unit !== 'reps' && perLabel(ex) && ` ${perLabel(ex)}`}
                </p>
              </div>

              {item.sets > 1 && (
                <div className="tally" aria-label="Sets">
                  {Array.from({ length: item.sets }, (_, i) => (
                    <span key={i} className={i < item.done.length ? 'done' : i === item.done.length ? 'now' : ''}>
                      {i < item.done.length ? amount(ex, item.done[i]) : i + 1}
                    </span>
                  ))}
                </div>
              )}

              {item.chain && !item.noProgression && (
                <FeedbackButtons light={aw.type === 'light'} value={item.feedback} onHard={tooHard} onEasy={() => give(aw.index, 'easy')} />
              )}
            </div>

            <SetLogger
              key={`${aw.index}-${item.done.length}-${item.exerciseId}`}
              ex={ex}
              item={item}
              settings={state.settings}
              onLog={(value) => {
                unlockAudio();
                update((s) => logSet(s, value, Date.now()));
              }}
            />
          </>
        ) : (
          <WrapUp aw={aw} onFeedback={give} onFinish={finish} />
        )}
      </div>

      {aw.restUntil !== null && <Rest aw={aw} settings={state.settings} onFeedback={give} />}

      <Sheet open={sheet === 'howto' && ex !== null} onClose={() => setSheet(null)} title={ex?.name ?? ''}>
        {ex && <ExerciseInfo ex={ex} />}
      </Sheet>

      <Sheet open={sheet === 'hard'} onClose={() => setSheet(null)} title="Too hard?">
        {easier && ex && (
          <>
            <p className="muted">
              You can switch to an easier variation right now, or finish {ex.name} and get a lower target next time.
            </p>
            <button
              className="btn btn-primary btn-block"
              onClick={() => {
                update(swapEasier);
                setSheet(null);
                toast(`Switched to ${easier.name}`);
              }}
            >
              Switch to {easier.name}
            </button>
            <button
              className="btn btn-block"
              onClick={() => {
                give(aw.index, 'hard');
                setSheet(null);
              }}
            >
              Keep going, easier next time
            </button>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === 'menu'} onClose={() => setSheet(null)} title="Pause or stop?">
        <button className="btn btn-primary btn-block" onClick={() => setSheet(null)}>
          Keep going
        </button>
        {item && (
          <button
            className="btn btn-block"
            onClick={() => {
              update(skipExercise);
              setSheet(null);
            }}
          >
            <Icon name="skip" />
            Skip this exercise
          </button>
        )}
        <button className="btn btn-block" onClick={onPause}>
          Pause, finish later today
        </button>
        <button className="btn btn-block btn-danger" onClick={finish}>
          End workout now
        </button>
        <p className="small muted">Ending now saves the sets you have logged so far.</p>
      </Sheet>
    </div>
  );
}

function FeedbackButtons({
  light,
  value,
  onHard,
  onEasy,
}: {
  light: boolean;
  value: Feedback | undefined;
  onHard: () => void;
  onEasy: () => void;
}) {
  // Light days are meant to feel easy, so only "Too hard" is offered there.
  return (
    <div className={light ? 'feedback single' : 'feedback'}>
      <button className="btn is-rust" aria-pressed={value === 'hard'} onClick={onHard}>
        <Icon name="back" />
        Too hard
      </button>
      {!light && (
        <button className="btn" aria-pressed={value === 'easy'} onClick={onEasy}>
          <Icon name="up" />
          Too easy
        </button>
      )}
    </div>
  );
}

/** The bottom dock: count reps with the big buttons, or time a hold, then log the set. */
function SetLogger({
  ex,
  item,
  settings,
  onLog,
}: {
  ex: Exercise;
  item: WorkoutItem;
  settings: Settings;
  onLog: (value: number) => void;
}) {
  const [value, setValue] = useState(item.target);
  const [holdStart, setHoldStart] = useState<number | null>(null);
  const [side, setSide] = useState(1);
  const beeped = useRef(false);
  const t = useNow(holdStart !== null, 200);
  const elapsed = holdStart !== null ? Math.max(0, Math.floor((t - holdStart) / 1000)) : 0;
  const twoSides = ex.unit === 'seconds' && ex.per === 'side';

  useEffect(() => {
    if (holdStart === null || beeped.current || elapsed < item.target) return;
    signal('holdDone', settings);
    if (twoSides && side === 1) {
      // First side done: restart the clock for the other side.
      setSide(2);
      setHoldStart(Date.now());
    } else {
      beeped.current = true;
    }
  }, [elapsed, holdStart, item.target, settings, side, twoSides]);

  const label = item.sets > 1 ? `Log set ${item.done.length + 1}` : ex.unit === 'minutes' ? 'Log walk' : 'Done';

  if (holdStart !== null) {
    return (
      <div className="w-dock">
        <div className="hold" aria-live="off">
          <div className={elapsed >= item.target ? 'hold-time reached' : 'hold-time'}>{clock(elapsed)}</div>
          <span className="stepper-unit">
            {twoSides ? `side ${side} of 2 · ` : ''}target {item.target} s
          </span>
        </div>
        <button
          className="btn btn-primary btn-block"
          onClick={() => {
            setHoldStart(null);
            // A stray tap that stops within 3 seconds cancels instead of logging.
            if (elapsed >= 3 || side === 2) onLog(side === 2 && elapsed < 3 ? item.target : elapsed);
          }}
        >
          <Icon name="stop" />
          Stop and log
        </button>
      </div>
    );
  }

  return (
    <div className="w-dock">
      <Stepper
        value={value}
        onChange={setValue}
        step={ex.unit === 'reps' ? 1 : 5}
        unit={unitWord(ex)}
      />
      <div className="dock-actions">
        {ex.unit === 'seconds' && (
          <button
            className="btn"
            style={{ minHeight: 68 }}
            onClick={() => {
              unlockAudio();
              beeped.current = false;
              setSide(1);
              setHoldStart(Date.now());
            }}
          >
            <Icon name="play" />
            Timer
          </button>
        )}
        <button className="btn btn-primary" onClick={() => onLog(value)}>
          {label}
        </button>
      </div>
    </div>
  );
}

/** Full-screen rest countdown between sets. Beeps and vibrates when it reaches zero. */
function Rest({ aw, settings, onFeedback }: { aw: ActiveWorkout; settings: Settings; onFeedback: (index: number, fb: Feedback) => void }) {
  const t = useNow(true, 200);
  const until = aw.restUntil ?? 0;
  const left = Math.max(0, Math.ceil((until - t) / 1000));
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current || t < until) return;
    fired.current = true;
    signal('restDone', settings);
    update(endRest);
  }, [t, until, settings]);

  const next = aw.items[aw.index];
  const nextEx = exercise(next.exerciseId);
  const sameExercise = next.done.length > 0;
  const prevIndex = aw.index - 1;
  const prev = sameExercise ? null : aw.items[prevIndex];
  const askFeedback = prev && prev.chain && !prev.noProgression && !prev.skipped;

  const R = 54;
  const C = 2 * Math.PI * R;
  const share = aw.restTotalSec > 0 ? Math.min(1, Math.max(0, (until - t) / (aw.restTotalSec * 1000))) : 0;

  return (
    <div className="rest" role="dialog" aria-label="Rest timer">
      <div className="rest-inner">
        <p className="kicker" style={{ textAlign: 'center' }}>
          Rest
        </p>
        <div className="rest-center">
          <div className="rest-ring">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="track" cx="60" cy="60" r={R} />
              <circle className="left" cx="60" cy="60" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - share)} />
            </svg>
            <div className="rest-time" role="timer">
              {left >= 60 ? clock(left) : left}
            </div>
          </div>
        </div>

        {askFeedback && prev && (
          <div className="stack">
            <p className="small muted" style={{ textAlign: 'center' }}>
              How was {exercise(prev.exerciseId).name}?
            </p>
            <FeedbackButtons
              light={aw.type === 'light'}
              value={prev.feedback}
              onHard={() => onFeedback(prevIndex, 'hard')}
              onEasy={() => onFeedback(prevIndex, 'easy')}
            />
          </div>
        )}

        <div className="next-up">
          <ExerciseImage ex={nextEx} thumb />
          <div className="grow">
            <p className="kicker">Next</p>
            <p className="row-name">
              {sameExercise ? `Set ${next.done.length + 1} of ${next.sets}` : nextEx.name}
            </p>
            <p className="row-meta">{sameExercise ? nextEx.name : prescription(nextEx, next)}</p>
          </div>
        </div>

        <div className="dock-actions">
          <button className="btn" style={{ minHeight: 68 }} onClick={() => update((s) => addRest(s, 15))}>
            +15 s
          </button>
          <button className="btn btn-primary" onClick={() => update(endRest)}>
            Skip rest
          </button>
        </div>
      </div>
    </div>
  );
}

/** Shown after the last set: last chance for feedback, then finish. */
function WrapUp({ aw, onFeedback, onFinish }: { aw: ActiveWorkout; onFeedback: (index: number, fb: Feedback) => void; onFinish: () => void }) {
  const lastIndex = aw.items.length - 1;
  const last = aw.items[lastIndex];
  const ask = last && last.chain && !last.noProgression && !last.skipped && last.done.length > 0;
  const sets = aw.items.reduce((n, it) => n + it.done.length, 0);

  return (
    <>
      <div className="w-scroll" style={{ justifyContent: 'center', gap: 24 }}>
        <div className="stack">
          <p className="kicker">Last one done</p>
          <h1 className="display">That's the whole workout</h1>
          <p className="muted">
            {sets} {sets === 1 ? 'set' : 'sets'} logged. Tap finish to save it.
          </p>
        </div>
        {ask && (
          <div className="stack">
            <p className="small muted">How was {exercise(last.exerciseId).name}?</p>
            <FeedbackButtons
              light={aw.type === 'light'}
              value={last.feedback}
              onHard={() => onFeedback(lastIndex, 'hard')}
              onEasy={() => onFeedback(lastIndex, 'easy')}
            />
          </div>
        )}
      </div>
      <div className="w-dock">
        <button className="btn btn-primary btn-block" onClick={onFinish}>
          Finish workout
        </button>
      </div>
    </>
  );
}
