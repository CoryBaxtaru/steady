import { useState } from 'react';
import { BackupButton, RestoreButton } from '../components/DataSafety';
import { Icon } from '../components/Icon';
import { BodyFields, EquipmentFields, TestFields, draftOf, profileOf, type Draft } from '../components/ProfileFields';
import { Segmented, Sheet, Switch, toast } from '../components/ui';
import { config } from '../config';
import { dateKey } from '../logic/dates';
import { rerunPlacement, updateProfile, updateSettings } from '../logic/engine';
import { blockedTags, bmi } from '../logic/selection';
import { getState, resetAll, update, useAppState } from '../store';

export function Profile() {
  const state = useAppState();
  const profile = state.profile!;
  const [draft, setDraft] = useState<Draft>(() => draftOf(profile));
  const [formKey, setFormKey] = useState(0);
  const [confirm, setConfirm] = useState<'reset' | 'replace' | null>(null);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const next = profileOf(draft);
  const dirty = JSON.stringify(next) !== JSON.stringify(profile);
  const restricted = blockedTags(profile.weightKg, profile.heightCm).length > 0;
  const rule = config.weightRules.highImpact;

  const save = () => {
    if (!next) return;
    update((s) => updateProfile(s, next, dateKey()));
    toast('Profile saved');
  };

  const showRestored = () => {
    const restored = getState().profile;
    if (restored) setDraft(draftOf(restored));
    setFormKey((k) => k + 1);
  };

  return (
    <main className={dirty ? 'screen has-dock' : 'screen'}>
      <header className="stack" style={{ gap: 8 }}>
        <p className="kicker">Profile</p>
        <h1 className="display">You</h1>
        <p className="muted">
          BMI {bmi(profile.weightKg, profile.heightCm).toFixed(1)} ·{' '}
          {restricted
            ? `joint-friendly mode on (over ${rule.maxWeightKg} kg or BMI ${rule.maxBmi})`
            : 'all exercise types available'}
        </p>
      </header>

      <section key={`body-${formKey}`}>
        <div className="section-head">
          <h2 className="title">Body</h2>
        </div>
        <BodyFields draft={draft} set={set} />
      </section>

      <section>
        <div className="section-head">
          <h2 className="title">Equipment</h2>
        </div>
        <EquipmentFields draft={draft} set={set} />
      </section>

      <section key={`test-${formKey}`}>
        <div className="section-head">
          <h2 className="title">Ability test</h2>
        </div>
        <TestFields draft={draft} set={set} />
        <p className="small muted" style={{ margin: '16px 0 12px' }}>
          Saving new test numbers does not move your current exercises. To start over from these numbers, use the button below.
        </p>
        <button className="btn btn-block" disabled={!next} onClick={() => setConfirm('replace')}>
          <Icon name="swap" />
          Re-place me from this test
        </button>
      </section>

      <section>
        <div className="section-head">
          <h2 className="title">Workout</h2>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <div className="field">
            <span className="field-label">Rest between sets</span>
            <Segmented
              label="Rest between sets"
              value={state.settings.restSec}
              onChange={(v) => update((s) => updateSettings(s, { restSec: v }))}
              options={[30, 45, 60, 90, 120].map((v) => ({ value: v, label: `${v} s` }))}
            />
          </div>
          <Switch
            label="Sound"
            hint="Beep when a rest or hold timer ends"
            checked={state.settings.sound}
            onChange={(v) => update((s) => updateSettings(s, { sound: v }))}
          />
          <Switch
            label="Vibration"
            hint="Android only. iPhones don't allow it for web apps."
            checked={state.settings.vibration}
            onChange={(v) => update((s) => updateSettings(s, { vibration: v }))}
          />
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2 className="title">Your data</h2>
        </div>
        <p className="small muted" style={{ marginBottom: 12 }}>
          Everything is stored on this phone only. Save a backup now and then: clearing your browser data, or deleting the app on an iPhone, erases it. In an iPhone browser tab it is also erased after about 7 days without a visit, so use the home-screen app.
        </p>
        <div className="stack">
          <BackupButton />
          <RestoreButton onRestored={showRestored} />
          <button className="btn btn-block btn-danger" onClick={() => setConfirm('reset')}>
            <Icon name="trash" />
            Erase everything
          </button>
        </div>
      </section>

      {dirty && (
        <div className="dock">
          <button className="btn btn-primary btn-block" disabled={!next} onClick={save}>
            Save changes
          </button>
        </div>
      )}

      <Sheet open={confirm === 'replace'} onClose={() => setConfirm(null)} title="Start over from the test?">
        <p className="muted">
          Every chain goes back to the level your ability test suggests. Your history, streak and weight log stay as they are.
        </p>
        <button
          className="btn btn-primary btn-block"
          onClick={() => {
            if (next) update((s) => rerunPlacement(updateProfile(s, next, dateKey())));
            setConfirm(null);
            toast('Exercises re-placed');
          }}
        >
          Re-place me
        </button>
        <button className="btn btn-block" onClick={() => setConfirm(null)}>
          Cancel
        </button>
      </Sheet>

      <Sheet open={confirm === 'reset'} onClose={() => setConfirm(null)} title="Erase everything?">
        <p className="muted">
          This deletes your profile, history, streak and weight log from this phone. It cannot be undone unless you saved a backup file.
        </p>
        <button className="btn btn-block btn-danger" onClick={resetAll}>
          Yes, erase everything
        </button>
        <button className="btn btn-primary btn-block" onClick={() => setConfirm(null)}>
          Keep my data
        </button>
      </Sheet>
    </main>
  );
}
