import { useEffect, useRef, useState } from 'react';
const STEPS = [
  [
    'Choose a ticker',
    'Enter a symbol or choose one of the example tickers. Search suggestions come from the symbol lookup service.',
  ],
  [
    'Follow the evidence',
    'Tools report their results as they respond. A source can be available, cached, or unavailable. No fake percentage or time estimate is shown.',
  ],
  [
    'Inspect the two sides',
    'Compare the bull and bear cases. Expand an evidence item to see the values, thresholds, or news information actually provided by the source.',
  ],
  [
    'Read the verdict',
    'The bull-case score reflects bullish evidence; model confidence is a separate algorithmic measure. Review conflicting evidence before drawing conclusions.',
  ],
];
export default function TutorialModal({ onClose }) {
  const dialog = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => {
      if (node.open) node.close();
    };
  }, []);
  const close = () => {
    try {
      localStorage.setItem('finsight-tutorial-seen', '1');
    } catch {
      /* Storage unavailable. */
    }
    onClose();
  };
  return (
    <dialog
      ref={dialog}
      className="research-guide-dialog"
      aria-labelledby="guide-title"
      onCancel={close}
    >
      <div className="research-section-heading">
        <span className="research-muted">
          Getting started · {step + 1} of {STEPS.length}
        </span>
        <button className="workspace-icon" onClick={close} aria-label="Close guide">
          ×
        </button>
      </div>
      <h2 id="guide-title">{STEPS[step][0]}</h2>
      <p>{STEPS[step][1]}</p>
      <div className="research-guide-actions">
        <button
          type="button"
          className="research-button"
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className="research-button primary"
          onClick={() => (step < STEPS.length - 1 ? setStep((s) => s + 1) : close())}
        >
          {step === STEPS.length - 1 ? 'Done' : 'Next'}
        </button>
      </div>
    </dialog>
  );
}
