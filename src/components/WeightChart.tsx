import { useRef, useState } from 'react';
import { kg } from '../lib/format';
import { formatDay, parseKey } from '../logic/dates';
import type { WeightEntry } from '../types';

const W = 340;
const H = 190;
const PAD = { l: 38, r: 14, t: 14, b: 26 };

function ticksFor(lo: number, hi: number) {
  const span = Math.max(hi - lo, 1);
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => span / s <= 4) ?? 100;
  const min = Math.floor(lo / step) * step;
  let max = Math.ceil(hi / step) * step;
  if (max === min) max = min + step;
  const ticks: number[] = [];
  for (let v = min; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 10) / 10);
  return { ticks, min, max };
}

/**
 * Body weight over time: one line, one colour. Drag or tap to read any point;
 * the full list of weigh-ins sits below the chart as the table view.
 */
export function WeightChart({ weights, goalKg }: { weights: WeightEntry[]; goalKg?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);
  if (weights.length === 0) return null;

  const times = weights.map((w) => parseKey(w.date).getTime());
  const t0 = times[0];
  const t1 = times[times.length - 1];
  const values = weights.map((w) => w.kg);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 1) {
    // One value (or nearly flat): give it some room above and below.
    lo -= 1;
    hi += 1;
  }
  const showGoal = goalKg !== undefined && goalKg >= lo - 8 && goalKg <= hi + 8;
  if (showGoal) {
    lo = Math.min(lo, goalKg);
    hi = Math.max(hi, goalKg);
  }
  const { ticks, min, max } = ticksFor(lo, hi);

  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const sx = (t: number) => (t1 === t0 ? PAD.l + plotW / 2 : PAD.l + ((t - t0) / (t1 - t0)) * plotW);
  const sy = (v: number) => PAD.t + ((max - v) / (max - min)) * plotH;
  const pts = weights.map((w, i) => [sx(times[i]), sy(w.kg)] as const);
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const base = PAD.t + plotH;
  const last = pts[pts.length - 1];

  const pick = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vx = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    pts.forEach(([x], i) => {
      if (Math.abs(x - vx) < Math.abs(pts[best][0] - vx)) best = i;
    });
    setActive(best);
  };

  const shown = active !== null && active < weights.length ? active : null;
  const first = weights[0];
  const latest = weights[weights.length - 1];

  return (
    <div
      className="chart"
      tabIndex={0}
      role="group"
      aria-label={`Weight chart. ${formatDay(first.date)}: ${kg(first.kg)} kg. ${formatDay(latest.date)}: ${kg(latest.kg)} kg. Use the arrow keys to read each weigh-in.`}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons > 0 || e.pointerType === 'touch') && pick(e.clientX)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
      onBlur={() => setActive(null)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const cur = shown ?? weights.length - 1;
        setActive(Math.min(weights.length - 1, Math.max(0, cur + (e.key === 'ArrowRight' ? 1 : -1))));
      }}
    >
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {ticks.map((v) => (
          <g key={v}>
            <line className="chart-grid" x1={PAD.l} x2={W - PAD.r} y1={sy(v)} y2={sy(v)} />
            <text className="chart-tick" x={PAD.l - 8} y={sy(v) + 4} textAnchor="end">
              {kg(v)}
            </text>
          </g>
        ))}

        {showGoal && (
          <g>
            <line className="chart-goal" x1={PAD.l} x2={W - PAD.r} y1={sy(goalKg)} y2={sy(goalKg)} />
            <text className="chart-goal-label" x={W - PAD.r} y={sy(goalKg) - 5} textAnchor="end">
              more exercises unlock at {kg(goalKg)}
            </text>
          </g>
        )}

        {pts.length > 1 && (
          <>
            <path className="chart-area" d={`${path} L${last[0].toFixed(1)},${base} L${pts[0][0].toFixed(1)},${base} Z`} />
            <path className="chart-line" d={path} />
          </>
        )}

        {shown !== null && (
          <>
            <line className="chart-cross" x1={pts[shown][0]} x2={pts[shown][0]} y1={PAD.t} y2={base} />
            <circle className="chart-dot" cx={pts[shown][0]} cy={pts[shown][1]} r={5} />
          </>
        )}
        <circle className="chart-dot" cx={last[0]} cy={last[1]} r={5} />

        <text className="chart-tick" x={PAD.l} y={H - 6} textAnchor="start">
          {formatDay(first.date)}
        </text>
        {weights.length > 1 && (
          <text className="chart-tick" x={W - PAD.r} y={H - 6} textAnchor="end">
            {formatDay(latest.date)}
          </text>
        )}
      </svg>

      {shown !== null && (
        <div
          className="chart-tip"
          style={{ left: `clamp(56px, ${(pts[shown][0] / W) * 100}%, calc(100% - 56px))` }}
        >
          <strong>{kg(weights[shown].kg)} kg</strong>
          <span>{formatDay(weights[shown].date)}</span>
        </div>
      )}
    </div>
  );
}
