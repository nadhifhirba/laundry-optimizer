const MAX_KG = 15;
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
  if (kg <= 0.01) return '';
  const start = pointAt(radius, START_DEG);
  const stop = pointAt(radius, end);
  const largeArc = end - START_DEG > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${stop.x.toFixed(2)} ${stop.y.toFixed(2)}`;
}

const ticks = Array.from({ length: MAX_KG * 2 + 1 }, (_, index) => {
  const kg = index / 2;
  return { kg, major: Number.isInteger(kg), deg: angleOf(kg) };
});

export function ScaleDial({ kg, caption }: { kg: number; caption?: string }) {
  const angle = angleOf(kg);
  const display = kg.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <svg
      className="dial"
      viewBox="0 0 360 360"
      role="img"
      aria-label={`Timbangan menunjukkan ${display} kilogram${caption ? ', ' + caption : ''}`}
    >
      <circle className="dial-ring" cx={C} cy={C} r={176} />
      <circle className="dial-face" cx={C} cy={C} r={168} />

      {ticks.map((tick) => (
        <line
          key={'tick-' + tick.kg}
          className={tick.major ? 'dial-tick dial-tick-major' : 'dial-tick'}
          x1={C}
          y1={C - 156}
          x2={C}
          y2={tick.major ? C - 138 : C - 148}
          transform={`rotate(${tick.deg} ${C} ${C})`}
        />
      ))}

      {ticks
        .filter((tick) => tick.kg % 2 === 0)
        .map((tick) => {
          const p = pointAt(120, tick.deg);
          return (
            <text
              key={'num-' + tick.kg}
              className={tick.major ? 'dial-num dial-num-major' : 'dial-num'}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {tick.kg}
            </text>
          );
        })}

      <path className="dial-arc" d={arcPath(158, kg)} />

      <g className="dial-needle" style={{ transform: `rotate(${angle}deg)` }}>
        <line x1={C} y1={C + 30} x2={C} y2={C - 150} />
      </g>
      <line className="dial-tail" x1={C} y1={C} x2={C} y2={C + 26} />
      <circle className="dial-hub" cx={C} cy={C} r={9} />
      <circle className="dial-hub-in" cx={C} cy={C} r={3} />

      <rect className="dial-plate" x={104} y={244} width={152} height={48} />
      <text className="dial-plate-text" x={C} y={268} textAnchor="middle" dominantBaseline="middle">
        {display} kg
      </text>
    </svg>
  );
}
