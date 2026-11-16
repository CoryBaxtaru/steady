import { useEffect, useState } from 'react';
import type { Settings } from '../types';

let audio: AudioContext | null = null;

/**
 * Browsers only allow sound after a tap. Call this from a tap handler
 * (starting a workout, logging a set) so the rest timer can beep later.
 */
export function unlockAudio(): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio ??= new Ctor();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    audio = null;
  }
}

function beep(count: number, freq: number): void {
  if (!audio || audio.state !== 'running') return;
  const start = audio.currentTime + 0.02;
  for (let i = 0; i < count; i++) {
    const t = start + i * 0.28;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = i === count - 1 ? freq * 1.33 : freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }
}

function buzz(pattern: number[]): void {
  try {
    // Not available on iPhone; Android phones vibrate.
    navigator.vibrate?.(pattern);
  } catch {
    // ignore
  }
}

/** Sound and/or vibration, respecting the user's settings. */
export function signal(kind: 'restDone' | 'holdDone', settings: Settings): void {
  if (settings.sound) beep(kind === 'restDone' ? 3 : 2, kind === 'restDone' ? 740 : 880);
  if (settings.vibration) buzz(kind === 'restDone' ? [220, 120, 220, 120, 400] : [200, 100, 200]);
}

/** Keeps the phone screen on while `active` is true (where the browser supports it). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) void l.release();
        else lock = l;
      } catch {
        // Denied (low battery, etc.). Nothing to do.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };

    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, [active]);
}

/** Re-renders every `ms` while `running` and returns the current time. */
export function useNow(running: boolean, ms = 250): number {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setT(Date.now());
    const id = setInterval(() => setT(Date.now()), ms);
    return () => clearInterval(id);
  }, [running, ms]);
  return t;
}
