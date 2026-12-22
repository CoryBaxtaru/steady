import { describe, expect, it } from 'vitest';
import { EXERCISES, chainOf, exercise } from '../data/exercises';
import { ILLUSTRATIONS } from '../data/illustrations';
import type { AppState, ChainState, Profile, Session, WorkoutItem } from '../types';
import {
  backupDue,
  completeSetup,
  ctxOf,
  finishWorkout,
  initialState,
  logSet,
  logWeight,
  markBackup,
  setFeedback,
  startWorkout,
  swapEasier,
  updateProfile,
} from './engine';
import { buildItems, dayTypeFor } from './plan';
import { applyOutcome, evaluate } from './progression';
import { blockedTags, lockReason, nextUp } from './selection';
import { bestStreak, currentStreak } from './stats';

const heavy: Profile = {
  weightKg: 130,
  heightCm: 180,
  age: 35,
  equipment: ['chair'],
  test: { pushUps: 5, pushUpVariation: 'wall', squats: 8, plankSec: 10 },
};
const light: Profile = { ...heavy, weightKg: 85, equipment: ['chair', 'bar', 'bands'] };

const setup = (p: Profile, today = '2026-01-05') => completeSetup(initialState(), p, today);
const cs = (exerciseId: string, target: number, extra: Partial<ChainState> = {}): ChainState => ({
  exerciseId,
  target,
  successStreak: 0,
  failStreak: 0,
  ...extra,
});
const item = (exerciseId: string, target: number, done: number[], extra: Partial<WorkoutItem> = {}): WorkoutItem => ({
  exerciseId,
  chain: 'push',
  role: 'strength',
  sets: 3,
  target,
  bottom: target - exercise(exerciseId).step,
  done,
  ...extra,
});

/** Run a full workout, logging `reps(item)` for every set. */
function runWorkout(state: AppState, date: string, reps: (it: WorkoutItem) => number): AppState {
  let s = startWorkout(state, date, 1000);
  while (s.active && s.active.index < s.active.items.length) {
    s = logSet(s, reps(s.active.items[s.active.index]), 2000);
  }
  return finishWorkout(s, 3000).state;
}

describe('exercise library', () => {
  it('gives every exercise a photo or a drawing that exists', () => {
    for (const e of EXERCISES) {
      expect(Boolean(e.photo) || Boolean(e.drawing), e.id).toBe(true);
      if (e.drawing) expect(ILLUSTRATIONS[e.drawing], e.id).toBeDefined();
      expect(e.steps.length, e.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps the progression chains in the planned order', () => {
    expect(chainOf('push').map((e) => e.id)).toEqual([
      'wall-push-up',
      'incline-push-up',
      'knee-push-up',
      'push-up',
      'decline-push-up',
    ]);
    expect(chainOf('legs').map((e) => e.id).slice(0, 5)).toEqual([
      'chair-squat',
      'box-squat',
      'bodyweight-squat',
      'split-squat',
      'lunge',
    ]);
    expect(chainOf('core').map((e) => e.id)).toEqual(['dead-bug', 'knee-plank', 'plank', 'plank-shoulder-taps']);
  });
});

describe('weight-aware selection', () => {
  it('blocks high-impact and hanging moves over 120 kg or BMI 35', () => {
    expect(blockedTags(130, 180)).toContain('highImpact');
    expect(blockedTags(119, 180)).toContain('hanging'); // 119 kg at 180 cm is BMI 36.7
    expect(blockedTags(121, 200)).toContain('pistol'); // BMI 30 but over 120 kg
    expect(blockedTags(110, 180)).toEqual([]);
  });

  it('never offers the restricted exercises to a heavy user', () => {
    const state = setup({ ...heavy, equipment: ['chair', 'bar', 'bands'] });
    const ctx = ctxOf(state.profile!, state.chains);
    const banned = ['pull-up', 'chin-up', 'chair-dips', 'burpees', 'jump-squats', 'jumping-jacks', 'pistol-squat'];
    for (const id of banned) expect(lockReason(exercise(id), ctx), id).toBe('weight');
    // Even after maxing out the hardest allowed cardio move, nothing high-impact appears.
    expect(nextUp(exercise('step-ups'), ctx)).toBeNull();
  });

  it('explains other locks', () => {
    const state = setup({ ...light, equipment: ['chair'] });
    const ctx = ctxOf(state.profile!, state.chains);
    expect(lockReason(exercise('pull-up'), ctx)).toBe('equipment');
    expect(lockReason(exercise('chair-dips'), ctx)).toBe('prereq');
    expect(lockReason(exercise('wall-push-up'), ctx)).toBeNull();
  });
});

describe('starting point', () => {
  it('places a heavy beginner on the easiest joint-friendly variations', () => {
    const { chains } = setup(heavy);
    expect(chains.push).toMatchObject({ exerciseId: 'wall-push-up', target: 4 });
    expect(chains.legs?.exerciseId).toBe('box-squat');
    expect(chains.core?.exerciseId).toBe('dead-bug');
    expect(chains.pull?.exerciseId).toBe('wall-angels');
    expect(chains.cardio?.exerciseId).toBe('march-in-place');
    expect(chains.triceps).toBeUndefined();
  });

  it('skips variations that need missing equipment', () => {
    const { chains } = setup({ ...heavy, equipment: [] });
    expect(chains.legs?.exerciseId).toBe('bodyweight-squat');
  });

  it('starts stronger users higher', () => {
    const { chains } = setup({ ...light, test: { pushUps: 10, pushUpVariation: 'full', squats: 20, plankSec: 40 } });
    expect(chains.push).toMatchObject({ exerciseId: 'push-up', target: 7 });
    expect(chains.legs).toMatchObject({ exerciseId: 'bodyweight-squat', target: 14 });
    expect(chains.core).toMatchObject({ exerciseId: 'plank', target: 30 });
    expect(chains.triceps?.exerciseId).toBe('chair-dips');
  });
});

describe('auto-progression', () => {
  const ctx = ctxOf(heavy, {});

  it('raises reps after two top-of-range sessions in a row', () => {
    const it1 = item('wall-push-up', 10, [10, 10, 10]);
    expect(evaluate(it1, 'hard')).toBe('success');
    const first = applyOutcome(cs('wall-push-up', 10), 'success', it1.done, ctx);
    expect(first.state).toMatchObject({ target: 10, successStreak: 1 });
    const second = applyOutcome(first.state, 'success', it1.done, ctx);
    expect(second.state).toMatchObject({ target: 12, successStreak: 0 });
    expect(second.events).toEqual([{ kind: 'reps', exerciseId: 'wall-push-up', from: 10, to: 12 }]);
  });

  it('breaks the streak when a session is only in range', () => {
    expect(evaluate(item('wall-push-up', 10, [10, 9, 8]), 'hard')).toBe('hold');
    const held = applyOutcome(cs('wall-push-up', 10, { successStreak: 1 }), 'hold', [], ctx);
    expect(held.state.successStreak).toBe(0);
  });

  it('unlocks the next variation at the cap', () => {
    const r = applyOutcome(cs('wall-push-up', 20, { successStreak: 1 }), 'success', [20, 20, 20], ctx);
    expect(r.state).toMatchObject({ exerciseId: 'incline-push-up', target: 8 });
    expect(r.events[0]).toMatchObject({ kind: 'unlock', exerciseId: 'incline-push-up' });
  });

  it('skips variations the user cannot do when unlocking', () => {
    const noChair = ctxOf({ ...heavy, equipment: [] }, {});
    const r = applyOutcome(cs('wall-push-up', 20, { successStreak: 1 }), 'success', [20, 20, 20], noChair);
    expect(r.state.exerciseId).toBe('knee-push-up');
  });

  it('lowers the target on a clear miss, then goes back a variation', () => {
    const missed = item('knee-push-up', 10, [4, 3, 3]);
    expect(evaluate(missed, 'hard')).toBe('fail');
    const first = applyOutcome(cs('knee-push-up', 10), 'fail', missed.done, ctx);
    expect(first.state).toMatchObject({ exerciseId: 'knee-push-up', target: 8, failStreak: 1 });
    const second = applyOutcome(first.state, 'fail', missed.done, ctx);
    expect(second.state.exerciseId).toBe('incline-push-up');
    expect(second.events[0]).toMatchObject({ kind: 'back', fromId: 'knee-push-up' });
  });

  it('treats "Too hard" as a miss, and goes back at once if the reps agree', () => {
    expect(evaluate(item('knee-push-up', 10, [9, 9, 8], { feedback: 'hard' }), 'hard')).toBe('fail');
    expect(evaluate(item('knee-push-up', 10, [3, 2, 1], { feedback: 'hard' }), 'hard')).toBe('regress');
    const r = applyOutcome(cs('knee-push-up', 10), 'regress', [3, 2, 1], ctx);
    expect(r.state.exerciseId).toBe('incline-push-up');
  });

  it('moves up straight away on "Too easy"', () => {
    const bump = applyOutcome(cs('wall-push-up', 10), 'easy', [10, 10, 10], ctx);
    expect(bump.state.target).toBe(12);
    const jump = applyOutcome(cs('wall-push-up', 10), 'easy', [20, 22, 20], ctx);
    expect(jump.state.exerciseId).toBe('incline-push-up');
  });

  it('keeps adding reps when nothing harder is allowed', () => {
    const state = setup(heavy);
    const c = ctxOf(state.profile!, state.chains);
    const r = applyOutcome(cs('step-ups', 15, { successStreak: 1 }), 'success', [15, 15], c);
    expect(r.state).toMatchObject({ exerciseId: 'step-ups', target: 17 });
  });

  it('ignores light days unless "Too hard" was pressed', () => {
    expect(evaluate(item('wall-push-up', 6, [6, 6], { sets: 2 }), 'light')).toBe('hold');
    expect(evaluate(item('wall-push-up', 6, [6, 6], { sets: 2, feedback: 'hard' }), 'light')).toBe('fail');
  });
});

describe('hard and light days', () => {
  const s = (date: string, type: Session['type']): Session => ({
    id: date,
    date,
    type,
    startedAt: 0,
    completedAt: 0,
    items: [],
    events: [],
  });

  it('alternates and restarts hard after a break', () => {
    expect(dayTypeFor([], '2026-01-05')).toBe('hard');
    expect(dayTypeFor([s('2026-01-05', 'hard')], '2026-01-06')).toBe('light');
    expect(dayTypeFor([s('2026-01-05', 'light')], '2026-01-06')).toBe('hard');
    expect(dayTypeFor([s('2026-01-05', 'hard')], '2026-01-07')).toBe('light'); // one missed day
    expect(dayTypeFor([s('2026-01-05', 'hard')], '2026-01-08')).toBe('hard'); // two missed days
  });

  it('makes light days shorter with more mobility', () => {
    const state = setup(heavy);
    const hard = buildItems(state, 'hard');
    const easy = buildItems(state, 'light');
    const strength = (list: WorkoutItem[]) => list.filter((i) => i.role === 'strength');
    expect(strength(hard)).toHaveLength(5);
    expect(strength(hard).every((i) => i.sets === 3)).toBe(true);
    expect(strength(easy)).toHaveLength(2);
    expect(strength(easy).every((i) => i.sets === 2)).toBe(true);
    expect(easy.filter((i) => i.role !== 'strength').length).toBeGreaterThan(hard.filter((i) => i.role !== 'strength' && i.role !== 'finisher').length);
    expect(easy[easy.length - 1].exerciseId).toBe('walk');
  });

  it('counts streaks', () => {
    const list = [s('2026-01-01', 'hard'), s('2026-01-03', 'hard'), s('2026-01-04', 'light'), s('2026-01-05', 'hard')];
    expect(currentStreak(list, '2026-01-05')).toBe(3);
    expect(currentStreak(list, '2026-01-06')).toBe(3); // today still open
    expect(currentStreak(list, '2026-01-07')).toBe(0);
    expect(bestStreak(list)).toBe(3);
  });
});

describe('whole workouts', () => {
  it('saves a session and progresses after two perfect hard days', () => {
    let state = setup(heavy, '2026-01-05');
    state = runWorkout(state, '2026-01-05', (it) => it.target);
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].type).toBe('hard');
    expect(state.chains.push).toMatchObject({ target: 4, successStreak: 1 });

    state = runWorkout(state, '2026-01-06', (it) => it.target);
    expect(state.sessions[1].type).toBe('light');
    expect(state.chains.push).toMatchObject({ target: 4, successStreak: 1 }); // light day changes nothing

    state = runWorkout(state, '2026-01-07', (it) => it.target);
    expect(state.chains.push).toMatchObject({ exerciseId: 'wall-push-up', target: 6 });
    expect(state.active).toBeNull();
  });

  it('announces a newly unlocked exercise', () => {
    let state = setup(heavy);
    state = { ...state, chains: { ...state.chains, push: cs('wall-push-up', 20, { successStreak: 1 }) } };
    state = runWorkout(state, '2026-01-05', (it) => it.target);
    expect(state.chains.push?.exerciseId).toBe('incline-push-up');
    expect(state.notices[0].title).toBe('New exercise unlocked: Incline push-up');
  });

  it('can swap to the easier variation in the middle of a workout', () => {
    let state = setup({ ...heavy, test: { ...heavy.test, pushUps: 6, pushUpVariation: 'knee' } });
    expect(state.chains.push?.exerciseId).toBe('knee-push-up');
    state = startWorkout(state, '2026-01-05', 0);
    const pushIndex = state.active!.items.findIndex((i) => i.chain === 'push');
    state = { ...state, active: { ...state.active!, index: pushIndex } };
    state = logSet(state, 2, 0);
    state = swapEasier(state);
    const cur = state.active!.items[state.active!.index];
    expect(cur).toMatchObject({ exerciseId: 'incline-push-up', sets: 2, noProgression: true });
    expect(state.chains.push?.exerciseId).toBe('incline-push-up');
  });

  it('drops a workout with nothing logged', () => {
    let state = startWorkout(setup(heavy), '2026-01-05', 0);
    state = setFeedback(state, 0, 'hard');
    const out = finishWorkout(state, 10);
    expect(out.sessionId).toBeNull();
    expect(out.state.sessions).toHaveLength(0);
  });
});

describe('backup reminder', () => {
  it('asks once workouts have gone a week without a backup', () => {
    let state = setup(heavy);
    expect(backupDue(state, '2026-03-01')).toBe(false); // nothing to lose yet
    state = runWorkout(state, '2026-01-05', (it) => it.target);
    expect(backupDue(state, '2026-01-11')).toBe(false);
    expect(backupDue(state, '2026-01-12')).toBe(true);
    state = markBackup(state, '2026-01-12');
    expect(backupDue(state, '2026-03-01')).toBe(false); // everything is in the backup
    state = runWorkout(state, '2026-01-13', (it) => it.target);
    expect(backupDue(state, '2026-01-19')).toBe(true);
  });
});

describe('weight changes', () => {
  it('unlocks exercises when the weight drops under the limits', () => {
    let state = setup({ ...heavy, weightKg: 121, heightCm: 190, equipment: ['chair', 'bar'] });
    expect(lockReason(exercise('pull-up'), ctxOf(state.profile!, state.chains))).toBe('weight');
    state = logWeight(state, 119.5, '2026-02-01');
    expect(state.profile!.weightKg).toBe(119.5);
    expect(lockReason(exercise('pull-up'), ctxOf(state.profile!, state.chains))).toBeNull();
    expect(state.notices[0].title).toMatch(/new exercises unlocked/i);
    expect(state.notices[0].body).toContain('Pull-up');
    expect(state.weights).toHaveLength(2);
  });

  it('swaps to a joint-friendly variation when the weight goes over the limit', () => {
    let state = setup({ ...light, weightKg: 118, heightCm: 190 });
    state = { ...state, chains: { ...state.chains, pull: cs('chin-up', 4) } };
    state = logWeight(state, 123, '2026-02-01');
    expect(state.chains.pull?.exerciseId).toBe('band-row');
    expect(state.notices.some((n) => n.title === 'Joint-friendly swap')).toBe(true);
  });

  it('adapts when equipment is removed', () => {
    let state = setup(heavy);
    expect(state.chains.legs?.exerciseId).toBe('box-squat');
    state = updateProfile(state, { ...heavy, equipment: [] }, '2026-01-06');
    expect(state.chains.legs?.exerciseId).toBe('bodyweight-squat');
  });
});
