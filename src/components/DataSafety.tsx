import { useRef } from 'react';
import { saveBackup } from '../lib/backup';
import { importJson } from '../store';
import { Icon } from './Icon';
import { toast } from './ui';

export function BackupButton() {
  return (
    <button
      className="btn btn-block"
      onClick={() => {
        void saveBackup().then((ok) => ok && toast('Backup saved'));
      }}
    >
      <Icon name="export" />
      Save a backup file
    </button>
  );
}

export function RestoreButton({ onRestored }: { onRestored?: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const restore = async (file: File | undefined) => {
    if (!file) return;
    const ok = importJson(await file.text());
    toast(ok ? 'Backup restored' : "That file isn't a Steady backup");
    if (ok) onRestored?.();
  };
  return (
    <>
      <button className="btn btn-block" onClick={() => ref.current?.click()}>
        <Icon name="import" />
        Restore from a backup
      </button>
      <input
        ref={ref}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          void restore(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </>
  );
}

/** Shown in an iPhone browser tab, where saved data gets deleted after a week away. */
export function InstallNotice({ hasData }: { hasData: boolean }) {
  return (
    <section className="card stack" aria-label="Keep your progress">
      <h2 className="title">{hasData ? 'Your progress can be deleted here' : 'Add this to your home screen first'}</h2>
      <p className="small muted">
        iPhone browsers erase what a website saved after about 7 days without a visit. The home-screen app is exempt from that rule.
      </p>
      <ol className="steps">
        {hasData && <li>Save a backup file with the button below.</li>}
        <li>Tap your browser's Share button, then "Add to Home Screen". If you see "Open as Web App", leave it on.</li>
        <li>
          {hasData
            ? 'Open Steady from the new icon and choose "Restore from a backup".'
            : 'Open Steady from the new icon and do the setup there. It does not share data with this tab.'}
        </li>
      </ol>
      {hasData && <BackupButton />}
    </section>
  );
}

export function BackupReminder() {
  return (
    <section className="card stack" aria-label="Backup reminder">
      <h2 className="title">Time for a backup</h2>
      <p className="small muted">Your progress is only on this phone. A backup file lets you get it back if it is ever lost.</p>
      <BackupButton />
    </section>
  );
}
