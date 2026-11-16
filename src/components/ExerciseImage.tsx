import { useEffect, useState } from 'react';
import { ILLUSTRATIONS } from '../data/illustrations';
import type { Exercise } from '../types';
import { Figure } from './Figure';

// Vite turns every bundled photo into a hashed URL; the service worker caches them all.
const PHOTOS = import.meta.glob<string>('../assets/exercises/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

function photoUrl(id: string, frame: number): string | undefined {
  return PHOTOS[`../assets/exercises/${id}-${frame}.webp`];
}

const FLIP_MS = 1100;

interface Props {
  ex: Exercise;
  /** Small static version for lists. */
  thumb?: boolean;
}

/**
 * Shows the movement: two photos (or two drawn poses) that flip back and
 * forth between the start and end position.
 */
export function ExerciseImage({ ex, thumb }: Props) {
  const photos = ex.photo
    ? (ex.photoFrames ?? [0, 1]).map((n) => photoUrl(ex.photo!, n)).filter((u): u is string => Boolean(u))
    : [];
  const poses = ex.drawing ? (ILLUSTRATIONS[ex.drawing] ?? []) : [];
  const count = photos.length || poses.length;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    setFrame(0);
    if (thumb || count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % count), FLIP_MS);
    return () => clearInterval(id);
  }, [ex.id, thumb, count]);

  const shown = Math.min(frame, Math.max(0, count - 1));
  const cls = thumb ? 'ex-img thumb' : 'ex-img';

  if (photos.length) {
    if (thumb) {
      return (
        <div className={cls}>
          <img src={photos[photos.length - 1]} alt="" loading="lazy" decoding="async" />
        </div>
      );
    }
    return (
      <div className={cls} role="img" aria-label={`${ex.name}: how the movement looks`}>
        {photos.map((src, i) => (
          <img key={src} src={src} alt="" style={{ opacity: i === shown ? 1 : 0 }} decoding="async" />
        ))}
      </div>
    );
  }

  return (
    <div className={cls} role="img" aria-label={thumb ? undefined : `${ex.name}: how the movement looks`}>
      {poses[shown] && <Figure pose={poses[shown]} />}
    </div>
  );
}
