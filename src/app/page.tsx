'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ScaleDial } from '@/components/scale-dial';
import { WeighControl } from '@/components/weigh-control';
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
  { key: 'distance', label: 'Terdekat' },
  { key: 'price', label: 'Termurah' },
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
  const [sortKey, setSortKey] = useState<SortKey>('distance');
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
      <section className="shell hero settle">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1 className="headline">Timbang dulu, baru pilih.</h1>
            <p className="lede">
              Geser beban di timbangan, harga tiap laundry ikut berubah.
            </p>
            <div style={{ width: '100%', maxWidth: 420 }}>
              <WeighControl kg={kg} onChange={setKg} />
            </div>
            {cheapest ? (
              <p className="hero-cheapest">
                <span>
                  Termurah di {formatKg(kg)} kg:{' '}
                  <strong>{cheapest.laundry.name}</strong>
                </span>
                <Link className="link-underline" href={`/booking/${cheapest.laundry.id}?kg=${kg}`}>
                  {formatCurrency(cheapest.laundry.price_per_kg * kg)}
                </Link>
              </p>
            ) : null}
          </div>
          <div className="hero-instrument">
            <ScaleDial kg={kg} caption="berat cucian yang kamu bawa" />
          </div>
        </div>
      </section>

      <section className="shell" id="daftar" aria-labelledby="daftar-heading">
        <div className="list-head">
          <h2 className="section-title" id="daftar-heading">
            Delapan laundry, satu timbangan
          </h2>
          <div className="controls">
            <div className="tab-group" role="group" aria-label="Saring kapasitas">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="tab"
                  aria-pressed={statusFilter === f.key}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="tab-group" role="group" aria-label="Urutkan daftar">
              {sorts.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className="tab"
                  aria-pressed={sortKey === s.key}
                  onClick={() => setSortKey(s.key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="panel" style={{ padding: 'var(--space-8)', marginBottom: 'var(--space-16)' }}>
            <p className="body-copy">Tidak ada laundry dengan kapasitas itu sekarang.</p>
            <button
              type="button"
              className="btn btn-small"
              style={{ marginTop: 'var(--space-4)' }}
              onClick={() => setStatusFilter('all')}
            >
              Tampilkan semua
            </button>
          </div>
        ) : (
          <ul className="rows" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {results.map((item, index) => {
              const { laundry, dist } = item;
              const usage = Math.min(100, Math.round((laundry.current_load_kg / laundry.capacity_kg) * 100));
              return (
                <li className="row" key={laundry.id}>
                  <div className="row-main">
                    <span className="row-rank figure">{String(index + 1).padStart(2, '0')}</span>
                    <h3 className="row-name">
                      <Link href={`/booking/${laundry.id}?kg=${kg}`}>{laundry.name}</Link>
                    </h3>
                  </div>

                  <div className="row-facts">
                    <span>{formatDistance(dist)} dari Jakarta Pusat</span>
                    <span>Buka {laundry.open_hours}</span>
                    <span>Rating {laundry.rating.toFixed(1).replace('.', ',')}</span>
                    <span>{statusLabel[laundry.status]}</span>
                    <span className="load">
                      <span className="load-bar" aria-hidden="true">
                        <span
                          className="load-fill"
                          data-state={laundry.status}
                          style={{ ['--load' as string]: `${usage}%` }}
                        />
                      </span>
                      {laundry.current_load_kg} dari {laundry.capacity_kg} kg
                    </span>
                  </div>

                  <div className="row-price figure">
                    {formatCurrency(laundry.price_per_kg * kg)}
                    <small>
                      {formatKg(kg)} kg, {formatCurrency(laundry.price_per_kg)} per kg
                    </small>
                  </div>

                  <div className="row-action">
                    <Link className="btn btn-small" href={`/booking/${laundry.id}?kg=${kg}`}>
                      Pilih
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div style={{ height: 'var(--space-16)' }} aria-hidden="true" />
    </>
  );
}
