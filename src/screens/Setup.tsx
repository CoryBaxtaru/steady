import { useState } from 'react';
import { BodyFields, EquipmentFields, TestFields, bodyValid, emptyDraft, profileOf, testValid, type Draft } from '../components/ProfileFields';
import { InstallNotice, RestoreButton } from '../components/DataSafety';
import { dataAtRisk } from '../lib/platform';
import { dateKey } from '../logic/dates';
import { completeSetup } from '../logic/engine';
import { update } from '../store';

const STEPS = [
  {
    title: "Let's set you up",
    text: 'Three quick steps. Everything stays on this phone.',
  },
  {
    title: 'What do you have at home?',
    text: 'Tick what you can use. Nothing ticked is fine: a floor and a wall are enough.',
  },
  {
    title: 'What can you do today?',
    text: "Try each once or give your best guess. Enter 0 if you're not sure. The app adjusts as you train.",
  },
];

export function Setup() {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const valid = step === 0 ? bodyValid(draft) : step === 2 ? testValid(draft) : true;
  const last = step === STEPS.length - 1;

  const next = () => {
    if (!last) {
      setStep(step + 1);
      window.scrollTo(0, 0);
      return;
    }
    const profile = profileOf(draft);
    if (profile) update((s) => completeSetup(s, profile, dateKey()));
  };

  return (
    <main className="setup">
      <div className="setup-steps" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((_, i) => (
          <i key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      <header className="stack">
        <p className="kicker">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="display">{STEPS[step].title}</h1>
        <p className="muted">{STEPS[step].text}</p>
      </header>

      {step === 0 && dataAtRisk() && <InstallNotice hasData={false} />}

      {/* Each step keeps its own inputs mounted only while shown; the draft holds the values. */}
      {step === 0 && <BodyFields key="body" draft={draft} set={set} />}
      {step === 0 && (
        <div className="stack">
          <p className="small muted">Used Steady before?</p>
          <RestoreButton />
        </div>
      )}
      {step === 1 && <EquipmentFields key="equipment" draft={draft} set={set} />}
      {step === 2 && <TestFields key="test" draft={draft} set={set} />}

      <div className="setup-dock">
        {step > 0 && (
          <button className="btn" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        <button className="btn btn-primary" disabled={!valid} onClick={next}>
          {last ? 'Build my plan' : 'Next'}
        </button>
      </div>
    </main>
  );
}
