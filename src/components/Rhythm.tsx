import { formatDay } from '../logic/dates';
import { rhythm } from '../logic/plan';
import type { Session } from '../types';

/**
 * The week at a glance. Tall bars are hard days, short bars are light days.
 * Filled = done, outlined = today or coming up, a dot = missed.
 */
export function Rhythm({ sessions, today }: { sessions: Session[]; today: string }) {
  const days = rhythm(sessions, today);
  return (
    <div className="rhythm" role="img" aria-label="Your last four days, today and the next two days">
      {days.map((d) => (
        <div key={d.date} className={d.date === today ? 'rhythm-day is-today' : 'rhythm-day'}>
          <div className="rhythm-slot">
            <div className={`rhythm-bar ${d.type} ${d.state}`} />
          </div>
          <span className="rhythm-label">{d.date === today ? 'Today' : formatDay(d.date, 'weekday')}</span>
        </div>
      ))}
    </div>
  );
}
