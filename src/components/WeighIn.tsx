import { useState } from 'react';
import { dateKey } from '../logic/dates';
import { logWeight } from '../logic/engine';
import { update } from '../store';
import { NumberField, Sheet, toast } from './ui';

/** Quick weigh-in: type today's weight, save. */
export function WeighIn({ open, onClose, current }: { open: boolean; onClose: () => void; current: number }) {
  return (
    <Sheet open={open} onClose={onClose} title="Log your weight">
      <WeighInForm current={current} onDone={onClose} />
    </Sheet>
  );
}

function WeighInForm({ current, onDone }: { current: number; onDone: () => void }) {
  const [value, setValue] = useState<number | null>(current);
  return (
    <>
      <NumberField label="Today's weight" unit="kg" decimal min={30} max={350} value={value} onChange={setValue} />
      <button
        className="btn btn-primary btn-block"
        disabled={value === null}
        onClick={() => {
          if (value === null) return;
          update((s) => logWeight(s, value, dateKey()));
          toast('Weight saved');
          onDone();
        }}
      >
        Save
      </button>
    </>
  );
}
