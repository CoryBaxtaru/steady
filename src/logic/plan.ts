import { config } from '../config';
import { exercise, MOBILITY } from '../data/exercises';
import type { AppState, ChainId, DayType, Exercise, ItemRole, Session, WorkoutItem } from '../types';
import { addDays, daysBetween } from './dates';
import { lightTarget, rangeBottom } from './progression';

/** Hard and light days alternate. After a longer break you restart on a hard day. */
export function dayTypeFor(sessions: Session[], today: string): DayType {
  const last = sessions[sessions.length - 1];
  if (!last) return 'hard';
  if (last.date === today) return last.type;
  const missed = daysBetween(last.date, today) - 1;
  if (missed >= config.workout.restartAfterMissedDays) return 'hard';
  return last.type === 'hard' ? 'light' : 'hard';
}

function pick<T>(list: T[], count: number, offset: number): T[] {
  const n = Math.min(count, list.length);
  return Array.from({ length: n }, (_, i) => list[(offset + i) % list.length]);
}

function fixed(ex: Exercise, role: ItemRole, target = ex.start): WorkoutItem {
  return { exerciseId: ex.id, role, sets: 1, target, bottom: target, done: [] };
}

/** The list of exercises for a workout of the given type, from the current chains. */
export function buildItems(state: AppState, type: DayType): WorkoutItem[] {
  const w = config.workout;
  const seed = state.sessions.length;
  const warmups = MOBILITY.filter((e) => e.warmup);
  const stretches = MOBILITY.filter((e) => !e.warmup);

  const fromChain = (chain: ChainId, sets: number, role: ItemRole, light: boolean): WorkoutItem[] => {
    const cs = state.chains[chain];
    if (!cs) return [];
    const ex = exercise(cs.exerciseId);
    const target = light ? lightTarget(ex, cs.target) : cs.target;
    const bottom = light ? target : rangeBottom(ex, cs.target);
    return [{ exerciseId: ex.id, chain, role, sets, target, bottom, done: [] }];
  };

  const warm = pick(warmups, w.warmupMoves, seed * w.warmupMoves).map((e) => fixed(e, 'warmup'));

  if (type === 'hard') {
    return [
      ...warm,
      ...w.hardChains.flatMap((c) => fromChain(c, w.hardSets, 'strength', false)),
      ...fromChain('triceps', w.finisherSets, 'finisher', false),
      ...fromChain('cardio', w.finisherSets, 'finisher', false),
    ];
  }

  const lightCount = state.sessions.filter((s) => s.type === 'light').length;
  const usable = w.hardChains.filter((c) => state.chains[c]);
  const chains = pick(usable, w.lightStrengthMoves, lightCount * w.lightStrengthMoves);
  return [
    ...warm,
    ...chains.flatMap((c) => fromChain(c, w.lightSets, 'strength', true)),
    ...pick(stretches, w.lightStretches, seed * w.lightStretches).map((e) => fixed(e, 'mobility')),
    fixed(exercise('walk'), 'walk', w.walkMinutes),
  ];
}

/** Rough length of a workout in minutes, rounded to 5. */
export function estimateMinutes(items: WorkoutItem[], restSec: number): number {
  let sec = 0;
  for (const it of items) {
    const ex = exercise(it.exerciseId);
    const sides = ex.per ? 2 : 1;
    const work =
      ex.unit === 'minutes' ? it.target * 60 : ex.unit === 'seconds' ? it.target * sides : Math.max(20, it.target * 3 * sides);
    const rest = it.role === 'strength' || it.role === 'finisher' ? restSec : 15;
    sec += it.sets * (work + rest);
  }
  return Math.max(5, Math.round(sec / 60 / 5) * 5);
}

export interface RhythmDay {
  date: string;
  type: DayType;
  state: 'done' | 'missed' | 'today' | 'planned';
}

/** A strip of days around today: what was done, what was missed, what is coming. */
export function rhythm(sessions: Session[], today: string, back = 4, ahead = 2): RhythmDay[] {
  const byDate = new Map(sessions.map((s) => [s.date, s]));
  const days: RhythmDay[] = [];
  for (let i = -back; i < 0; i++) {
    const date = addDays(today, i);
    const s = byDate.get(date);
    days.push({ date, type: s?.type ?? 'light', state: s ? 'done' : 'missed' });
  }
  const todayType = dayTypeFor(sessions, today);
  days.push({ date: today, type: todayType, state: byDate.has(today) ? 'done' : 'today' });
  let t = todayType;
  for (let i = 1; i <= ahead; i++) {
    t = t === 'hard' ? 'light' : 'hard';
    days.push({ date: addDays(today, i), type: t, state: 'planned' });
  }
  return days;
}
