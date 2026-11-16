import type { FrontPose, Limb, Pose, Prop, Pt, SidePose } from '../data/illustrations';

const ARM = 19; // length of upper arm and of forearm
const LEG = 27; // length of thigh and of shin
const HEAD = 9;

/** Works out where the elbow or knee sits for a limb from `a` to `limb.end`. */
function joints(a: Pt, limb: Limb, len: number): Pt[] {
  if (limb.mid) return [a, limb.mid, limb.end];
  const c = limb.end;
  const dx = c[0] - a[0];
  const dy = c[1] - a[1];
  const d = Math.hypot(dx, dy) || 0.001;
  const mx = a[0] + dx / 2;
  const my = a[1] + dy / 2;
  if (d >= 2 * len) return [a, [mx, my], c];

  const h = Math.sqrt(len * len - (d / 2) ** 2);
  const nx = -dy / d;
  const ny = dx / d;
  const p1: Pt = [mx + nx * h, my + ny * h];
  const p2: Pt = [mx - nx * h, my - ny * h];
  const bend = limb.bend ?? 'down';
  const first =
    bend === 'up' ? p1[1] < p2[1] : bend === 'down' ? p1[1] > p2[1] : bend === 'left' ? p1[0] < p2[0] : p1[0] > p2[0];
  return [a, first ? p1 : p2, c];
}

const line = (pts: Pt[]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

function Props({ props }: { props?: Prop[] }) {
  return (
    <>
      {props?.map((p, i) => {
        if (p.t === 'floor') return <line key={i} className="fig-floor" x1="12" y1="149.500" x2="228" y2="149.500" />;
        if (p.t === 'rect')
          return <rect key={i} className={p.soft ? 'fig-prop soft' : 'fig-prop'} x={p.x} y={p.y} width={p.w} height={p.h} rx="3" />;
        const cls = p.kind === 'band' ? 'fig-band' : p.kind === 'body' ? 'fig-limb fig-near' : 'fig-prop-line';
        return <polyline key={i} className={cls} points={line(p.pts)} />;
      })}
    </>
  );
}

function Side({ pose }: { pose: SidePose }) {
  const { hip, sh } = pose;
  const len = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]) || 1;
  const head: Pt = pose.head ?? [sh[0] + ((sh[0] - hip[0]) / len) * 16, sh[1] + ((sh[1] - hip[1]) / len) * 16];
  return (
    <>
      <Props props={pose.props?.filter((p) => !(p.t === 'line' && p.kind))} />
      {pose.legF && <polyline className="fig-limb fig-far" points={line(joints(hip, pose.legF, LEG))} />}
      {pose.armF && <polyline className="fig-limb fig-far" points={line(joints(sh, pose.armF, ARM))} />}
      <polyline className="fig-torso" points={line([hip, sh])} />
      <circle className="fig-head" cx={head[0]} cy={head[1]} r={HEAD} />
      <polyline className="fig-limb fig-near" points={line(joints(hip, pose.legN, LEG))} />
      <polyline className="fig-limb fig-near" points={line(joints(sh, pose.armN, ARM))} />
      <Props props={pose.props?.filter((p) => p.t === 'line' && p.kind)} />
    </>
  );
}

function Front({ pose }: { pose: FrontPose }) {
  const { sh, hip } = pose;
  const shL: Pt = [sh[0] - 13, sh[1]];
  const shR: Pt = [sh[0] + 13, sh[1]];
  const hipL: Pt = [hip[0] - 8, hip[1]];
  const hipR: Pt = [hip[0] + 8, hip[1]];
  return (
    <>
      <Props props={pose.props} />
      <polyline className="fig-limb fig-near" points={line(joints(hipL, { bend: 'left', ...pose.legL }, LEG))} />
      <polyline className="fig-limb fig-near" points={line(joints(hipR, { bend: 'right', ...pose.legR }, LEG))} />
      <polygon className="fig-torso" style={{ strokeWidth: 7 }} points={line([shL, shR, hipR, hipL])} />
      <circle className="fig-head" cx={sh[0]} cy={sh[1] - 18} r={HEAD} />
      <polyline className="fig-limb fig-near" points={line(joints(shL, pose.armL, ARM))} />
      <polyline className="fig-limb fig-near" points={line(joints(shR, pose.armR, ARM))} />
    </>
  );
}

/** A stick figure in one pose, drawn on a 240 x 160 canvas. */
export function Figure({ pose }: { pose: Pose }) {
  return (
    <svg viewBox="0 0 240 160" role="presentation">
      {pose.view === 'side' ? <Side pose={pose} /> : <Front pose={pose} />}
    </svg>
  );
}
