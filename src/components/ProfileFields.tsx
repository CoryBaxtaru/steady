import { EQUIPMENT } from '../lib/format';
import type { Equipment, Profile, PushTestVariation } from '../types';
import { Icon } from './Icon';
import { NumberField, Segmented } from './ui';

/** The profile while it is being edited: numbers may still be empty. */
export interface Draft {
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
  equipment: Equipment[];
  pushUps: number | null;
  pushUpVariation: PushTestVariation;
  squats: number | null;
  plankSec: number | null;
}

export const emptyDraft: Draft = {
  weightKg: null,
  heightCm: null,
  age: null,
  equipment: [],
  pushUps: null,
  pushUpVariation: 'wall',
  squats: null,
  plankSec: null,
};

export function draftOf(p: Profile): Draft {
  return { weightKg: p.weightKg, heightCm: p.heightCm, age: p.age, equipment: p.equipment, ...p.test };
}

export const bodyValid = (d: Draft) => d.weightKg !== null && d.heightCm !== null && d.age !== null;
export const testValid = (d: Draft) => d.pushUps !== null && d.squats !== null && d.plankSec !== null;

export function profileOf(d: Draft): Profile | null {
  if (!bodyValid(d) || !testValid(d)) return null;
  return {
    weightKg: d.weightKg!,
    heightCm: d.heightCm!,
    age: d.age!,
    equipment: d.equipment,
    test: { pushUps: d.pushUps!, pushUpVariation: d.pushUpVariation, squats: d.squats!, plankSec: d.plankSec! },
  };
}

type Props = { draft: Draft; set: (patch: Partial<Draft>) => void };

export function BodyFields({ draft, set }: Props) {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <NumberField label="Body weight" unit="kg" decimal min={30} max={350} value={draft.weightKg} onChange={(v) => set({ weightKg: v })} />
      <div className="field-grid">
        <NumberField label="Height" unit="cm" min={120} max={230} value={draft.heightCm} onChange={(v) => set({ heightCm: v })} />
        <NumberField label="Age" unit="yrs" min={13} max={100} value={draft.age} onChange={(v) => set({ age: v })} />
      </div>
    </div>
  );
}

const EQUIPMENT_HINT: Record<Equipment, string> = {
  chair: 'Unlocks the easiest squats and push-ups',
  bands: 'Unlocks band rows and pull-aparts',
  bar: 'Unlocks hanging moves once your weight allows',
};

export function EquipmentFields({ draft, set }: Props) {
  const toggle = (e: Equipment) =>
    set({ equipment: draft.equipment.includes(e) ? draft.equipment.filter((x) => x !== e) : [...draft.equipment, e] });
  return (
    <div className="stack">
      {(['chair', 'bands', 'bar'] as Equipment[]).map((e) => (
        <button key={e} className="option" aria-pressed={draft.equipment.includes(e)} onClick={() => toggle(e)}>
          <span className="option-mark">
            <Icon name="check" />
          </span>
          <span className="grow">
            <span className="field-label">{EQUIPMENT[e]}</span>
            <span className="small muted" style={{ display: 'block' }}>
              {EQUIPMENT_HINT[e]}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function TestFields({ draft, set }: Props) {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="field">
        <span className="field-label">Push-ups in one go</span>
        <span className="hint">Pick the hardest kind you can do at least a few of.</span>
        <Segmented
          label="Push-up variation"
          value={draft.pushUpVariation}
          onChange={(v) => set({ pushUpVariation: v })}
          options={[
            { value: 'wall', label: 'Wall' },
            { value: 'incline', label: 'Incline' },
            { value: 'knee', label: 'Knee' },
            { value: 'full', label: 'Full' },
          ]}
        />
      </div>
      <NumberField label="How many?" unit="reps" min={0} max={200} value={draft.pushUps} onChange={(v) => set({ pushUps: v })} />
      <NumberField
        label="Squats in one go"
        hint="Plain bodyweight squats, as many as feels safe."
        unit="reps"
        min={0}
        max={300}
        value={draft.squats}
        onChange={(v) => set({ squats: v })}
      />
      <NumberField
        label="Plank hold"
        hint="On forearms and toes. Enter 0 if you can't hold one yet."
        unit="sec"
        min={0}
        max={600}
        value={draft.plankSec}
        onChange={(v) => set({ plankSec: v })}
      />
    </div>
  );
}
