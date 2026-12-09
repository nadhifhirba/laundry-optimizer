'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PriceDrum } from '@/components/price-drum';
import { ScaleDial } from '@/components/scale-dial';
import { WeighStepper } from '@/components/weigh-control';
import { useLaundryStore } from '@/lib/store';
import type { Laundry } from '@/lib/seed';

const userLocation = { lat: -6.2088, lng: 106.8456 };

type SortKey = 'distance' | 'price' | 'rating';
type StatusFilter = 'all' | 'open' | 'busy' | 'full';

const statusLabel: Record<Laundry['status'], string> = {
  open: 'Tersedia',
  busy: 'Ramai',
  full: 'Penuh',
};

const filters: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'open', label: 'Tersedia' },
  { key: 'busy', label: 'Ramai' },
  { key: 'full', label: 'Penuh' },
];

const sorts: { key: SortKey; label: string }[] = [
  { key: 'price', label: 'Termurah' },
  { key: 'distance', label: 'Terdekat' },
  { key: 'rating', label: 'Rating' },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatCurrency(v: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(v);
}

function formatKg(v: number) {
  return v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatDistance(v: number) {
  return v < 1 ? `${(v * 1000).toFixed(0)} m` : `${v.toFixed(1).replace('.', ',')} km`;
}

export default function HomePage() {
  const laundries = useLaundryStore((s) => s.laundries);
  const [kg, setKg] = useState(6.5);
  const [sortKey, setSortKey] = useState<SortKey>('price');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const withDistance = useMemo(
    () =>
      laundries.map((laundry) => ({
        laundry,
        dist: haversineKm(userLocation.lat, userLocation.lng, laundry.lat, laundry.lng),
      })),
    [laundries],
  );

  const results = useMemo(() => {
    const list = withDistance.filter(
      (item) => statusFilter === 'all' || item.laundry.status === statusFilter,
    );
    return [...list].sort((a, b) => {
      if (sortKey === 'price') return a.laundry.price_per_kg - b.laundry.price_per_kg;
      if (sortKey === 'rating') return b.laundry.rating - a.laundry.rating;
      return a.dist - b.dist;
    });
  }, [withDistance, sortKey, statusFilter]);

  const cheapest = useMemo(() => {
    const open = withDistance.filter((item) => item.laundry.status !== 'full');
    if (!open.length) return null;
    return open.reduce((best, item) =>
      item.laundry.price_per_kg < best.laundry.price_per_kg ? item : best,
    );
  }, [withDistance]);

  return (
    <>
      <section className="field-blue" aria-labelledby="judul">
        <div className="shell hero settle">
        <div className="hero-copy">
          <h1 className="headline" id="judul">
            Timbang dulu, baru pilih.
          </h1>
          <p className="lede">Putar jarum atau tekan tombol berat. Harga tiap laundry ikut berubah.</p>
          <WeighStepper kg={kg} onChange={setKg} />
        </div>

        <div className="hero-dial">
          <ScaleDial kg={kg} onChange={setKg} />
        </div>

        <div className="hero-price">
          {cheapest ? (
            <>
              <PriceDrum
                value={cheapest.laundry.price_per_kg * kg}
                label={`Harga termurah untuk ${formatKg(kg)} kilogram`}
              />
              <p className="drum-caption">
                Termurah untuk {formatKg(kg)} kg di <strong>{cheapest.laundry.name}</strong>
              </p>
              <Link className="btn btn-primary" href={`/booking/${cheapest.laundry.id}?kg=${kg}`}>
                Pesan di sini
              </Link>
            </>
          ) : (
            <p className="drum-caption">Semua laundry penuh sekarang.</p>
          )}
        </div>
        </div>
      </section>

      <section className="sheet" id="daftar" aria-labelledby="daftar-heading">
        <div className="shell">
          <div className="list-head">
            <h2 className="section-title" id="daftar-heading">
              Laundry sekitar Jakarta Pusat
            </h2>
            <div className="controls">
              <div className="control">
                <p className="control-label" id="saring-label">
                  Tampilkan
                </p>
                <div className="chips" role="group" aria-labelledby="saring-label">
                  {filters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className="chip"
                      aria-pressed={statusFilter === f.key}
                      onClick={() => setStatusFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="control">
                <p className="control-label" id="urut-label">
                  Urutkan
                </p>
                <div className="segments" role="group" aria-labelledby="urut-label">
                  {sorts.map((s) => (
                    <button
                      key={s.key}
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

          {results.length === 0 ? (
            <div className="empty">
              <p className="body-copy">Tidak ada laundry dengan kapasitas itu sekarang.</p>
              <button type="button" className="btn btn-small" onClick={() => setStatusFilter('all')}>
                Tampilkan semua
              </button>
            </div>
          ) : (
            <ul className="rows">
              {results.map((item) => {
                const { laundry, dist } = item;
                const usage = Math.min(100, Math.round((laundry.current_load_kg / laundry.capacity_kg) * 100));
                const isFull = laundry.status === 'full';
                const isCheapest = cheapest?.laundry.id === laundry.id;
                return (
                  <li className="row" key={laundry.id} data-full={isFull ? 'true' : undefined}>
                    <div className="row-name">
                      <h3>
                        {isFull ? laundry.name : <Link href={`/booking/${laundry.id}?kg=${kg}`}>{laundry.name}</Link>}
                        {isCheapest ? <span className="tag">Termurah</span> : null}
                      </h3>
                      <p>
                        {formatDistance(dist)}, buka {laundry.open_hours}, rating{' '}
                        <span className="figure">{laundry.rating.toFixed(1).replace('.', ',')}</span>
                      </p>
                    </div>

                    <div className="row-load">
                      <p className="load-state" data-state={laundry.status}>
                        {statusLabel[laundry.status]}
                      </p>
                      <span className="load-bar" aria-hidden="true">
                        <span
                          className="load-fill"
                          data-state={laundry.status}
                          style={{ ['--load' as string]: `${usage}%` }}
                        />
                      </span>
                      <p className="load-text">
                        <span className="figure">{laundry.current_load_kg}</span> dari{' '}
                        <span className="figure">{laundry.capacity_kg}</span> kg terisi
                      </p>
                    </div>

                    <div className="row-price">
                      <span className="price figure">{formatCurrency(laundry.price_per_kg * kg)}</span>
                      <span className="per-kg">{formatCurrency(laundry.price_per_kg)} per kg</span>
                    </div>

                    <div className="row-action">
                      {isFull ? (
                        <span className="btn btn-primary" aria-disabled="true">
                          Penuh
                        </span>
                      ) : (
                        <Link
                          className="btn btn-primary"
                          href={`/booking/${laundry.id}?kg=${kg}`}
                          aria-label={`Pilih ${laundry.name}`}
                        >
                          Pilih
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
