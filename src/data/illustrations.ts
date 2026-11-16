/**
 * Hand-made stick-figure illustrations for exercises that have no photo in
 * the dataset. Each one is one or two poses (start / end of the movement)
 * on a 240 x 160 canvas with the floor at y = 146.
 *
 * You only place the big joints (hip, shoulder) and where the hands and feet
 * go. Elbows and knees are worked out automatically from the limb lengths;
 * `bend` says which way the joint should point, `mid` pins it exactly.
 */
export type Pt = [number, number];
export type Bend = 'up' | 'down' | 'left' | 'right';

export interface Limb {
  end: Pt;
  mid?: Pt;
  bend?: Bend;
}

export type Prop =
  | { t: 'floor' }
  | { t: 'rect'; x: number; y: number; w: number; h: number; soft?: boolean }
  | { t: 'line'; pts: Pt[]; kind?: 'prop' | 'band' | 'body' };

export interface SidePose {
  view: 'side';
  hip: Pt;
  sh: Pt;
  head?: Pt;
  armN: Limb;
  armF?: Limb;
  legN: Limb;
  legF?: Limb;
  props?: Prop[];
}

export interface FrontPose {
  view: 'front';
  /** Centre of the shoulders and of the hips. */
  sh: Pt;
  hip: Pt;
  armL: Limb;
  armR: Limb;
  legL: Limb;
  legR: Limb;
  props?: Prop[];
}

export type Pose = SidePose | FrontPose;

const FLOOR: Prop = { t: 'floor' };

const highPlank: SidePose = {
  view: 'side',
  hip: [133, 121],
  sh: [168, 106],
  armN: { end: [170, 143], bend: 'left' },
  armF: { end: [177, 143], bend: 'left' },
  legN: { end: [83, 142], bend: 'up' },
  legF: { end: [78, 142], bend: 'up' },
  props: [FLOOR],
};

const chair: Prop[] = [
  { t: 'line', pts: [[183, 70], [183, 146]] },
  { t: 'line', pts: [[183, 108], [211, 108], [211, 146]] },
];

export const ILLUSTRATIONS: Record<string, Pose[]> = {
  wallPushUp: [
    {
      view: 'side',
      hip: [133, 93],
      sh: [142, 56],
      armN: { end: [179, 58], bend: 'down' },
      armF: { end: [179, 65], bend: 'down' },
      legN: { end: [124, 146], bend: 'right' },
      legF: { end: [119, 146], bend: 'right' },
      props: [FLOOR, { t: 'rect', x: 181, y: 8, w: 12, h: 138 }],
    },
    {
      view: 'side',
      hip: [139, 95],
      sh: [155, 61],
      armN: { end: [179, 58], bend: 'down' },
      armF: { end: [179, 65], bend: 'down' },
      legN: { end: [124, 146], bend: 'right' },
      legF: { end: [119, 146], bend: 'right' },
      props: [FLOOR, { t: 'rect', x: 181, y: 8, w: 12, h: 138 }],
    },
  ],

  kneePushUp: [
    {
      view: 'side',
      hip: [134, 126],
      sh: [166, 106],
      armN: { end: [168, 143], bend: 'left' },
      legN: { mid: [111, 141], end: [88, 127] },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [138, 136],
      sh: [175, 130],
      armN: { end: [168, 143], bend: 'up' },
      legN: { mid: [111, 141], end: [88, 127] },
      props: [FLOOR],
    },
  ],

  chairSquat: [
    {
      view: 'side',
      hip: [152, 92],
      sh: [153, 54],
      armN: { end: [182, 73], bend: 'down' },
      legN: { end: [152, 146], bend: 'right' },
      legF: { end: [146, 146], bend: 'right' },
      props: [FLOOR, ...chair],
    },
    {
      view: 'side',
      hip: [132, 118],
      sh: [146, 83],
      armN: { end: [182, 75], bend: 'down' },
      legN: { end: [152, 146], bend: 'right' },
      legF: { end: [146, 146], bend: 'right' },
      props: [FLOOR, ...chair],
    },
  ],

  boxSquat: [
    {
      view: 'side',
      hip: [140, 92],
      sh: [141, 54],
      armN: { end: [176, 60], bend: 'down' },
      legN: { end: [140, 146], bend: 'right' },
      legF: { end: [134, 146], bend: 'right' },
      props: [FLOOR, { t: 'rect', x: 90, y: 122, w: 38, h: 24 }],
    },
    {
      view: 'side',
      hip: [116, 116],
      sh: [126, 80],
      armN: { end: [161, 82], bend: 'down' },
      legN: { end: [140, 146], bend: 'right' },
      legF: { end: [134, 146], bend: 'right' },
      props: [FLOOR, { t: 'rect', x: 90, y: 122, w: 38, h: 24 }],
    },
  ],

  pistolSquat: [
    {
      view: 'side',
      hip: [128, 92],
      sh: [129, 54],
      armN: { end: [165, 62], bend: 'down' },
      legN: { end: [128, 146], bend: 'right' },
      legF: { end: [161, 130], bend: 'up' },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [113, 124],
      sh: [129, 90],
      armN: { end: [165, 94], bend: 'down' },
      legN: { end: [128, 146], bend: 'right' },
      legF: { end: [166, 126], bend: 'up' },
      props: [FLOOR],
    },
  ],

  kneePlank: [
    {
      view: 'side',
      hip: [123.5, 133.5],
      sh: [160, 123],
      armN: { mid: [160, 142], end: [180, 142] },
      legN: { mid: [97.5, 141], end: [75, 126] },
      props: [FLOOR],
    },
  ],

  shoulderTaps: [
    highPlank,
    {
      ...highPlank,
      armN: { end: [179, 113], bend: 'down' },
      armF: { end: [170, 143], bend: 'left' },
    },
  ],

  birdDog: [
    {
      view: 'side',
      hip: [127, 114],
      sh: [164, 106],
      armN: { end: [166, 143], bend: 'left' },
      legN: { mid: [127, 141], end: [100, 142] },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [127, 114],
      sh: [164, 106],
      armN: { end: [202, 102], bend: 'up' },
      armF: { end: [166, 143], bend: 'left' },
      legN: { mid: [127, 141], end: [100, 142] },
      legF: { end: [74, 112], bend: 'up' },
      props: [FLOOR],
    },
  ],

  wallAngels: [
    {
      view: 'front',
      sh: [120, 54],
      hip: [120, 92],
      armL: { mid: [90, 66], end: [86, 47] },
      armR: { mid: [150, 66], end: [154, 47] },
      legL: { end: [110, 146] },
      legR: { end: [130, 146] },
      props: [{ t: 'rect', x: 58, y: 8, w: 124, h: 138, soft: true }, FLOOR],
    },
    {
      view: 'front',
      sh: [120, 54],
      hip: [120, 92],
      armL: { mid: [95, 38], end: [88, 20] },
      armR: { mid: [145, 38], end: [152, 20] },
      legL: { end: [110, 146] },
      legR: { end: [130, 146] },
      props: [{ t: 'rect', x: 58, y: 8, w: 124, h: 138, soft: true }, FLOOR],
    },
  ],

  proneW: [
    {
      view: 'side',
      hip: [110, 138],
      sh: [148, 138],
      head: [165, 136],
      armN: { mid: [136, 141], end: [154, 142] },
      legN: { mid: [83, 138], end: [56, 139] },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [110, 138],
      sh: [146, 126],
      head: [161, 119],
      armN: { mid: [131, 114], end: [149, 108] },
      legN: { mid: [83, 138], end: [56, 139] },
      props: [FLOOR],
    },
  ],

  bandRow: [
    {
      view: 'side',
      hip: [96, 137],
      sh: [97, 99],
      armN: { end: [133, 114], bend: 'down' },
      legN: { end: [150, 137], bend: 'up' },
      props: [
        FLOOR,
        { t: 'line', pts: [[133, 114], [153, 124]], kind: 'band' },
        { t: 'line', pts: [[150, 138], [154, 119]], kind: 'body' },
      ],
    },
    {
      view: 'side',
      hip: [96, 137],
      sh: [97, 99],
      armN: { end: [107, 120], bend: 'left' },
      legN: { end: [150, 137], bend: 'up' },
      props: [
        FLOOR,
        { t: 'line', pts: [[107, 120], [153, 124]], kind: 'band' },
        { t: 'line', pts: [[150, 138], [154, 119]], kind: 'body' },
      ],
    },
  ],

  march: [
    {
      view: 'side',
      hip: [120, 92],
      sh: [120, 54],
      armN: { mid: [112, 71], end: [106, 89] },
      armF: { mid: [130, 70], end: [141, 55] },
      legN: { mid: [147, 92], end: [147, 119] },
      legF: { end: [120, 146], bend: 'right' },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [120, 92],
      sh: [120, 54],
      armN: { mid: [130, 70], end: [141, 55] },
      armF: { mid: [112, 71], end: [106, 89] },
      legN: { end: [120, 146], bend: 'right' },
      legF: { mid: [147, 92], end: [147, 119] },
      props: [FLOOR],
    },
  ],

  jumpingJacks: [
    {
      view: 'front',
      sh: [120, 54],
      hip: [120, 92],
      armL: { mid: [104, 73], end: [102, 92] },
      armR: { mid: [136, 73], end: [138, 92] },
      legL: { end: [114, 146] },
      legR: { end: [126, 146] },
      props: [FLOOR],
    },
    {
      view: 'front',
      sh: [120, 48],
      hip: [120, 86],
      armL: { mid: [93, 34], end: [84, 17] },
      armR: { mid: [147, 34], end: [156, 17] },
      legL: { end: [94, 138] },
      legR: { end: [146, 138] },
      props: [FLOOR],
    },
  ],

  burpee: [
    highPlank,
    {
      view: 'side',
      hip: [120, 84],
      sh: [120, 46],
      armN: { mid: [133, 31], end: [141, 14] },
      armF: { mid: [108, 31], end: [100, 14] },
      legN: { end: [121, 137], bend: 'right' },
      legF: { end: [115, 137], bend: 'right' },
      props: [FLOOR],
    },
  ],

  walk: [
    {
      view: 'side',
      hip: [120, 92],
      sh: [122, 54],
      armN: { end: [108, 88], bend: 'left' },
      armF: { end: [137, 84], bend: 'down' },
      legN: { end: [137, 145], bend: 'right' },
      legF: { end: [100, 145], bend: 'right' },
      props: [FLOOR],
    },
    {
      view: 'side',
      hip: [120, 92],
      sh: [122, 54],
      armN: { end: [137, 84], bend: 'down' },
      armF: { end: [108, 88], bend: 'left' },
      legN: { end: [100, 145], bend: 'right' },
      legF: { end: [137, 145], bend: 'right' },
      props: [FLOOR],
    },
  ],
};
