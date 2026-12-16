'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MAX_KG, MIN_KG, parseKg } from '@/lib/format';

function toText(kg: number) {
  return kg.toFixed(1).replace('.', ',');
}

export function useWeight(initial: number) {
  const [text, setText] = useState(toText(initial));
  const [shown, setShown] = useState(initial);
  const parsed = useMemo(() => parseKg(text), [text]);

  useEffect(() => {
    if (parsed.kg !== null) setShown(parsed.kg);
  }, [parsed.kg]);

  const setKg = useCallback((kg: number) => {
    const next = Math.min(MAX_KG, Math.max(MIN_KG, Math.round(kg * 10) / 10));
    setText(toText(next));
  }, []);

  const typed = Number(text.trim().replace(',', '.'));
  const atMax = Number.isFinite(typed) && text.trim() !== '' ? typed >= MAX_KG : shown >= MAX_KG;
  const atMin = Number.isFinite(typed) && text.trim() !== '' ? typed <= MIN_KG : shown <= MIN_KG;

  const over = Number.isFinite(typed) && text.trim() !== '' && typed > MAX_KG;
  const dialKg = over ? MAX_KG : shown;

  return { text, setText, setKg, shown, dialKg, atMax, atMin, valid: parsed.kg !== null, error: parsed.error };
}
