import type { ChainId, WeightTag } from './types';

/**
 * Every number the app uses to make decisions lives here.
 * Change a value, save, and rebuild (npm run build) to apply it.
 */
export const config = {
  /**
   * Weight-aware exercise selection.
   *
   * Every exercise that carries one of these tags is switched OFF while
   *   BMI is above `maxBmi`  OR  body weight is above `maxWeightKg`.
   * It switches back on (with an "unlocked" message) once you are at or
   * below BOTH numbers. Each tag has its own limits so you can, for example,
   * allow table rows earlier than pull-ups.
   */
  weightRules: {
    /** Jumping jacks, jump squats, burpees, mountain climbers. */
    highImpact: { maxBmi: 35, maxWeightKg: 120 },
    /** Pull-ups, chin-ups and everything else that hangs from a bar. */
    hanging: { maxBmi: 35, maxWeightKg: 120 },
    /** Chair dips. */
    dips: { maxBmi: 35, maxWeightKg: 120 },
    /** Pistol (one-leg) squats. */
    pistol: { maxBmi: 35, maxWeightKg: 120 },
    /** Rows under a table: the table can tip under a heavy load. */
    tableRow: { maxBmi: 35, maxWeightKg: 120 },
  } satisfies Record<WeightTag, { maxBmi: number; maxWeightKg: number }>,

  progression: {
    /** Hit the top of the range on all sets this many hard days in a row to move up. */
    sessionsToProgress: 2,
    /** A "clear miss" is doing less than this share of the bottom of the range. */
    missRatio: 0.7,
    /** This many misses / "Too hard" in a row sends you back one variation. */
    failsToRegress: 2,
    /** With no harder variation available, reps keep growing up to cap x this. */
    maxOverCap: 2,
  },

  /** Where the ability test from your profile places you at the start. */
  placement: {
    /** Fewer push-ups than this in the tested variation starts you one variation easier. */
    pushMinReps: 3,
    /** Your starting target is this share of your tested maximum. */
    startShareOfMax: 0.7,
    /** Max squats -> starting squat variation (the last matching row wins). */
    squats: [
      { min: 0, exerciseId: 'chair-squat' },
      { min: 5, exerciseId: 'box-squat' },
      { min: 15, exerciseId: 'bodyweight-squat' },
      { min: 30, exerciseId: 'split-squat' },
    ],
    /** Plank hold in seconds -> starting core variation (the last matching row wins). */
    plank: [
      { min: 0, exerciseId: 'dead-bug' },
      { min: 15, exerciseId: 'knee-plank' },
      { min: 30, exerciseId: 'plank' },
      { min: 60, exerciseId: 'plank-shoulder-taps' },
    ],
  },

  workout: {
    /** Strength chains trained on a hard day, in order. */
    hardChains: ['push', 'legs', 'pull', 'core', 'hips'] as ChainId[],
    hardSets: 3,
    /** Sets for the extras at the end of a hard day (chair dips, cardio finisher). */
    finisherSets: 2,
    warmupMoves: 2,

    /** Light day: fewer strength moves, fewer sets, lower targets, more mobility. */
    lightStrengthMoves: 2,
    lightSets: 2,
    lightTargetRatio: 0.6,
    lightStretches: 2,
    walkMinutes: 15,

    /** Default rest between sets, in seconds (you can change yours in Profile). */
    restSecDefault: 60,
    /** After this many missed days the next workout is a hard day again. */
    restartAfterMissedDays: 2,
  },

  /** Remind to save a backup file when the last one is this many days old. */
  backupReminderDays: 7,
};

export type Config = typeof config;
