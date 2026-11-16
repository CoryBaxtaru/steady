import { config } from '../config';
import { chainOf } from '../data/exercises';
import type { ChainId, Equipment, Exercise, WeightTag } from '../types';

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return m > 0 ? weightKg / (m * m) : 0;
}

/** Tags that are switched off at this weight and height (see config.weightRules). */
export function blockedTags(weightKg: number, heightCm: number): WeightTag[] {
  const b = bmi(weightKg, heightCm);
  return (Object.keys(config.weightRules) as WeightTag[]).filter((tag) => {
    const rule = config.weightRules[tag];
    return b > rule.maxBmi || weightKg > rule.maxWeightKg;
  });
}

/** The body weight at or below which a tag switches back on, for this height. */
export function unlockWeightKg(tag: WeightTag, heightCm: number): number {
  const rule = config.weightRules[tag];
  const m = heightCm / 100;
  return Math.min(rule.maxWeightKg, rule.maxBmi * m * m);
}

/** Everything that decides whether an exercise can be offered right now. */
export interface Ctx {
  equipment: Equipment[];
  blocked: WeightTag[];
  /** Level of the current exercise in each chain. */
  levels: Partial<Record<ChainId, number>>;
}

export type LockReason = 'weight' | 'equipment' | 'prereq';

export function lockReason(ex: Exercise, ctx: Ctx): LockReason | null {
  if (ex.tags.some((t) => ctx.blocked.includes(t))) return 'weight';
  if (ex.needs.some((n) => !ctx.equipment.includes(n))) return 'equipment';
  if (ex.requires && (ctx.levels[ex.requires.chain] ?? 0) < ex.requires.level) return 'prereq';
  return null;
}

export function available(ex: Exercise, ctx: Ctx): boolean {
  return lockReason(ex, ctx) === null;
}

/** The next harder exercise in the same chain that can be offered, if any. */
export function nextUp(ex: Exercise, ctx: Ctx): Exercise | null {
  if (ex.group === 'mobility') return null;
  return chainOf(ex.group).find((e) => e.level > ex.level && available(e, ctx)) ?? null;
}

/** The next easier exercise in the same chain that can be offered, if any. */
export function prevDown(ex: Exercise, ctx: Ctx): Exercise | null {
  if (ex.group === 'mobility') return null;
  const below = chainOf(ex.group).filter((e) => e.level < ex.level && available(e, ctx));
  return below[below.length - 1] ?? null;
}
