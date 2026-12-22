export type Equipment = 'bar' | 'bands' | 'chair';

/** Progression chains. Each one is a ladder of exercises from easiest to hardest. */
export type ChainId = 'push' | 'legs' | 'core' | 'hips' | 'pull' | 'cardio' | 'triceps';
export type Group = ChainId | 'mobility';

export type Unit = 'reps' | 'seconds' | 'minutes';
export type JointLoad = 'low' | 'medium' | 'high';

/** Tags that the weight rules in config.ts can switch off. */
export type WeightTag = 'highImpact' | 'hanging' | 'dips' | 'pistol' | 'tableRow';

export type PushTestVariation = 'wall' | 'incline' | 'knee' | 'full';

export interface Exercise {
  id: string;
  name: string;
  group: Group;
  /** Position in its chain, 1 = easiest. 0 for mobility moves. */
  level: number;
  /** Folder name in github.com/yuhonas/free-exercise-db (two photos each). */
  photo?: string;
  /** Which of the two photos to show. Default: both, flipping between them. */
  photoFrames?: number[];
  /** Key of a hand-made illustration in data/illustrations.ts. */
  drawing?: string;
  steps: string[];
  muscles: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  jointLoad: JointLoad;
  unit: Unit;
  /** First target when you start this exercise (top of the range). */
  start: number;
  /** Target at which the next variation unlocks. */
  cap: number;
  /** How much the target moves per progression step. Also the width of the range. */
  step: number;
  per?: 'side' | 'direction';
  needs: Equipment[];
  tags: WeightTag[];
  /** Only offered once another chain has reached this level. */
  requires?: { chain: ChainId; level: number };
  /** Mobility moves that work as a warm-up (dynamic, not a held stretch). */
  warmup?: boolean;
}

export interface Profile {
  weightKg: number;
  heightCm: number;
  age: number;
  equipment: Equipment[];
  test: {
    pushUps: number;
    pushUpVariation: PushTestVariation;
    squats: number;
    plankSec: number;
  };
}

export interface ChainState {
  exerciseId: string;
  /** Top of the current range, e.g. 10 means "aim for 8-10". */
  target: number;
  successStreak: number;
  failStreak: number;
}

export type Feedback = 'hard' | 'easy';
export type DayType = 'hard' | 'light';
export type ItemRole = 'warmup' | 'strength' | 'finisher' | 'mobility' | 'walk';

export interface WorkoutItem {
  exerciseId: string;
  chain?: ChainId;
  role: ItemRole;
  sets: number;
  target: number;
  bottom: number;
  done: number[];
  feedback?: Feedback;
  skipped?: boolean;
  /** Set when the chain was already adjusted mid-workout (swap to easier). */
  noProgression?: boolean;
}

export type ProgressEvent =
  | { kind: 'unlock'; exerciseId: string; fromId?: string }
  | { kind: 'reps'; exerciseId: string; from: number; to: number }
  | { kind: 'easier'; exerciseId: string; from: number; to: number }
  | { kind: 'back'; exerciseId: string; fromId: string };

export interface ActiveWorkout {
  date: string;
  type: DayType;
  startedAt: number;
  items: WorkoutItem[];
  index: number;
  /** Timestamp (ms) when the current rest ends, or null when not resting. */
  restUntil: number | null;
  restTotalSec: number;
  events: ProgressEvent[];
}

export interface SessionItem {
  exerciseId: string;
  target: number;
  sets: number[];
  feedback?: Feedback;
}

export interface Session {
  id: string;
  date: string;
  type: DayType;
  startedAt: number;
  completedAt: number;
  items: SessionItem[];
  events: ProgressEvent[];
}

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface Notice {
  id: string;
  tone: 'good' | 'info';
  title: string;
  body: string;
}

export interface Settings {
  restSec: number;
  sound: boolean;
  vibration: boolean;
}

export interface AppState {
  version: 1;
  profile: Profile | null;
  chains: Partial<Record<ChainId, ChainState>>;
  sessions: Session[];
  weights: WeightEntry[];
  active: ActiveWorkout | null;
  notices: Notice[];
  settings: Settings;
  /** Date of the last backup file, if any. */
  lastBackup?: string;
}
