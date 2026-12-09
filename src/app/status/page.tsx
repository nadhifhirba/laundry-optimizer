'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BOOKINGS_KEY, orderNumber, type BookingRecord } from '@/lib/bookings';
import { seedLaundries } from '@/lib/seed';

const stages = ['Dikonfirmasi', 'Dijemput', 'Dicuci', 'Siap', 'Diantar'] as const;

const sampleBookings: BookingRecord[] = [
  {
    id: 'booking-contoh-1',
    laundryId: seedLaundries[1].id,
    laundryName: seedLaundries[1].name,
    kg: 7.5,
    pickupTime: '2026-12-09T09:00',
    deliveryTime: '2026-12-09T18:00',
    notes: 'Pisahkan pakaian kerja.',
    totalPrice: Math.round(7.5 * seedLaundries[1].price_per_kg),
    stageIndex: 2,
    createdAt: '2026-12-09T02:00:00.000Z',
  },
  {
    id: 'booking-contoh-2',
    laundryId: seedLaundries[4].id,
    laundryName: seedLaundries[4].name,
    kg: 3,
    pickupTime: '2026-12-09T11:00',
    deliveryTime: '2026-12-10T10:00',
    notes: 'Tanpa pewangi.',
    totalPrice: Math.round(3 * seedLaundries[4].price_per_kg),
    stageIndex: 1,
    createdAt: '2026-12-09T01:15:00.000Z',
  },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number) {
  return value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatStamp(value: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace('T', ' ');
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function StatusPage() {
  const [hydrated, setHydrated] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    setHydrated(true);
    try {
      const stored = localStorage.getItem(BOOKINGS_KEY);
      if (stored) {
        setBookings(JSON.parse(stored) as BookingRecord[]);
        return;
      }
      setBookings(sampleBookings);
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(sampleBookings));
    } catch {
      setBookings(sampleBookings);
    }
  }, []);

  const stats = useMemo(() => {
    const totalKg = bookings.reduce((sum, item) => sum + item.kg, 0);
    const delivered = bookings.filter((item) => item.stageIndex === stages.length - 1).length;
    return { totalKg, delivered, active: bookings.length - delivered };
  }, [bookings]);

  const advanceStatus = (bookingId: string) => {
    setBookings((current) => {
      const updated = current.map((booking) =>
        booking.id === bookingId
          ? { ...booking, stageIndex: Math.min(booking.stageIndex + 1, stages.length - 1) }
          : booking,
      );
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  if (!hydrated) {
    return (
      <div className="shell page-pad">
        <p className="body-copy" role="status">
          Memuat pesanan…
        </p>
      </div>
    );
  }

  return (
    <>
      <section className="field-blue" aria-labelledby="judul">
        <div className="shell status-top">
          <div>
            <h1 className="page-title" id="judul">
              Status pesanan
            </h1>
            <p className="on-blue">Lima tahap, dari dikonfirmasi sampai cucian kembali ke rumah.</p>
          </div>
          <dl className="readouts">
            <div>
              <dt>Total berat</dt>
              <dd className="figure">{formatNumber(stats.totalKg)} kg</dd>
            </div>
            <div>
              <dt>Berjalan</dt>
              <dd className="figure">{stats.active}</dd>
            </div>
            <div>
              <dt>Selesai</dt>
              <dd className="figure">{stats.delivered}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="sheet">
        <div className="shell">
          {bookings.length === 0 ? (
            <div className="empty">
              <p className="body-copy">Belum ada pesanan di perangkat ini.</p>
              <Link className="btn btn-primary" href="/">
                Cari laundry
              </Link>
            </div>
          ) : (
            <ul className="tickets">
              {bookings.map((booking) => {
                const finished = booking.stageIndex >= stages.length - 1;
                return (
                  <li className="ticket" key={'booking-' + booking.id}>
                    <div className="ticket-head">
                      <div className="ticket-main">
                        <h2 className="ticket-name">{booking.laundryName}</h2>
                        <p className="body-copy">
                          Pesanan <span className="figure">#{orderNumber(booking.id)}</span>,{' '}
                          <span className="figure">{formatNumber(booking.kg)}</span> kg
                        </p>
                        <p className="body-copy">
                          Jemput {formatStamp(booking.pickupTime)}, antar {formatStamp(booking.deliveryTime)}
                        </p>
                      </div>
                      <div className="ticket-actions">
                        <p className="ticket-amount figure">{formatCurrency(booking.totalPrice)}</p>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => advanceStatus(booking.id)}
                          disabled={finished}
                        >
                          {finished ? 'Sudah diantar' : `Lanjut: ${stages[booking.stageIndex + 1]}`}
                        </button>
                      </div>
                    </div>

                    <ol className="stages" aria-label={`Tahap pesanan ${booking.laundryName}`}>
                      {stages.map((stage, index) => {
                        const state =
                          index < booking.stageIndex ? 'done' : index === booking.stageIndex ? 'current' : 'idle';
                        return (
                          <li
                            key={'stage-' + stage}
                            className="stage"
                            data-state={state}
                            aria-current={state === 'current' ? 'step' : undefined}
                          >
                            <span className="stage-mark" aria-hidden="true" />
                            <span className="stage-name">{stage}</span>
                            <span className="stage-state">
                              {state === 'done' ? 'Selesai' : state === 'current' ? 'Sedang berjalan' : 'Menunggu'}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    <p className="body-copy">Catatan: {booking.notes || 'tidak ada'}</p>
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
