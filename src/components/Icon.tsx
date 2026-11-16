const PATHS = {
  today: 'M6 8v8M3 10.5v3M18 8v8M21 10.5v3M6 12h12',
  library: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  progress: 'M4 18l5-6 4 3 7-9M15 6h5v5',
  profile: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c1.4-3.3 4.2-5 7.5-5s6.1 1.7 7.5 5',
  flame: 'M12 3c.6 3.2 4.5 5.2 4.5 9.6a4.5 4.5 0 01-9 0c0-1.6.7-2.8 1.7-3.8.4 1.2 1 1.8 1.8 2.2C10.6 8.600 11 6 12 3z',
  lock: 'M7.5 11V8a4.5 4.5 0 019 0v3M6 11h12v9H6z',
  check: 'M5 12.5l4.5 4.5L19 7.500',
  x: 'M6 6l12 12M18 6L6 18',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5.5M12 7.500v.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  up: 'M12 19V5M6 11l6-6 6 6',
  back: 'M12 5v14M6 13l6 6 6-6',
  swap: 'M7 8h11l-3-3M17 16H6l3 3',
  skip: 'M6 5l9 7-9 7zM18.500 5v14',
  scale: 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8.500 9a5 5 0 017 0M12 8v3',
  export: 'M12 15V4M7 9l5-5 5 5M5 20h14',
  import: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  left: 'M15 6l-6 6 6 6',
} as const;

const FILLED = {
  play: 'M8 5.500v13a.5.5 0 00.76.43l10.500-6.500a.5.5 0 000-.86L8.760 5.070A.5.5 0 008 5.500z',
  stop: 'M7 6h10a1 1 0 011 1v10a1 1 0 01-1 1H7a1 1 0 01-1-1V7a1 1 0 011-1z',
} as const;

export type IconName = keyof typeof PATHS | keyof typeof FILLED;

export function Icon({ name }: { name: IconName }) {
  const filled = name in FILLED;
  const d = filled ? FILLED[name as keyof typeof FILLED] : PATHS[name as keyof typeof PATHS];
  return (
    <svg className={filled ? 'icon fill' : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
