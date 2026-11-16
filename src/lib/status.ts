import { chainOf, exercise } from '../data/exercises';
import { ctxOf } from '../logic/engine';
import { lockReason, nextUp, unlockWeightKg } from '../logic/selection';
import type { AppState, Exercise, Profile } from '../types';
import { EQUIPMENT, kg } from './format';

export interface Status {
  kind: 'current' | 'done' | 'next' | 'later' | 'locked' | 'open';
  label: string;
  detail: string;
}

/** The body weight at which every weight-locked tag of this exercise opens up. */
export function unlockAt(ex: Exercise, profile: Profile): number {
  const limits = ex.tags.map((t) => unlockWeightKg(t, profile.heightCm));
  return Math.floor(Math.min(...limits) * 10) / 10;
}

/** Where an exercise stands for this user: in use, done, coming up, or locked (and why). */
export function statusOf(ex: Exercise, state: AppState): Status {
  const profile = state.profile;
  if (!profile || ex.group === 'mobility') return { kind: 'open', label: '', detail: '' };

  const ctx = ctxOf(profile, state.chains);
  const reason = lockReason(ex, ctx);

  if (reason === 'weight') {
    return {
      kind: 'locked',
      label: 'Locked',
      detail: `Unlocks at ${kg(unlockAt(ex, profile))} kg or less. It puts a lot of load on the joints at a higher body weight.`,
    };
  }
  if (reason === 'equipment') {
    const missing = ex.needs.filter((n) => !profile.equipment.includes(n)).map((n) => EQUIPMENT[n].toLowerCase());
    return { kind: 'locked', label: 'Locked', detail: `Needs a ${missing.join(' and ')}. Add it in Profile if you have one.` };
  }
  if (reason === 'prereq' && ex.requires) {
    const gate = chainOf(ex.requires.chain)[ex.requires.level - 1];
    return { kind: 'locked', label: 'Locked', detail: `Unlocks once you reach ${gate.name}.` };
  }

  const cs = state.chains[ex.group];
  if (!cs) return { kind: 'later', label: 'Later', detail: '' };
  const current = exercise(cs.exerciseId);

  if (current.id === ex.id) {
    return { kind: 'current', label: 'In your workouts', detail: 'This is your current variation.' };
  }
  if (ex.level < current.level) {
    return { kind: 'done', label: 'Unlocked', detail: `You have moved past this one to ${current.name}.` };
  }
  if (nextUp(current, ctx)?.id === ex.id) {
    return { kind: 'next', label: 'Up next', detail: `Unlocks when you max out ${current.name}.` };
  }
  return { kind: 'later', label: 'Later', detail: 'Unlocks as you work up this chain.' };
}
