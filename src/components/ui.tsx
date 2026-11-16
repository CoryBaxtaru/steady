import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** A bottom sheet built on the native <dialog>: focus trap, Escape and backdrop come for free. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-head">
        <h2 className="title">{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <Icon name="x" />
        </button>
      </div>
      <div className="sheet-body">{open && children}</div>
    </dialog>
  );
}

/** Big minus / number / plus control, sized for a sweaty thumb. */
export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  unit,
  compact,
  format,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  compact?: boolean;
  format?: (v: number) => string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  return (
    <div className={compact ? 'stepper compact' : 'stepper'}>
      <button className="stepper-btn" onClick={() => onChange(clamp(value - step))} aria-label={`Minus ${step}`}>
        <Icon name="minus" />
      </button>
      <div className="stepper-value" aria-live="polite">
        {format ? format(value) : value}
        {unit && <span className="stepper-unit">{unit}</span>}
      </div>
      <button className="stepper-btn" onClick={() => onChange(clamp(value + step))} aria-label={`Plus ${step}`}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

/** Number input that keeps what was typed and reports a parsed value (or null). */
export function NumberField({
  label,
  hint,
  unit,
  value,
  onChange,
  min,
  max,
  decimal,
}: {
  label: string;
  hint?: string;
  unit?: string;
  value: number | null;
  onChange: (v: number | null) => void;
  min: number;
  max: number;
  decimal?: boolean;
}) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const parsed = text.trim() === '' ? null : Number(text.replace(',', '.'));
  const invalid = text.trim() !== '' && (parsed === null || Number.isNaN(parsed) || parsed < min || parsed > max);

  return (
    <label className="field">
      <span>{label}</span>
      {hint && <span className="hint">{hint}</span>}
      <div className="input-wrap">
        <input
          className={invalid ? 'input invalid' : 'input'}
          inputMode={decimal ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={text}
          aria-invalid={invalid}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            const n = t.trim() === '' ? null : Number(t.replace(',', '.'));
            onChange(n !== null && !Number.isNaN(n) && n >= min && n <= max ? n : null);
          }}
        />
        {unit && <span className="input-unit">{unit}</span>}
      </div>
      {invalid && (
        <span className="hint" style={{ color: 'var(--rust)' }}>
          Enter a number between {min} and {max}.
        </span>
      )}
    </label>
  );
}

export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="switch-row" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="grow">
        <span className="field-label">{label}</span>
        {hint && <span className="hint small muted" style={{ display: 'block' }}>{hint}</span>}
      </span>
      <span className="switch" />
    </button>
  );
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

let pushToast: (text: string) => void = () => {};

/** Show a short message at the top of the screen. */
export function toast(text: string): void {
  pushToast(text);
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    pushToast = (text) => setMsg({ id: Date.now(), text });
    return () => {
      pushToast = () => {};
    };
  }, []);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(id);
  }, [msg]);

  return msg ? (
    <div className="toast" role="status" key={msg.id}>
      {msg.text}
    </div>
  ) : null;
}
