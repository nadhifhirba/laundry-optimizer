'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BOOKINGS_KEY, type BookingRecord } from '@/lib/bookings';
import { seedLaundries } from '@/lib/seed';

const stages = ['Dikonfirmasi', 'Dijemput', 'Dicuci', 'Siap', 'Diantar'] as const;

const sampleBookings: BookingRecord[] = [
  {
    id: 'booking-contoh-1',
    laundryId: seedLaundries[1].id,
    laundryName: seedLaundries[1].name,
    kg: 7.5,
    pickupTime: '2026-05-02T09:00',
    deliveryTime: '2026-05-02T18:00',
    notes: 'Pisahkan pakaian kerja.',
    totalPrice: 75000,
    stageIndex: 2,
    createdAt: '2026-05-02T02:00:00.000Z',
  },
  {
    id: 'booking-contoh-2',
    laundryId: seedLaundries[4].id,
    laundryName: seedLaundries[4].name,
    kg: 3,
    pickupTime: '2026-05-02T11:00',
    deliveryTime: '2026-05-03T10:00',
    notes: 'Tanpa pewangi.',
    totalPrice: 31500,
    stageIndex: 1,
    createdAt: '2026-05-02T01:15:00.000Z',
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
      <div className="shell" style={{ paddingBlock: 'var(--space-16)' }}>
        <p className="meta" role="status">
          Memuat catatan booking…
        </p>
      </div>
    );
  }

  return (
    <div className="shell settle" style={{ paddingBottom: 'var(--space-16)' }}>
      <div className="page-head">
        <div className="stack-tight">
          <h1 className="page-title">Status booking</h1>
          <p className="meta">Lima tahap, dari dijemput sampai kembali ke rumah.</p>
        </div>
        <p className="label">{bookings.length} catatan di perangkat ini</p>
      </div>

      <div className="stats">
        <div className="stat">
          <p className="label">Total berat</p>
          <span className="stat-value figure">{formatNumber(stats.totalKg)} kg</span>
        </div>
        <div className="stat">
          <p className="label">Berjalan</p>
          <span className="stat-value figure">{stats.active}</span>
        </div>
        <div className="stat">
          <p className="label">Selesai</p>
          <span className="stat-value figure">{stats.delivered}</span>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="panel" style={{ padding: 'var(--space-8)', marginTop: 'var(--space-8)' }}>
          <p className="body-copy">Belum ada booking di perangkat ini.</p>
          <Link className="btn" href="/" style={{ marginTop: 'var(--space-4)' }}>
            Cari laundry
          </Link>
        </div>
      ) : (
        <div className="tickets">
          {bookings.map((booking) => {
            const finished = booking.stageIndex >= stages.length - 1;
            return (
              <article className="ticket" key={'booking-' + booking.id}>
                <div className="ticket-head">
                  <div className="stack-tight">
                    <p className="ticket-code">{booking.id}</p>
                    <h2 className="ticket-name">{booking.laundryName}</h2>
                    <p className="meta">
                      {stages[booking.stageIndex]}, {formatNumber(booking.kg)} kg
                    </p>
                    <div className="ticket-facts">
                      <span>Jemput {formatStamp(booking.pickupTime)}</span>
                      <span>Antar {formatStamp(booking.deliveryTime)}</span>
                    </div>
                  </div>
                  <div className="ticket-actions">
                    <p className="ticket-amount figure">{formatCurrency(booking.totalPrice)}</p>
                    <button
                      type="button"
                      className="btn btn-primary btn-small"
                      onClick={() => advanceStatus(booking.id)}
                      disabled={finished}
                    >
                      {finished ? 'Sudah diantar' : 'Lanjut tahap'}
                    </button>
                  </div>
                </div>

                <div
                  className="stages"
                  role="progressbar"
                  aria-label={`Tahap ${booking.laundryName}`}
                  aria-valuemin={1}
                  aria-valuemax={stages.length}
                  aria-valuenow={booking.stageIndex + 1}
                  aria-valuetext={`${stages[booking.stageIndex]}, tahap ${booking.stageIndex + 1} dari ${stages.length}`}
                >
                  {stages.map((stage, index) => (
                    <div
                      key={'stage-' + stage}
                      className="stage"
                      data-state={
                        index < booking.stageIndex ? 'done' : index === booking.stageIndex ? 'current' : 'idle'
                      }
                    >
                      <span className="stage-mark" aria-hidden="true" />
                      <span className="stage-name">
                        {index + 1}. {stage}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="ticket-note">Catatan: {booking.notes || 'tidak ada'}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
