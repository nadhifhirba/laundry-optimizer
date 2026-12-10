'use client';

import { MAX_KG, MIN_KG } from '@/lib/format';

type WeighStepperProps = {
  id: string;
  text: string;
  shown: number;
  error: string | null;
  onText: (text: string) => void;
  onStep: (kg: number) => void;
};

export function WeighStepper({ id, text, shown, error, onText, onStep }: WeighStepperProps) {
  const errorId = `${id}-error`;
  return (
    <div className="weigh">
      <label className="weigh-label" htmlFor={id}>
        Berat cucian
      </label>
      <div className="stepper" role="group" aria-label="Atur berat cucian">
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onStep(shown - 0.5)}
          disabled={shown <= MIN_KG}
          aria-label="Kurangi setengah kilogram"
        >
          −
        </button>
        <span className="stepper-field" data-invalid={error ? 'true' : undefined}>
          <input
            id={id}
            className="stepper-input figure"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onChange={(event) => onText(event.target.value)}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <span className="stepper-unit" aria-hidden="true">
            kg
          </span>
        </span>
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onStep(shown + 0.5)}
          disabled={shown >= MAX_KG}
          aria-label="Tambah setengah kilogram"
        >
          +
        </button>
      </div>
      {error ? (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
