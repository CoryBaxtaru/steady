import { dateKey } from '../logic/dates';
import { markBackup } from '../logic/engine';
import { exportJson, update } from '../store';
import { isIos } from './platform';

/**
 * Saves a backup file. On iPhone this opens the share sheet ("Save to Files"),
 * because plain downloads are unreliable in home-screen apps there.
 * Returns false when the user cancelled. Call it straight from a tap.
 */
export async function saveBackup(): Promise<boolean> {
  const today = dateKey();
  const file = new File([exportJson(today)], `steady-backup-${today}.json`, { type: 'application/json' });

  if (isIos() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      update((s) => markBackup(s, today));
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Sharing failed for another reason: fall back to a download.
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  update((s) => markBackup(s, today));
  return true;
}
