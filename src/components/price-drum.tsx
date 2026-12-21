import type React from 'react';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type PriceDrumProps = { value: number; label: string; stale?: boolean };

export function PriceDrum({ value, label, stale }: PriceDrumProps) {
  const rounded = Math.max(0, Math.round(value));
  const cells = String(rounded).split('');
  const dots = Math.floor((cells.length - 1) / 3);
  const span = (cells.length * 0.82 + dots * 0.3).toFixed(2);

  return (
    <div
      className="drum"
      data-stale={stale ? 'true' : undefined}
      role="img"
      aria-label={`${label} Rp ${new Intl.NumberFormat('id-ID').format(rounded)}`}
    >
      <span className="drum-currency" aria-hidden="true">
        Rp
      </span>
      <span className="drum-digits" aria-hidden="true" style={{ '--drum-span': span } as React.CSSProperties}>
        {cells.map((char, index) => {
          const fromRight = cells.length - 1 - index;
          return (
            <span className="drum-group" key={'cell-' + index}>
              <span className="drum-cell">
                <span className="drum-strip" style={{ transform: `translateY(${-Number(char) * 10}%)` }}>
                  {DIGITS.map((d) => (
                    <span key={'d-' + d}>{d}</span>
                  ))}
                </span>
              </span>
              {fromRight > 0 && fromRight % 3 === 0 ? <span className="drum-dot">.</span> : null}
            </span>
          );
        })}
      </span>
    </div>
  );
}
