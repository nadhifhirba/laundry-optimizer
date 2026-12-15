'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MAX_KG, MIN_KG, formatNumber } from '@/lib/format';

const START_DEG = -120;
const SWEEP_DEG = 240;
const C = 180;

function angleOf(kg: number) {
  const clamped = Math.min(Math.max(kg, 0), MAX_KG);
  return START_DEG + (clamped / MAX_KG) * SWEEP_DEG;
}

function pointAt(radius: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: C + radius * Math.sin(rad), y: C - radius * Math.cos(rad) };
}

function arcPath(radius: number, kg: number) {
  const end = angleOf(kg);
  const start = pointAt(radius, START_DEG);
  const stop = pointAt(radius, end);
  const largeArc = end - START_DEG > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${stop.x.toFixed(2)} ${stop.y.toFixed(2)}`;
}

const ticks = Array.from({ length: MAX_KG * 2 + 1 }, (_, index) => {
  const kg = index / 2;
  return { kg, major: Number.isInteger(kg), deg: angleOf(kg) };
});

type ScaleDialProps = {
  kg: number;
  onChange: (kg: number) => void;
  caption?: string;
  withField?: boolean;
};

export function ScaleDial({ kg, onChange, caption, withField }: ScaleDialProps) {
  const ref = useRef<SVGSVGElement>(null);
  const moved = useRef(false);
  const [dragging, setDragging] = useState(false);
  const angle = angleOf(kg);
  const display = formatNumber(kg);

  const fromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (Math.abs(deg) > -START_DEG) deg = deg > 0 ? -START_DEG : START_DEG;
    const raw = ((deg - START_DEG) / SWEEP_DEG) * MAX_KG;
    onChange(Math.min(MAX_KG, Math.max(MIN_KG, Math.round(raw * 2) / 2)));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const up = event.key === 'ArrowRight' || event.key === 'ArrowUp';
    const down = event.key === 'ArrowLeft' || event.key === 'ArrowDown';
    if (!up && !down) return;
    event.preventDefault();
    onChange(Math.min(MAX_KG, Math.max(MIN_KG, kg + (up ? 0.5 : -0.5))));
  };

  return (
    <svg
      ref={ref}
      className="dial"
      data-dragging={dragging ? 'true' : undefined}
      data-at-max={kg >= MAX_KG ? 'true' : undefined}
      viewBox="0 0 360 360"
      role="slider"
      tabIndex={0}
      aria-label={`Berat cucian${caption ? ', ' + caption : ''}`}
      aria-valuemin={MIN_KG}
      aria-valuemax={MAX_KG}
      aria-valuenow={kg}
      aria-valuetext={`${display} kilogram`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        moved.current = false;
        setDragging(true);
        if (event.pointerType !== 'touch') fromPointer(event);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        moved.current = true;
        fromPointer(event);
      }}
      onPointerUp={(event) => {
        setDragging(false);
        if (event.pointerType === 'touch' && !moved.current) fromPointer(event);
      }}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={onKey}
    >
      <circle className="dial-ring" cx={C} cy={C} r={178} />
      <circle className="dial-face" cx={C} cy={C} r={166} />
      <path className="dial-track" d={arcPath(150, MAX_KG)} />
      <path className="dial-arc" d={arcPath(150, kg)} />

      {ticks.map((tick) => (
        <line
          key={'tick-' + tick.kg}
          className={tick.major ? 'dial-tick dial-tick-major' : 'dial-tick'}
          x1={C}
          y1={C - 136}
          x2={C}
          y2={tick.major ? C - 116 : C - 126}
          transform={`rotate(${tick.deg} ${C} ${C})`}
        />
      ))}

      {ticks
        .filter((tick) => tick.kg % 3 === 0)
        .map((tick) => {
          const p = pointAt(92, tick.deg);
          return (
            <text key={'num-' + tick.kg} className="dial-num" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle">
              {tick.kg}
            </text>
          );
        })}
      {withField ? (
        <rect className="dial-plate" x={90} y={241} width={180} height={54} rx={4} />
      ) : (
        <text className="dial-unit" x={C} y={262} textAnchor="middle">
          kg
        </text>
      )}

      <circle
        className="dial-stop"
        cx={pointAt(150, START_DEG + SWEEP_DEG + 4).x}
        cy={pointAt(150, START_DEG + SWEEP_DEG + 4).y}
        r={7}
      />

      <g className="dial-needle" style={{ transform: `rotate(${angle}deg)` }}>
        <polygon points={`${C - 6},${C} ${C + 6},${C} ${C},${C - 140}`} />
      </g>
      <circle className="dial-hub" cx={C} cy={C} r={14} />

    </svg>
  );
}
