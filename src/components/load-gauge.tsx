type LoadGaugeProps = { load: number; capacity: number; kg: number; ok: boolean; stale?: boolean };

export function LoadGauge({ load, capacity, kg, ok, stale }: LoadGaugeProps) {
  const used = Math.min(100, (load / capacity) * 100);
  const yours = Math.max(0, Math.min(100 - used, (kg / capacity) * 100));
  return (
    <span className="gauge" aria-hidden="true">
      <span className="gauge-fill" style={{ width: `${used}%` }} />
      {used < 100 && !stale ? (
        <span
          className="gauge-yours"
          data-fit={ok ? 'true' : 'false'}
          style={{ left: `${used}%`, width: `${Math.max(yours, 1.5)}%` }}
        />
      ) : null}
    </span>
  );
}
