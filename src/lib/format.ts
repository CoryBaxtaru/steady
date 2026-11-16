import type { Equipment, Exercise, JointLoad, WorkoutItem } from '../types';

const UNIT: Record<Exercise['unit'], string> = { reps: '', seconds: ' s', minutes: ' min' };

/** "10", "30 s", "15 min" */
export function amount(ex: Exercise, value: number): string {
  return `${value}${UNIT[ex.unit]}`;
}

/** "8–10", "20–30 s", "15 min" */
export function range(ex: Exercise, bottom: number, target: number): string {
  return bottom < target ? `${bottom}–${target}${UNIT[ex.unit]}` : amount(ex, target);
}

/** "3 × 8–10" or just "30 s" for a single set */
export function prescription(ex: Exercise, item: Pick<WorkoutItem, 'sets' | 'bottom' | 'target'>): string {
  const r = range(ex, item.bottom, item.target);
  return item.sets > 1 ? `${item.sets} × ${r}` : r;
}

export function perLabel(ex: Exercise): string {
  return ex.per === 'side' ? 'each side' : ex.per === 'direction' ? 'each direction' : '';
}

export function unitWord(ex: Exercise): string {
  const base = ex.unit === 'reps' ? 'reps' : ex.unit;
  const per = perLabel(ex);
  return per ? `${base} ${per}` : base;
}

export const JOINT: Record<JointLoad, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export const EQUIPMENT: Record<Equipment, string> = {
  bar: 'Pull-up bar',
  bands: 'Resistance bands',
  chair: 'Chair or sturdy table',
};

export function duration(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  return `${min} min`;
}

export function clock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function kg(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}
