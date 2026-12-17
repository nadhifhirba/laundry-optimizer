'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { LoadGauge } from '@/components/load-gauge';
import { PriceDrum } from '@/components/price-drum';
import { ScaleDial } from '@/components/scale-dial';
import { useWeight } from '@/components/use-weight';
import { WeighField, WeighStepper } from '@/components/weigh-control';
import { formatAmount, formatDistance, formatHours, formatKg, formatRupiah } from '@/lib/format';
import { bestPick, distanceKm, fits, formatTurnaround, remainingKg, statusLabel, valueCost } from '@/lib/laundry';
import { useLaundryStore } from '@/lib/store';
import { areas, type Area, type Laundry } from '@/lib/seed';

const NOTIFY_KEY = 'timbang-kabari';

type SortKey = 'best' | 'price' | 'distance' | 'rating';

const sorts: { key: SortKey; label: string }[] = [
  { key: 'best', label: 'Terbaik' },
  { key: 'price', label: 'Termurah' },
  { key: 'distance', label: 'Terdekat' },
  { key: 'rating', label: 'Rating' },
];

function serviceLine(laundry: Laundry) {
  const parts = [`Selesai ${formatTurnaround(laundry.regular_hours)}`];
  if (laundry.express) {
    parts.push(
      `express ${formatTurnaround(laundry.express.hours)} +${formatRupiah(laundry.express.surcharge)}/kg`,
    );
  }
  parts.push(laundry.pickup_fee ? `antar-jemput ${formatRupiah(laundry.pickup_fee)}` : 'antar-jemput gratis');
  return parts.join(', ');
}

export default function HomePage() {
  const laundries = useLaundryStore((s) => s.laundries);
  const weight = useWeight(6.5);
  const kg = weight.shown;
  const [area, setArea] = useState<Area>('Jakarta Pusat');
  const [sortKey, setSortKey] = useState<SortKey>('best');
  const [onlyFit, setOnlyFit] = useState(false);
  const [notify, setNotify] = useState<string[]>([]);

  useEffect(() => {
    try {
      setNotify(JSON.parse(localStorage.getItem(NOTIFY_KEY) || '[]') as string[]);
    } catch {
      setNotify([]);
    }
  }, []);

  const toggleNotify = (id: string) => {
    setNotify((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem(NOTIFY_KEY, JSON.stringify(next));
      return next;
    });
  };

  const origin = areas.find((item) => item.name === area) ?? areas[0];
  const inArea = useMemo(
    () =>
      laundries
        .filter((laundry) => laundry.area === area)
        .map((laundry) => ({ laundry, dist: distanceKm(origin.lat, origin.lng, laundry.lat, laundry.lng) })),
    [laundries, area, origin.lat, origin.lng],
  );

  const best = useMemo(() => bestPick(inArea.map((item) => item.laundry), kg), [inArea, kg]);
  const fitCount = inArea.filter((item) => fits(item.laundry, kg)).length;
  const fitting = inArea.filter((item) => fits(item.laundry, kg)).map((item) => item.laundry);
  const fitPrices = fitting.map((laundry) => laundry.price_per_kg * kg);
  const freePickup = fitting.filter((laundry) => laundry.pickup_fee === 0).length;
  const fastest = fitting.length ? Math.min(...fitting.map((laundry) => laundry.express?.hours ?? laundry.regular_hours)) : 0;

  const results = useMemo(() => {
    const list = inArea.filter((item) => !onlyFit || fits(item.laundry, kg));
    return [...list].sort((a, b) => {
      const fa = fits(a.laundry, kg) ? 0 : 1;
      const fb = fits(b.laundry, kg) ? 0 : 1;
      if (sortKey === 'best') return fa - fb || valueCost(a.laundry) - valueCost(b.laundry);
      if (sortKey === 'price') return a.laundry.price_per_kg - b.laundry.price_per_kg;
      if (sortKey === 'rating') return b.laundry.rating - a.laundry.rating;
      return a.dist - b.dist;
    });
  }, [inArea, onlyFit, sortKey, kg]);

  return (
    <>
      <section className="floor floor-home" aria-labelledby="judul">
        <h1 className="floor-title" id="judul">
          Timbang dulu, baru&nbsp;pilih.
        </h1>

        <div className="rig">
          <div className="rig-dial" data-stale={weight.valid ? undefined : 'true'}>
            <ScaleDial kg={weight.dialKg} onChange={weight.setKg} withField />
            <WeighField
              id="berat"
              className="dial-field"
              text={weight.text}
              error={weight.error}
              onText={weight.setText}
            />
          </div>
          <WeighStepper
            id="berat"
            text={weight.text}
            shown={weight.shown}
            error={weight.error}
            atMax={weight.atMax}
            atMin={weight.atMin}
            onText={weight.setText}
            onStep={weight.setKg}
            fieldInDial
          />

          <section className="tally" aria-labelledby="ringkasan">
            <h2 className="tally-title" id="ringkasan">
              Ringkasan pesanan
            </h2>
            <dl className="tally-lines">
              <div>
                <dt>Berat</dt>
                <dd className="figure">{weight.valid ? formatKg(kg) : 'Belum benar'}</dd>
              </div>
              <div>
                <dt>Lokasi</dt>
                <dd>{area}</dd>
              </div>
              <div>
                <dt>Laundry yang muat</dt>
                <dd className="figure">
                  {weight.valid ? `${fitting.length} dari ${inArea.length}` : '-'}
                </dd>
              </div>
              <div>
                <dt>Kisaran harga</dt>
                <dd className="figure">
                  {weight.valid && fitPrices.length
                    ? fitPrices.length === 1
                      ? formatRupiah(fitPrices[0])
                      : `${formatRupiah(Math.min(...fitPrices))}\u2013${formatRupiah(Math.max(...fitPrices)).replace('Rp\u00a0', '')}`
                    : '-'}
                </dd>
              </div>
              <div>
                <dt>Paling cepat selesai</dt>
                <dd>{weight.valid && fitting.length ? formatTurnaround(fastest) : '-'}</dd>
              </div>
              <div>
                <dt>Antar-jemput gratis</dt>
                <dd className="figure">{weight.valid ? `${freePickup} laundry` : '-'}</dd>
              </div>
            </dl>
            <a className="tally-link" href="#daftar">
              Bandingkan semua di daftar
            </a>
          </section>

          <div className="plate settle">
            {best ? (
              <>
                <p className="plate-kicker">Pilihan terbaik di {area}</p>
                <PriceDrum
                  value={best.price_per_kg * kg}
                  label={`Perkiraan harga di ${best.name} untuk ${formatKg(kg)}`}
                  stale={!weight.valid}
                />
                {weight.valid ? (
                  <Link className="btn btn-primary" href={`/booking/${best.id}?kg=${kg}`}>
                    Pesan di {best.name}
                  </Link>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" disabled aria-describedby="alasan">
                      Pesan di {best.name}
                    </button>
                    <p className="plate-reason" id="alasan">
                      Belum bisa dipesan. Perbaiki berat cucian dulu.
                    </p>
                  </>
                )}
                <p className="plate-caption">
                  <strong>{best.name}</strong>. Rating {best.rating.toFixed(1).replace('.', ',')}, sisa{' '}
                  {formatAmount(remainingKg(best))}&nbsp;kg, selesai {formatTurnaround(best.regular_hours)}.
                </p>
                <p className="plate-note" hidden={!weight.valid}>
                  Dipilih dari semua laundry di {area} yang muat {formatKg(kg)}, dengan menimbang harga, rating dan
                  antrean. Tidak ikut saringan di bawah.
                </p>
              </>
            ) : (
              <>
                <p className="plate-kicker">{area}</p>
                <p className="plate-caption">
                  Belum ada laundry di {area} yang muat {formatKg(kg)} sekarang. Kurangi berat atau pilih lokasi lain di
                  bawah.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="sheet" id="daftar" aria-labelledby="daftar-heading">
        <div className="shell">
          <div className="list-head">
            <h2 className="section-title" id="daftar-heading">
              Laundry di {area}
            </h2>
            <div className="controls">
              <div className="control">
                <p className="control-label" id="lokasi-label">
                  Lokasi
                </p>
                <div className="chips" role="group" aria-labelledby="lokasi-label">
                  {areas.map((item) => (
                    <button
                      key={'area-' + item.name}
                      type="button"
                      className="chip"
                      aria-pressed={area === item.name}
                      onClick={() => setArea(item.name)}
                    >
                      {item.name.replace('Jakarta ', '')}
                      <span className="chip-count">{laundries.filter((l) => l.area === item.name).length}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="control">
                <p className="control-label" id="saring-label">
                  Tampilkan
                </p>
                <div className="chips" role="group" aria-labelledby="saring-label">
                  <button type="button" className="chip" aria-pressed={!onlyFit} onClick={() => setOnlyFit(false)}>
                    Semua
                  </button>
                  <button
                    type="button"
                    className="chip"
                    aria-pressed={onlyFit}
                    disabled={!weight.valid}
                    onClick={() => setOnlyFit(true)}
                  >
                    Muat {formatKg(kg)}
                    <span className="chip-count">{fitCount}</span>
                  </button>
                </div>
              </div>
              <div className="control">
                <p className="control-label" id="urut-label">
                  Urutkan
                </p>
                <div className="segments" role="group" aria-labelledby="urut-label">
                  {sorts.map((s) => (
                    <button
                      key={'sort-' + s.key}
                      type="button"
                      className="segment"
                      aria-pressed={sortKey === s.key}
                      onClick={() => setSortKey(s.key)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {weight.valid ? null : (
            <p className="list-reason" id="alasan-daftar" role="status">
              Pesanan ditahan sampai berat cucian di atas benar.
            </p>
          )}
          {results.length === 0 ? (
            <div className="empty">
              <p className="body-copy">
                Tidak ada laundry di {area} yang muat {formatKg(kg)} sekarang. Kurangi berat, pilih lokasi lain, atau
                lihat semua untuk minta dikabari.
              </p>
              <button type="button" className="btn btn-small" onClick={() => setOnlyFit(false)}>
                Tampilkan semua
              </button>
            </div>
          ) : (
            <ul className="rows">
              {results.map(({ laundry, dist }) => {
                const ok = fits(laundry, kg);
                const bookable = ok && weight.valid;
                const isBest = best?.id === laundry.id;
                const left = remainingKg(laundry);
                const waiting = notify.includes(laundry.id);
                return (
                  <li
                    className="row"
                    key={'laundry-' + laundry.id}
                    data-full={ok ? undefined : 'true'}
                    data-best={isBest ? 'true' : undefined}
                  >
                    <div className="row-name">
                      {isBest ? <p className="mark">Pilihan terbaik</p> : null}
                      <h3>
                        {bookable ? <Link href={`/booking/${laundry.id}?kg=${kg}`}>{laundry.name}</Link> : laundry.name}
                      </h3>
                      <p className="row-meta">
                        {formatDistance(dist)}, buka {formatHours(laundry.open_hours)}, rating{' '}
                        <span className="figure">{laundry.rating.toFixed(1).replace('.', ',')}</span>
                      </p>
                      <p className="row-meta">{serviceLine(laundry)}</p>
                    </div>

                    <div className="row-load">
                      <p className="load-state" data-state={laundry.status}>
                        {statusLabel[laundry.status]}
                      </p>
                      <LoadGauge
                        load={laundry.current_load_kg}
                        capacity={laundry.capacity_kg}
                        kg={kg}
                        ok={ok}
                        stale={!weight.valid}
                      />
                      <p className="row-meta">
                        {laundry.status === 'full' ? (
                          'Penuh untuk hari ini.'
                        ) : (
                          <>
                            Sisa <span className="figure">{formatAmount(left)}</span>&nbsp;kg
                            {weight.valid ? (
                              <>
                                ,{' '}
                                {ok ? 'muat' : <strong className="no-fit">tidak muat</strong>} {formatKg(kg)}.
                              </>
                            ) : (
                              <span className="fit-stale">, berat belum benar.</span>
                            )}
                          </>
                        )}
                      </p>
                    </div>

                    <div className="row-price">
                      <span className="price figure">{formatRupiah(laundry.price_per_kg * kg)}</span>
                      <span className="row-meta">{`Tarif ${formatRupiah(laundry.price_per_kg)} per kg`}</span>
                    </div>

                    <div className="row-action">
                      {bookable ? (
                        <Link
                          className="btn btn-row"
                          href={`/booking/${laundry.id}?kg=${kg}`}
                          aria-label={`Pesan di ${laundry.name}`}
                        >
                          Pesan
                        </Link>
                      ) : ok ? (
                        <button
                          type="button"
                          className="btn btn-row"
                          disabled
                          aria-label={`Pesan di ${laundry.name}`}
                          aria-describedby="alasan-daftar"
                        >
                          Pesan
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-small btn-notify"
                          aria-pressed={waiting}
                          onClick={() => toggleNotify(laundry.id)}
                        >
                          {waiting ? (
                            <>
                              <Check size={18} aria-hidden="true" />
                              Akan dikabari
                            </>
                          ) : (
                            'Kabari saya'
                          )}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <footer className="foot">
        <p className="shell data-note">
          Data contoh, tersimpan di perangkat ini. Permintaan kabari juga hanya tersimpan di sini.
        </p>
      </footer>
    </>
  );
}
