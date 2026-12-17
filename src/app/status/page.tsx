'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClipboardCheck, House, Shirt, Truck, WashingMachine, type LucideIcon } from 'lucide-react';
import { BOOKINGS_KEY, orderNumber, stageAt, stages, type BookingRecord } from '@/lib/bookings';
import { formatKg, formatNumber, formatRupiah, formatStamp, wibDayStart, wibStamp } from '@/lib/format';
import { seedLaundries } from '@/lib/seed';
import { MarkTile } from '@/components/logo';

const stageIcons: LucideIcon[] = [ClipboardCheck, Truck, WashingMachine, Shirt, House];
const stageNotes = [
  'Menunggu dijemput',
  'Kurir menjemput cucian',
  'Sedang dicuci',
  'Siap diantar',
  'Sudah sampai',
];
const HOUR = 3_600_000;

function nextDaySlot(now: number) {
  const earliest = now + 2 * HOUR;
  const today = wibDayStart(now);
  for (let hour = 8; hour <= 19; hour += 1) {
    const at = today + hour * HOUR;
    if (at >= earliest) return at;
  }
  return wibDayStart(now, 1) + 9 * HOUR;
}

function sampleBookings(now: number): BookingRecord[] {
  const first = seedLaundries.find((item) => item.id === 'rapi-kilo-kemayoran') ?? seedLaundries[0];
  const second = seedLaundries.find((item) => item.id === 'cuci-cepat-menteng') ?? seedLaundries[1];
  return [
    {
      id: 'booking-contoh-1',
      laundryId: first.id,
      laundryName: first.name,
      kg: 7.5,
      pickupTime: wibStamp(wibDayStart(now, -1) + 9 * HOUR),
      deliveryTime: wibStamp(wibDayStart(now, -1) + 9 * HOUR + first.regular_hours * HOUR),
      notes: 'Pisahkan pakaian kerja.',
      totalPrice: Math.round(7.5 * first.price_per_kg) + first.pickup_fee,
      stageIndex: 0,
      createdAt: new Date(now - 7 * HOUR).toISOString(),
      service: 'reguler',
    },
    {
      id: 'booking-contoh-2',
      laundryId: second.id,
      laundryName: second.name,
      kg: 3,
      pickupTime: wibStamp(nextDaySlot(now)),
      deliveryTime: wibStamp(nextDaySlot(now) + second.regular_hours * HOUR),
      notes: 'Tanpa pewangi.',
      totalPrice: Math.round(3 * second.price_per_kg) + second.pickup_fee,
      stageIndex: 0,
      createdAt: new Date(now - HOUR).toISOString(),
      service: 'reguler',
    },
  ];
}

export default function StatusPage() {
  const [now, setNow] = useState<number | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);

  useEffect(() => {
    const start = Date.now();
    setNow(start);
    setFresh(new URLSearchParams(window.location.search).get('baru'));
    try {
      const stored = localStorage.getItem(BOOKINGS_KEY);
      if (stored) {
        const fresh = sampleBookings(start);
        const list = (JSON.parse(stored) as BookingRecord[]).map(
          (item) => fresh.find((sample) => sample.id === item.id) ?? item,
        );
        setBookings(list);
        localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list));
      } else {
        const samples = sampleBookings(start);
        setBookings(samples);
        localStorage.setItem(BOOKINGS_KEY, JSON.stringify(samples));
      }
    } catch {
      setBookings(sampleBookings(start));
    }
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const cancelOrder = (bookingId: string) => {
    setBookings((current) => {
      const updated = current.filter((booking) => booking.id !== bookingId);
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
      return updated;
    });
    setConfirming(null);
  };

  if (now === null) {
    return (
      <div className="shell page-pad">
        <p className="body-copy" role="status">
          Memuat pesanan…
        </p>
      </div>
    );
  }

  const withStage = bookings.map((booking) => ({ booking, stage: stageAt(booking, now) }));
  const running = withStage.filter((item) => item.stage < stages.length - 1);
  const runningKg = running.reduce((sum, item) => sum + item.booking.kg, 0);

  return (
    <>
      <section className="floor floor-status" aria-labelledby="judul">
        <div className="status-top">
          <h1 className="page-title" id="judul">
            Pesanan
          </h1>
          <p className="on-blue status-line">
            {running.length === 0
              ? 'Tidak ada cucian yang sedang berjalan.'
              : `${running.length} pesanan berjalan, ${formatKg(runningKg)} cucian di luar rumah.`}
          </p>
        </div>
        <figure className="status-art">
          <img
            src="/hero-1600.webp"
            srcSet="/hero-800.webp 800w, /hero-1600.webp 1600w"
            sizes="(min-width: 1001px) 560px, 92vw"
            width={1600}
            height={900}
            alt="Timbangan dapur biru dengan tumpukan handuk terlipat di atas piringannya, jarumnya menunjuk sekitar enam kilo."
            loading="eager"
            decoding="async"
          />
        </figure>
      </section>

      <section className="sheet">
        <div className="shell">
          {bookings.length === 0 ? (
            <div className="empty">
              <MarkTile className="empty-mark" />
              <p className="body-copy">Belum ada pesanan di perangkat ini.</p>
              <Link className="btn btn-primary" href="/">
                Cari laundry
              </Link>
            </div>
          ) : (
            <ul className="tickets">
              {withStage.map(({ booking, stage }) => {
                const finished = stage >= stages.length - 1;
                const cancellable = stage <= 1;
                const asking = confirming === booking.id;
                return (
                  <li className="ticket" key={'booking-' + booking.id} data-fresh={fresh === booking.id ? 'true' : undefined}>
                    {fresh === booking.id ? (
                      <p className="notice ticket-fresh" role="status">
                        Pesanan #{orderNumber(booking.id)} tersimpan. Kurir menjemput sesuai jam yang kamu pilih.
                      </p>
                    ) : null}
                    <div className="ticket-head">
                      <p className="ticket-weight">
                        <span className="figure">{formatNumber(booking.kg)}</span>
                        <span className="ticket-weight-unit">kg</span>
                      </p>
                      <div className="ticket-main">
                        <h2 className="ticket-name">{booking.laundryName}</h2>
                        <p className="body-copy">
                          Pesanan <span className="figure">#{orderNumber(booking.id)}</span>
                          {booking.service === 'express' ? ', express' : ''}
                        </p>
                        <p className="body-copy">
                          Jemput <span className="figure">{formatStamp(booking.pickupTime)}</span>
                        </p>
                        <p className="body-copy">
                          Antar <span className="figure">{formatStamp(booking.deliveryTime)}</span>
                        </p>
                      </div>
                      <p className="ticket-amount">
                        <span className="ticket-amount-label">Perkiraan harga</span>
                        <span className="figure">{formatRupiah(booking.totalPrice)}</span>
                      </p>
                    </div>

                    <ol className="track" aria-label={`Tahap pesanan ${booking.laundryName}`}>
                      {stages.map((name, index) => {
                        const state = index < stage ? 'done' : index === stage ? 'current' : 'idle';
                        const Icon = stageIcons[index];
                        return (
                          <li
                            key={'stage-' + name}
                            className="track-step"
                            data-state={state}
                            aria-current={state === 'current' ? 'step' : undefined}
                          >
                            <span className="track-dot" aria-hidden="true">
                              <Icon size={22} strokeWidth={2.2} />
                            </span>
                            <span className="track-name">
                              {name}
                              {state === 'current' ? <span className="track-note">{stageNotes[index]}</span> : null}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="ticket-foot">
                      <p className="body-copy">Catatan: {booking.notes || 'tidak ada'}</p>
                      {finished ? null : !cancellable ? (
                        <p className="field-note">Sudah dicuci, pesanan tidak bisa dibatalkan lagi.</p>
                      ) : asking ? (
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
