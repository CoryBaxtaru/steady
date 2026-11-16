import { GROUP_LABEL } from '../data/exercises';
import { EQUIPMENT, JOINT } from '../lib/format';
import type { Status } from '../lib/status';
import type { Exercise } from '../types';
import { ExerciseImage } from './ExerciseImage';
import { Icon } from './Icon';

export function Dots({ value, of = 5 }: { value: number; of?: number }) {
  return (
    <span className="dots" role="img" aria-label={`${value} of ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < value ? 'on' : ''} />
      ))}
    </span>
  );
}

export function JointChip({ ex }: { ex: Exercise }) {
  const cls = ex.jointLoad === 'low' ? 'chip chip-sage' : ex.jointLoad === 'high' ? 'chip chip-rust' : 'chip';
  return <span className={cls}>{JOINT[ex.jointLoad]} joint load</span>;
}

/** Image, instructions and facts for one exercise. Used in the library and in workout mode. */
export function ExerciseInfo({ ex, status }: { ex: Exercise; status?: Status }) {
  return (
    <>
      <ExerciseImage ex={ex} />

      {status && status.kind !== 'open' && (
        <div className={status.kind === 'locked' ? 'notice info' : 'notice'}>
          <Icon name={status.kind === 'locked' ? 'lock' : status.kind === 'current' || status.kind === 'done' ? 'check' : 'up'} />
          <div className="grow">
            <div className="notice-title">{status.label}</div>
            {status.detail && <div className="small muted">{status.detail}</div>}
          </div>
        </div>
      )}

      <ol className="steps">
        {ex.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      <dl className="facts">
        <div className="fact">
          <dt>Muscles worked</dt>
          <dd>{ex.muscles.join(', ')}</dd>
        </div>
        <div className="fact">
          <dt>Joint load</dt>
          <dd>{JOINT[ex.jointLoad]}</dd>
        </div>
        <div className="fact">
          <dt>Difficulty</dt>
          <dd>
            <Dots value={ex.difficulty} />
          </dd>
        </div>
        <div className="fact">
          <dt>{ex.group === 'mobility' ? 'Type' : 'Chain'}</dt>
          <dd>
            {GROUP_LABEL[ex.group]}
            {ex.level > 0 && ` · level ${ex.level}`}
          </dd>
        </div>
        <div className="fact" style={{ gridColumn: '1 / -1' }}>
          <dt>Equipment</dt>
          <dd>{ex.needs.length ? ex.needs.map((n) => EQUIPMENT[n]).join(', ') : 'None'}</dd>
        </div>
      </dl>
    </>
  );
}
