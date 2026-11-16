import { config } from '../config';
import { exercise } from '../data/exercises';
import type { ChainState, DayType, Exercise, ProgressEvent, WorkoutItem } from '../types';
import { nextUp, prevDown, type Ctx } from './selection';

/** The lowest target an exercise can drop to. */
export function minTarget(ex: Exercise): number {
  return Math.max(1, ex.step);
}

/** Bottom of the range shown to the user: target 10 with step 2 reads "8-10". */
export function rangeBottom(ex: Exercise, target: number): number {
  return Math.max(Math.ceil(ex.step / 2), target - ex.step);
}

/** Reduced target for light days. */
export function lightTarget(ex: Exercise, target: number): number {
  const t = target * config.workout.lightTargetRatio;
  if (ex.unit === 'seconds') return Math.max(5, Math.round(t / 5) * 5);
  return Math.max(1, Math.round(t));
}

/**
 * success  all sets reached the top of the range
 * easy     "Too easy" was pressed
 * fail     clear miss, or "Too hard" was pressed
 * regress  "Too hard" AND a clear miss: go back a variation straight away
 * hold     anything in between: nothing changes
 */
export type Outcome = 'success' | 'easy' | 'fail' | 'regress' | 'hold';

export function evaluate(item: WorkoutItem, dayType: DayType): Outcome {
  const total = item.done.reduce((a, b) => a + b, 0);
  const complete = item.done.length >= item.sets;
  const short = total < config.progression.missRatio * item.bottom * item.sets;

  // Light days are easy on purpose: only an explicit "Too hard" counts.
  if (dayType === 'light') return item.feedback === 'hard' ? 'fail' : 'hold';

  if (item.feedback === 'easy') return 'easy';
  if (item.feedback === 'hard') return short ? 'regress' : 'fail';
  if (complete && short) return 'fail';
  if (complete && item.done.every((v) => v >= item.target)) return 'success';
  return 'hold';
}

export interface Applied {
  state: ChainState;
  events: ProgressEvent[];
}

const reset = { successStreak: 0, failStreak: 0 };

/** Move up: more reps first, then the next variation once the cap is reached. */
function promote(cs: ChainState, ex: Exercise, ctx: Ctx, reached: number): Applied {
  const next = nextUp(ex, ctx);
  if (next && (cs.target >= ex.cap || reached >= ex.cap)) {
    return {
      state: { exerciseId: next.id, target: next.start, ...reset },
      events: [{ kind: 'unlock', exerciseId: next.id, fromId: ex.id }],
    };
  }
  // With nothing harder available, reps may keep growing past the cap.
  const ceiling = next ? ex.cap : ex.cap * config.progression.maxOverCap;
  const to = Math.min(ceiling, Math.max(cs.target + ex.step, reached));
  return {
    state: { ...cs, target: to, ...reset },
    events: to !== cs.target ? [{ kind: 'reps', exerciseId: ex.id, from: cs.target, to }] : [],
  };
}

/** Move down: back one variation, or fewer reps if this is already the easiest. */
export function regress(cs: ChainState, ctx: Ctx): Applied {
  const ex = exercise(cs.exerciseId);
  const prev = prevDown(ex, ctx);
  if (prev) {
    return {
      state: { exerciseId: prev.id, target: Math.max(prev.start, prev.cap - prev.step), ...reset },
      events: [{ kind: 'back', exerciseId: prev.id, fromId: ex.id }],
    };
  }
  const to = Math.max(minTarget(ex), cs.target - ex.step);
  return {
    state: { ...cs, target: to, ...reset },
    events: to !== cs.target ? [{ kind: 'easier', exerciseId: ex.id, from: cs.target, to }] : [],
  };
}

export function applyOutcome(cs: ChainState, outcome: Outcome, done: number[], ctx: Ctx): Applied {
  const ex = exercise(cs.exerciseId);
  const rules = config.progression;

  switch (outcome) {
    case 'hold':
      return { state: { ...cs, ...reset }, events: [] };

    case 'success': {
      const streak = cs.successStreak + 1;
      if (streak < rules.sessionsToProgress) {
        return { state: { ...cs, successStreak: streak, failStreak: 0 }, events: [] };
      }
      return promote(cs, ex, ctx, 0);
    }

    case 'easy':
      // If you did far more than asked, jump straight to what you actually did.
      return promote(cs, ex, ctx, done.length ? Math.min(...done) : 0);

    case 'fail': {
      const fails = cs.failStreak + 1;
      if (fails >= rules.failsToRegress) return regress(cs, ctx);
      const to = Math.max(minTarget(ex), cs.target - ex.step);
      return {
        state: { ...cs, target: to, successStreak: 0, failStreak: fails },
        events: to !== cs.target ? [{ kind: 'easier', exerciseId: ex.id, from: cs.target, to }] : [],
      };
    }

    case 'regress':
      return regress(cs, ctx);
  }
}
