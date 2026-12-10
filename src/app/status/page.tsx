'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BOOKINGS_KEY, orderNumber, type BookingRecord } from '@/lib/bookings';
import { formatKg, formatRupiah, formatStamp } from '@/lib/format';
import { seedLaundries } from '@/lib/seed';

const stages = ['Dikonfirmasi', 'Dijemput', 'Dicuci', 'Siap', 'Diantar'] as const;

const sampleBookings: BookingRecord[] = [
  {
    id: 'booking-contoh-1',
    laundryId: seedLaundries[1].id,
    laundryName: seedLaundries[1].name,
    kg: 7.5,
    pickupTime: '2026-12-10T08:00',
    deliveryTime: '2026-12-10T18:00',
    notes: 'Pisahkan pakaian kerja.',
    totalPrice: Math.round(7.5 * seedLaundries[1].price_per_kg),
    stageIndex: 2,
    createdAt: '2026-12-09T20:00:00.000Z',
  },
  {
    id: 'booking-contoh-2',
    laundryId: seedLaundries[4].id,
    laundryName: seedLaundries[4].name,
    kg: 3,
    pickupTime: '2026-12-10T11:00',
    deliveryTime: '2026-12-11T10:00',
    notes: 'Tanpa pewangi.',
    totalPrice: Math.round(3 * seedLaundries[4].price_per_kg),
    stageIndex: 1,
    createdAt: '2026-12-10T01:15:00.000Z',
  },
];

export default function StatusPage() {
  const [hydrated, setHydrated] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);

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

  const save = (updated: BookingRecord[]) => {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
    return updated;
  };

  const advanceStatus = (bookingId: string) => {
    setBookings((current) =>
      save(
        current.map((booking) =>
          booking.id === bookingId
            ? { ...booking, stageIndex: Math.min(booking.stageIndex + 1, stages.length - 1) }
            : booking,
        ),
      ),
    );
  };

  const cancelOrder = (bookingId: string) => {
    setBookings((current) => save(current.filter((booking) => booking.id !== bookingId)));
    setConfirming(null);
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
      <section className="floor floor-status" aria-labelledby="judul">
        <div className="status-top">
          <div>
            <h1 className="page-title" id="judul">
              Pesanan
            </h1>
            <p className="on-blue">Lima tahap, dari dikonfirmasi sampai cucian kembali ke rumah.</p>
          </div>
          <dl className="readouts">
            <div>
              <dt>Total berat</dt>
              <dd className="figure">{formatKg(stats.totalKg)}</dd>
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
                const asking = confirming === booking.id;
                return (
                  <li className="ticket" key={'booking-' + booking.id}>
                    <div className="ticket-head">
                      <div className="ticket-main">
                        <h2 className="ticket-name">{booking.laundryName}</h2>
                        <p className="body-copy">
                          Pesanan <span className="figure">#{orderNumber(booking.id)}</span>,{' '}
                          <span className="figure">{formatKg(booking.kg)}</span>
                        </p>
                        <p className="body-copy">
                          Jemput <span className="figure">{formatStamp(booking.pickupTime)}</span>, antar{' '}
                          <span className="figure">{formatStamp(booking.deliveryTime)}</span>
                        </p>
                      </div>
                      <div className="ticket-actions">
                        <p className="ticket-amount">
                          <span className="ticket-amount-label">Perkiraan harga</span>
                          <span className="figure">{formatRupiah(booking.totalPrice)}</span>
                        </p>
                        {finished ? (
                          <p className="row-closed">Sudah diantar</p>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => advanceStatus(booking.id)}
                          >
                            Lanjut: {stages[booking.stageIndex + 1]}
                          </button>
                        )}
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
                            <span className="stage-name">{stage}</span>
                            <span className="stage-state">
                              {state === 'done' ? 'Selesai' : state === 'current' ? 'Sedang berjalan' : 'Menunggu'}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="ticket-foot">
                      <p className="body-copy">Catatan: {booking.notes || 'tidak ada'}</p>
                      {finished ? null : asking ? (
                        <div className="confirm" role="alertdialog" aria-label="Konfirmasi batalkan pesanan">
                          <p className="confirm-text">
                            Batalkan pesanan <span className="figure">#{orderNumber(booking.id)}</span>? Tidak bisa
                            dikembalikan.
                          </p>
                          <button type="button" className="btn btn-danger" onClick={() => cancelOrder(booking.id)}>
                            Ya, batalkan
                          </button>
                          <button type="button" className="btn" onClick={() => setConfirming(null)}>
                            Tidak jadi
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="btn btn-danger-quiet" onClick={() => setConfirming(booking.id)}>
                          Batalkan pesanan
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
    </>
  );
}
