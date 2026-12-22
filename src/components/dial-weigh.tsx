'use client';

import { MAX_KG } from '@/lib/format';

const SHORT: Record<string, string> = {
  isi: 'isi beratnya',
  angka: 'pakai angka',
  nol: 'tidak boleh nol',
  minus: 'tidak boleh minus',
  minimal: 'minimal 1 kg',
  maksimal: `maksimal ${MAX_KG} kg`,
};

function shortError(error: string) {
  const lower = error.toLowerCase();
  if (lower.startsWith('isi')) return SHORT.isi;
  if (lower.includes('angka')) return SHORT.angka;
  if (lower.includes('nol')) return SHORT.nol;
  if (lower.includes('minus')) return SHORT.minus;
  if (lower.startsWith('minimal')) return SHORT.minimal;
  return SHORT.maksimal;
}

type DialWeighProps = {
  id: string;
  text: string;
  shown: number;
  error: string | null;
  atMax: boolean;
  atMin: boolean;
  onText: (text: string) => void;
  onStep: (kg: number) => void;
};

export function DialWeigh({ id, text, shown, error, atMax, atMin, onText, onStep }: DialWeighProps) {
  return (
    <>
      <label className="dial-label" htmlFor={id}>
        <span className="dial-label-name">Berat cucian</span>
        <span className="dial-label-rule" data-error={error ? 'true' : undefined} aria-hidden="true">
          {error ? shortError(error) : `maks ${MAX_KG} kg`}
        </span>
      </label>
      <div className="dial-weigh" role="group" aria-label="Atur berat cucian" data-invalid={error ? 'true' : undefined}>
        <button
          type="button"
          className="dial-step"
          onClick={() => onStep(shown - 0.5)}
          disabled={atMin}
          aria-label="Kurangi setengah kilogram"
        >
          −
        </button>
        <span
          className="dial-field"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget || (event.target as HTMLElement).classList.contains('dial-field-unit')) {
              event.preventDefault();
              document.getElementById(id)?.focus();
            }
          }}
        >
          <input
            id={id}
            className="dial-input figure"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onChange={(event) => onText(event.target.value)}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={`${id}-rule${error ? ` ${id}-error` : ''}`}
          />
          <span className="dial-field-unit" aria-hidden="true">
            kg
          </span>
        </span>
        <button
          type="button"
          className="dial-step"
          onClick={() => onStep(shown + 0.5)}
          disabled={atMax}
          aria-label="Tambah setengah kilogram"
        >
          +
        </button>
      </div>
      <span className="sr-only" id={`${id}-rule`}>
        Maksimal {MAX_KG} kg per pesanan.
      </span>
      <span className="sr-only" id={`${id}-error`} role="alert">
        {error ?? ''}
      </span>
    </>
  );
}
