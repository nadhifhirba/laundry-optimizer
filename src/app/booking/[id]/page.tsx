'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { PriceDrum } from '@/components/price-drum';
import { ScaleDial } from '@/components/scale-dial';
import { WeighStepper } from '@/components/weigh-control';
import { BOOKINGS_KEY, orderNumber, type BookingRecord } from '@/lib/bookings';
import { seedLaundries } from '@/lib/seed';
import { useLaundryStore } from '@/lib/store';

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

function toDateTimeLocalInput(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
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

const statusLabel = { open: 'Tersedia', busy: 'Ramai', full: 'Penuh' } as const;

export default function BookingPage() {
  const params = useParams<{ id: string }>();
  const bookLaundry = useLaundryStore((state) => state.bookLaundry);
  const laundry = useMemo(() => seedLaundries.find((item) => item.id === params.id), [params.id]);

  const [kg, setKg] = useState(5);
  const [pickupTime, setPickupTime] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    const now = new Date();
    setPickupTime(toDateTimeLocalInput(new Date(now.getTime() + 2 * 60 * 60 * 1000)));
    setDeliveryTime(toDateTimeLocalInput(new Date(now.getTime() + 24 * 60 * 60 * 1000)));

    const fromUrl = Number(new URLSearchParams(window.location.search).get('kg'));
    if (Number.isFinite(fromUrl) && fromUrl >= 1 && fromUrl <= 15) {
      setKg(Math.round(fromUrl * 2) / 2);
    }
  }, []);

  const totalPrice = useMemo(() => {
    if (!laundry) return 0;
    return Math.round(kg * laundry.price_per_kg);
  }, [kg, laundry]);

  if (!laundry) {
    return (
      <div className="shell page-pad">
        <h1 className="page-title">Laundry tidak ditemukan</h1>
        <p className="body-copy">Daftar yang tersimpan di perangkat ini tidak memuat alamat itu.</p>
        <Link className="btn btn-primary" href="/">
          Kembali ke daftar
        </Link>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    if (!pickupTime || !deliveryTime) {
      setMessage('Isi waktu jemput dan waktu antar dulu.');
      return;
    }

    if (new Date(deliveryTime).getTime() <= new Date(pickupTime).getTime()) {
      setMessage('Waktu antar harus setelah waktu jemput.');
      return;
    }

    const booking: BookingRecord = {
      id: `booking-${Date.now()}`,
      laundryId: laundry.id,
      laundryName: laundry.name,
      kg,
      pickupTime,
      deliveryTime,
      notes: notes.trim(),
      totalPrice,
      stageIndex: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]') as BookingRecord[];
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify([booking, ...existing]));
      bookLaundry(laundry.id, kg);
      setSavedBooking(booking);
      setMessage('Pesanan tersimpan di perangkat ini.');
    } catch {
      setMessage('Pesanan gagal disimpan. Coba lagi.');
    }
  };

  return (
    <>
      <section className="field-blue" aria-labelledby="judul">
        <div className="shell booking-top">
          <div className="booking-id">
            <Link className="back-link" href="/">
              Semua laundry
            </Link>
            <h1 className="page-title" id="judul">
              {laundry.name}
            </h1>
            <p className="on-blue">{laundry.address}</p>
            <p className="on-blue">
              {statusLabel[laundry.status]}, <span className="figure">{laundry.current_load_kg}</span> dari{' '}
              <span className="figure">{laundry.capacity_kg}</span> kg terisi. Buka {laundry.open_hours}.
            </p>
          </div>
          <div className="booking-dial">
            <ScaleDial kg={kg} onChange={setKg} caption="untuk pesanan ini" />
          </div>
          <div className="booking-drum">
            <WeighStepper kg={kg} onChange={setKg} />
            <PriceDrum value={totalPrice} label="Perkiraan biaya" />
            <p className="drum-caption">
              {formatNumber(kg)} kg x {formatCurrency(laundry.price_per_kg)} per kg
            </p>
          </div>
        </div>
      </section>

      <section className="sheet">
        <div className="shell">
          <form onSubmit={handleSubmit} className="order-form">
            <div className="form-fields">
              <div className="split-2">
                <div className="field-set">
                  <label className="field-label" htmlFor="pickup">
                    Waktu jemput
                  </label>
                  <input
                    id="pickup"
                    className="field"
                    type="datetime-local"
                    value={pickupTime}
                    onChange={(event) => setPickupTime(event.target.value)}
                  />
                </div>
                <div className="field-set">
                  <label className="field-label" htmlFor="delivery">
                    Waktu antar
                  </label>
                  <input
                    id="delivery"
                    className="field"
                    type="datetime-local"
                    value={deliveryTime}
                    onChange={(event) => setDeliveryTime(event.target.value)}
                  />
                </div>
              </div>

              <div className="field-set">
                <label className="field-label" htmlFor="catatan">
                  Catatan
                </label>
                <textarea
                  id="catatan"
                  className="field"
                  rows={3}
                  value={notes}
                  placeholder="Pisahkan pakaian putih, tanpa pewangi."
                  onChange={(event) => setNotes(event.target.value)}
                />
                <p className="field-note">Kosongkan kalau tidak ada permintaan khusus.</p>
              </div>
            </div>

            <div className="slip">
              <h2 className="slip-title">Rincian biaya</h2>
              <dl className="slip-lines">
                <div>
                  <dt>Berat</dt>
                  <dd className="figure">{formatNumber(kg)} kg</dd>
                </div>
                <div>
                  <dt>Tarif</dt>
                  <dd className="figure">{formatCurrency(laundry.price_per_kg)} per kg</dd>
                </div>
                <div>
                  <dt>Jemput</dt>
                  <dd className="figure">{formatStamp(pickupTime)}</dd>
                </div>
                <div>
                  <dt>Antar</dt>
                  <dd className="figure">{formatStamp(deliveryTime)}</dd>
                </div>
              </dl>
              <p className="slip-total">
                <span>Perkiraan total</span>
                <strong className="figure">{formatCurrency(totalPrice)}</strong>
              </p>
              <p className="field-note">Berat final ditimbang ulang di gerai.</p>

              {message ? (
                <p className="notice" role="status" aria-live="polite">
                  {message}
                </p>
              ) : null}

              {savedBooking ? (
                <Link className="btn btn-primary btn-block" href="/status">
                  Lihat pesanan #{orderNumber(savedBooking.id)}
                </Link>
              ) : (
                <button type="submit" className="btn btn-primary btn-block">
                  Pesan laundry
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
