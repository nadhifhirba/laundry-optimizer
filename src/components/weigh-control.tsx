'use client';

import { MAX_KG } from '@/lib/format';

type FieldProps = {
  id: string;
  text: string;
  error: string | null;
  onText: (text: string) => void;
  className?: string;
};

export function WeighField({ id, text, error, onText, className = 'stepper-field' }: FieldProps) {
  return (
    <span className={className} data-invalid={error ? 'true' : undefined}>
      <input
        id={id}
        className="stepper-input figure"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(event) => onText(event.target.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
      />
      <span className="stepper-unit" aria-hidden="true">
        kg
      </span>
    </span>
  );
}

type WeighStepperProps = {
  id: string;
  text: string;
  shown: number;
  error: string | null;
  atMax: boolean;
  atMin: boolean;
  onText: (text: string) => void;
  onStep: (kg: number) => void;
  fieldInDial?: boolean;
};

export function WeighStepper({ id, text, shown, error, atMax, atMin, onText, onStep, fieldInDial }: WeighStepperProps) {
  return (
    <div className="weigh" data-split={fieldInDial ? 'true' : undefined}>
      <div className="weigh-head">
        <label className="weigh-label" htmlFor={id}>
          Berat cucian
        </label>
        <span className="weigh-limit">
          maks <span className="figure">{MAX_KG}</span>&nbsp;kg
        </span>
      </div>
      <p className="weigh-hint" id={`${id}-hint`}>
        {fieldInDial ? 'Ketik angkanya di timbangan, atau pakai − dan +' : 'Ketik angkanya atau pakai − dan +'}
      </p>
      <div className="stepper" role="group" aria-label="Atur berat cucian">
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onStep(shown - 0.5)}
          disabled={atMin}
          aria-label="Kurangi setengah kilogram"
        >
          −
        </button>
        {fieldInDial ? null : <WeighField id={id} text={text} error={error} onText={onText} />}
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onStep(shown + 0.5)}
          disabled={atMax}
          aria-label="Tambah setengah kilogram"
        >
          +
        </button>
      </div>
      {error ? (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
