/**
 * All changes to the app's data, as pure functions: (state, input) -> new state.
 * Nothing in here touches the screen or localStorage, which keeps it testable.
 */
import { config } from '../config';
import { CHAIN_ORDER, EXERCISES, GROUP_LABEL, chainOf, exercise, hasExercise } from '../data/exercises';
import type {
  ActiveWorkout,
  AppState,
  ChainId,
  ChainState,
  Exercise,
  Feedback,
  Notice,
  Profile,
  ProgressEvent,
  Session,
  Settings,
  WeightEntry,
} from '../types';
import { daysBetween } from './dates';
import { buildItems, dayTypeFor } from './plan';
import { applyOutcome, evaluate, lightTarget, minTarget, rangeBottom, regress } from './progression';
import { available, blockedTags, lockReason, prevDown, type Ctx, type LockReason } from './selection';

type Chains = AppState['chains'];

export function initialState(): AppState {
  return {
    version: 1,
    profile: null,
    chains: {},
    sessions: [],
    weights: [],
    active: null,
    notices: [],
    settings: { restSec: config.workout.restSecDefault, sound: true, vibration: true },
  };
}

let seq = 0;
const uid = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`;

const fresh = (ex: Exercise, target = ex.start): ChainState => ({
  exerciseId: ex.id,
  target,
  successStreak: 0,
  failStreak: 0,
});

export function ctxOf(profile: Profile, chains: Chains): Ctx {
  const levels: Ctx['levels'] = {};
  for (const chain of CHAIN_ORDER) {
    const cs = chains[chain];
    if (cs && hasExercise(cs.exerciseId)) levels[chain] = exercise(cs.exerciseId).level;
  }
  return {
    equipment: profile.equipment,
    blocked: blockedTags(profile.weightKg, profile.heightCm),
    levels,
  };
}

// ───────────────────────── Chains ─────────────────────────

interface Move {
  chain: ChainId;
  fromId: string;
  toId: string;
  reason: LockReason | null;
}

/**
 * Makes every chain point at an exercise the user can actually do right now.
 * Called after anything that changes weight, height or equipment.
 */
export function ensureChains(chains: Chains, profile: Profile): { chains: Chains; moved: Move[]; created: string[] } {
  const out: Chains = { ...chains };
  const moved: Move[] = [];
  const created: string[] = [];

  for (const chain of CHAIN_ORDER) {
    const ctx = ctxOf(profile, out);
    const usable = chainOf(chain).filter((e) => available(e, ctx));
    const cur = out[chain];

    if (usable.length === 0) {
      delete out[chain];
      continue;
    }
    if (!cur || !hasExercise(cur.exerciseId)) {
      out[chain] = fresh(usable[0]);
      created.push(usable[0].id);
      continue;
    }
    const ex = exercise(cur.exerciseId);
    if (available(ex, ctx)) continue;

    // Fall back to the hardest easier variation, or the easiest harder one.
    const below = usable.filter((e) => e.level < ex.level).pop();
    const to = below ?? usable[0];
    out[chain] = fresh(to, below ? below.cap : to.start);
    moved.push({ chain, fromId: ex.id, toId: to.id, reason: lockReason(ex, ctx) });
  }
  return { chains: out, moved, created };
}

/** Starting point for every chain, from the ability test in the profile. */
export function placeChains(profile: Profile): Chains {
  const p = config.placement;
  const chains: Chains = {};
  const fromMax = (ex: Exercise, max: number) => {
    const raw = max * p.startShareOfMax;
    const t = ex.unit === 'seconds' ? Math.round(raw / 5) * 5 : Math.round(raw);
    return Math.min(ex.cap, Math.max(minTarget(ex), t));
  };

  // Push: start from the variation that was tested.
  const pushIds = { wall: 'wall-push-up', incline: 'incline-push-up', knee: 'knee-push-up', full: 'push-up' } as const;
  const pushChain = chainOf('push');
  const tested = exercise(pushIds[profile.test.pushUpVariation]);
  const n = profile.test.pushUps;
  const easier = pushChain[tested.level - 2];
  const harder = pushChain[tested.level];
  if (n < p.pushMinReps) chains.push = easier ? fresh(easier) : fresh(tested, minTarget(tested));
  else if (n >= tested.cap && harder) chains.push = fresh(harder);
  else chains.push = fresh(tested, fromMax(tested, n));

  // Legs and core: pick the variation from the thresholds in config.
  const lookup = (rows: { min: number; exerciseId: string }[], value: number) =>
    exercise([...rows].reverse().find((r) => value >= r.min)?.exerciseId ?? rows[0].exerciseId);

  const squat = lookup(p.squats, profile.test.squats);
  chains.legs = squat.id === 'bodyweight-squat' ? fresh(squat, fromMax(squat, profile.test.squats)) : fresh(squat);

  const core = lookup(p.plank, profile.test.plankSec);
  chains.core = core.id === 'plank' ? fresh(core, fromMax(core, profile.test.plankSec)) : fresh(core);

  // Everything else starts at the easiest variation that is available.
  return ensureChains(chains, profile).chains;
}

const names = (list: Exercise[]) => list.map((e) => e.name).join(', ');

/** After the profile changed: fix the chains and tell the user what changed. */
function reconcile(state: AppState, before: Profile): AppState {
  const profile = state.profile;
  if (!profile) return state;

  const ctxBefore = ctxOf(before, state.chains);
  const { chains, moved, created } = ensureChains(state.chains, profile);
  const ctxAfter = ctxOf(profile, chains);
  const notices: Notice[] = [];

  const freed = EXERCISES.filter(
    (e) =>
      lockReason(e, ctxBefore) === 'weight' &&
      lockReason(e, ctxAfter) !== 'weight' &&
      e.needs.every((n) => profile.equipment.includes(n)),
  );
  if (freed.length === 1) {
    notices.push({
      id: uid(),
      tone: 'good',
      title: `New exercise unlocked: ${freed[0].name}`,
      body: `Your weight is now under the limit for it. It joins your workouts as you work up the ${GROUP_LABEL[freed[0].group].toLowerCase()} chain.`,
    });
  } else if (freed.length > 1) {
    notices.push({
      id: uid(),
      tone: 'good',
      title: `${freed.length} new exercises unlocked`,
      body: `Your weight is now under the limit for: ${names(freed)}. They join your workouts as you progress.`,
    });
  }

  for (const id of created) {
    if (freed.some((e) => e.id === id)) continue;
    notices.push({
      id: uid(),
      tone: 'good',
      title: `Added to your workouts: ${exercise(id).name}`,
      body: 'You now have what it needs.',
    });
  }

  for (const m of moved) {
    const from = exercise(m.fromId).name;
    const to = exercise(m.toId).name;
    notices.push(
      m.reason === 'weight'
        ? {
            id: uid(),
            tone: 'info',
            title: 'Joint-friendly swap',
            body: `${from} is paused while your weight is over the limit. You'll do ${to} instead.`,
          }
        : {
            id: uid(),
            tone: 'info',
            title: 'Workout updated',
            body: `${from} needs equipment you don't have right now. You'll do ${to} instead.`,
          },
    );
  }

  return { ...state, chains, notices: [...notices, ...state.notices] };
}

// ───────────────────────── Profile and weight ─────────────────────────

function upsertWeight(weights: WeightEntry[], date: string, kg: number): WeightEntry[] {
  return [...weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date));
}

export function completeSetup(state: AppState, profile: Profile, today: string): AppState {
  return {
    ...state,
    profile,
    chains: placeChains(profile),
    weights: upsertWeight(state.weights, today, profile.weightKg),
    notices: [],
  };
}

export function updateProfile(state: AppState, profile: Profile, today: string): AppState {
  const before = state.profile;
  if (!before) return completeSetup(state, profile, today);
  const weights = profile.weightKg !== before.weightKg ? upsertWeight(state.weights, today, profile.weightKg) : state.weights;
  return reconcile({ ...state, profile, weights }, before);
}

export function logWeight(state: AppState, kg: number, date: string): AppState {
  const before = state.profile;
  if (!before) return state;
  const weights = upsertWeight(state.weights, date, kg);
  const latest = weights[weights.length - 1].kg;
  return reconcile({ ...state, weights, profile: { ...before, weightKg: latest } }, before);
}

export function removeWeight(state: AppState, date: string): AppState {
  const before = state.profile;
  if (!before || state.weights.length <= 1) return state;
  const weights = state.weights.filter((w) => w.date !== date);
  const latest = weights[weights.length - 1].kg;
  return reconcile({ ...state, weights, profile: { ...before, weightKg: latest } }, before);
}

export function rerunPlacement(state: AppState): AppState {
  if (!state.profile) return state;
  return { ...state, chains: placeChains(state.profile) };
}

export function updateSettings(state: AppState, patch: Partial<Settings>): AppState {
  return { ...state, settings: { ...state.settings, ...patch } };
}

export function markBackup(state: AppState, today: string): AppState {
  return { ...state, lastBackup: today };
}

/** True when there are workouts that are not in a backup and it has been a while. */
export function backupDue(state: AppState, today: string): boolean {
  const { lastBackup } = state;
  const unsaved = state.sessions.filter((s) => !lastBackup || s.date > lastBackup);
  if (unsaved.length === 0) return false;
  return daysBetween(lastBackup ?? unsaved[0].date, today) >= config.backupReminderDays;
}

export function dismissNotice(state: AppState, id: string): AppState {
  return { ...state, notices: state.notices.filter((n) => n.id !== id) };
}

// ───────────────────────── Workout ─────────────────────────

export function startWorkout(state: AppState, today: string, now: number): AppState {
  if (!state.profile || state.active) return state;
  const type = dayTypeFor(state.sessions, today);
  const active: ActiveWorkout = {
    date: today,
    type,
    startedAt: now,
    items: buildItems(state, type),
    index: 0,
    restUntil: null,
    restTotalSec: 0,
    events: [],
  };
  return { ...state, active };
}

/** Log one finished set of the current exercise and start the rest timer. */
export function logSet(state: AppState, value: number, now: number): AppState {
  const aw = state.active;
  const item = aw?.items[aw.index];
  if (!aw || !item) return state;

  const items = aw.items.map((it, i) => (i === aw.index ? { ...it, done: [...it.done, value] } : it));
  const cur = items[aw.index];
  const index = cur.done.length >= cur.sets ? aw.index + 1 : aw.index;
  const timed = cur.role === 'strength' || cur.role === 'finisher';
  const restSec = timed && index < items.length ? state.settings.restSec : 0;

  return {
    ...state,
    active: { ...aw, items, index, restUntil: restSec ? now + restSec * 1000 : null, restTotalSec: restSec },
  };
}

export function endRest(state: AppState): AppState {
  if (!state.active?.restUntil) return state;
  return { ...state, active: { ...state.active, restUntil: null } };
}

export function addRest(state: AppState, seconds: number): AppState {
  const aw = state.active;
  if (!aw?.restUntil) return state;
  return {
    ...state,
    active: { ...aw, restUntil: aw.restUntil + seconds * 1000, restTotalSec: aw.restTotalSec + seconds },
  };
}

/** Mark an exercise of the running workout as too hard / too easy (or clear it). */
export function setFeedback(state: AppState, itemIndex: number, feedback: Feedback | undefined): AppState {
  const aw = state.active;
  if (!aw || !aw.items[itemIndex]) return state;
  const items = aw.items.map((it, i) => (i === itemIndex ? { ...it, feedback } : it));
  return { ...state, active: { ...aw, items } };
}

/** The easier variation "Too hard" can switch to right now, if there is one. */
export function easierOption(state: AppState): Exercise | null {
  const aw = state.active;
  const item = aw?.items[aw.index];
  if (!state.profile || !item?.chain || item.noProgression) return null;
  return prevDown(exercise(item.exerciseId), ctxOf(state.profile, state.chains));
}

/** "Too hard": replace the current exercise with the easier variation for the remaining sets. */
export function swapEasier(state: AppState): AppState {
  const aw = state.active;
  const item = aw?.items[aw.index];
  if (!aw || !item?.chain || !state.profile) return state;
  const cs = state.chains[item.chain];
  if (!cs || cs.exerciseId !== item.exerciseId) return state;

  const applied = regress(cs, ctxOf(state.profile, state.chains));
  if (applied.state.exerciseId === cs.exerciseId) return state;

  const ex = exercise(applied.state.exerciseId);
  const light = aw.type === 'light';
  const target = light ? lightTarget(ex, applied.state.target) : applied.state.target;
  const replacement = {
    exerciseId: ex.id,
    chain: item.chain,
    role: item.role,
    sets: Math.max(1, item.sets - item.done.length),
    target,
    bottom: light ? target : rangeBottom(ex, target),
    done: [],
    noProgression: true,
  };

  const items = [...aw.items];
  let index = aw.index;
  if (item.done.length === 0) {
    items[index] = replacement;
  } else {
    items[index] = { ...item, sets: item.done.length, feedback: 'hard', noProgression: true };
    items.splice(index + 1, 0, replacement);
    index += 1;
  }

  return {
    ...state,
    chains: { ...state.chains, [item.chain]: applied.state },
    active: { ...aw, items, index, events: [...aw.events, ...applied.events] },
  };
}

export function skipExercise(state: AppState): AppState {
  const aw = state.active;
  const item = aw?.items[aw.index];
  if (!aw || !item) return state;
  const items = aw.items.map((it, i) => (i === aw.index ? { ...it, skipped: true } : it));
  return { ...state, active: { ...aw, items, index: aw.index + 1, restUntil: null } };
}

/**
 * Close the running workout: save it to the history, apply the progression
 * rules to every chain that was trained, and queue "unlocked" messages.
 * A workout with nothing logged is simply dropped.
 */
export function finishWorkout(state: AppState, now: number): { state: AppState; sessionId: string | null } {
  const aw = state.active;
  const profile = state.profile;
  if (!aw || !profile) return { state: { ...state, active: null }, sessionId: null };

  const logged = aw.items.filter((it) => it.done.length > 0);
  if (logged.length === 0) {
    // Nothing was logged, but a mid-workout swap already changed a chain: keep that.
    return { state: { ...state, active: null }, sessionId: null };
  }

  let chains: Chains = { ...state.chains };
  const events: ProgressEvent[] = [...aw.events];

  for (const item of aw.items) {
    if (!item.chain || item.noProgression) continue;
    if (item.done.length === 0 && !item.feedback) continue;
    // Light days leave the chains (and their streaks) alone unless you said "Too hard".
    if (aw.type === 'light' && item.feedback !== 'hard') continue;
    const cs = chains[item.chain];
    if (!cs || cs.exerciseId !== item.exerciseId) continue;
    const applied = applyOutcome(cs, evaluate(item, aw.type), item.done, ctxOf(profile, chains));
    chains = { ...chains, [item.chain]: applied.state };
    events.push(...applied.events);
  }

  // A chain moving up can make another one available (chair dips after full push-ups).
  const ensured = ensureChains(chains, profile);
  chains = ensured.chains;
  for (const id of ensured.created) events.push({ kind: 'unlock', exerciseId: id });

  const session: Session = {
    id: uid(),
    date: aw.date,
    type: aw.type,
    startedAt: aw.startedAt,
    completedAt: now,
    items: logged.map((it) => ({
      exerciseId: it.exerciseId,
      target: it.target,
      sets: it.done,
      ...(it.feedback ? { feedback: it.feedback } : {}),
    })),
    events,
  };

  const notices: Notice[] = events.flatMap((e): Notice[] =>
    e.kind === 'unlock'
      ? [
          {
            id: uid(),
            tone: 'good',
            title: `New exercise unlocked: ${exercise(e.exerciseId).name}`,
            body: e.fromId
              ? `You maxed out ${exercise(e.fromId).name}. This replaces it from your next hard day.`
              : 'It joins your hard days from now on.',
          },
        ]
      : [],
  );

  const sessions = [...state.sessions, session].sort(
    (a, b) => a.date.localeCompare(b.date) || a.completedAt - b.completedAt,
  );

  return {
    state: { ...state, chains, sessions, active: null, notices: [...notices, ...state.notices] },
    sessionId: session.id,
  };
}

/** A workout left open on an earlier day is closed (and saved if anything was logged). */
export function closeStaleWorkout(state: AppState, today: string, now: number): AppState {
  if (!state.active || state.active.date === today) return state;
  return finishWorkout(state, now).state;
}

export function deleteSession(state: AppState, id: string): AppState {
  return { ...state, sessions: state.sessions.filter((s) => s.id !== id) };
}
