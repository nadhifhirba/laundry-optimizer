'use client';

type WeighControlProps = {
  kg: number;
  onChange: (kg: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

export function WeighControl({ kg, onChange, min = 1, max = 15, step = 0.5 }: WeighControlProps) {
  const clamp = (value: number) => Math.min(max, Math.max(min, Math.round(value * 2) / 2));
  const display = kg.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="weigh">
      <div className="weigh-head">
        <p className="label" id="beban-label">
          Beban cucian
        </p>
        <span className="weigh-value figure">
          {display}
          <span>kg</span>
        </span>
      </div>
      <div className="weigh-row">
        <button
          type="button"
          className="weigh-step"
          onClick={() => onChange(clamp(kg - step))}
          disabled={kg <= min}
          aria-label="Kurangi setengah kilogram"
        >
          −
        </button>
        <input
          type="range"
          className="weigh-rail"
          min={min}
          max={max}
          step={step}
          value={kg}
          aria-labelledby="beban-label"
          aria-valuetext={`${display} kilogram`}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <button
          type="button"
          className="weigh-step"
          onClick={() => onChange(clamp(kg + step))}
          disabled={kg >= max}
          aria-label="Tambah setengah kilogram"
        >
          +
        </button>
      </div>
      <div className="weigh-scale" aria-hidden="true">
        <span>{min} kg</span>
        <span>8 kg</span>
        <span>{max} kg</span>
      </div>
    </div>
  );
}
