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

  return { text, setText, setKg, shown, valid: parsed.kg !== null, error: parsed.error };
}
