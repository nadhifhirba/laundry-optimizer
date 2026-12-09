'use client';

type WeighStepperProps = {
  kg: number;
  onChange: (kg: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

export function WeighStepper({ kg, onChange, min = 1, max = 15, step = 0.5 }: WeighStepperProps) {
  const clamp = (value: number) => Math.min(max, Math.max(min, Math.round(value * 2) / 2));
  const display = kg.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="stepper" role="group" aria-label="Berat cucian">
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(clamp(kg - step))}
        disabled={kg <= min}
        aria-label="Kurangi setengah kilogram"
      >
        −
      </button>
      <output className="stepper-value figure" aria-live="polite">
        {display}
        <span> kg</span>
      </output>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(clamp(kg + step))}
        disabled={kg >= max}
        aria-label="Tambah setengah kilogram"
      >
        +
      </button>
    </div>
  );
}
