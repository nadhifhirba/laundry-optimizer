const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function PriceDrum({ value, label }: { value: number; label: string }) {
  const rounded = Math.max(0, Math.round(value));
  const text = String(rounded).padStart(1, '0');
  const lead = text.length - String(rounded).length;
  const cells = text.split('');

  return (
    <div className="drum" role="img" aria-label={`${label} Rp ${new Intl.NumberFormat('id-ID').format(rounded)}`}>
      <span className="drum-currency" aria-hidden="true">
        Rp
      </span>
      <span className="drum-digits" aria-hidden="true">
        {cells.map((char, index) => {
          const fromRight = cells.length - 1 - index;
          return (
            <span className="drum-group" key={'cell-' + index}>
              <span className="drum-cell" data-dim={index < lead ? 'true' : undefined}>
                <span className="drum-strip" style={{ transform: `translateY(${-Number(char) * 10}%)` }}>
                  {DIGITS.map((d) => (
                    <span key={d}>{d}</span>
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
