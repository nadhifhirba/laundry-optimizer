'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { ScaleDial } from '@/components/scale-dial';
import { WeighControl } from '@/components/weigh-control';
import { BOOKINGS_KEY, type BookingRecord } from '@/lib/bookings';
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
      <div className="shell" style={{ paddingBlock: 'var(--space-16)' }}>
        <h1 className="page-title">Laundry tidak ditemukan</h1>
        <p className="body-copy" style={{ marginTop: 'var(--space-3)' }}>
          Daftar yang tersimpan di perangkat ini tidak memuat alamat itu.
        </p>
        <Link className="btn" href="/" style={{ marginTop: 'var(--space-6)' }}>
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
      setMessage('Booking tersimpan di perangkat ini.');
    } catch {
      setMessage('Booking gagal disimpan. Coba lagi.');
    }
  };

  return (
    <div className="shell booking-grid settle">
      <section className="stack">
        <div className="stack-tight">
          <Link className="link-underline" href="/" style={{ alignSelf: 'flex-start' }}>
            Semua laundry
          </Link>
          <h1 className="page-title">{laundry.name}</h1>
          <p className="meta">{laundry.address}</p>
        </div>

        <div className="panel" style={{ padding: 'var(--space-6)' }}>
          <ScaleDial kg={kg} caption="berat cucian untuk booking ini" />
          <div style={{ marginTop: 'var(--space-6)' }}>
            <WeighControl kg={kg} onChange={setKg} />
          </div>
          <div className="drum" style={{ marginTop: 'var(--space-6)' }}>
            <span className="drum-currency">Rp</span>
            <span className="drum-digits">
              {new Intl.NumberFormat('id-ID').format(totalPrice).split('.').map((group, index) => (
                <span className="drum-cell" key={'drum-' + index}>
                  {group}
                </span>
              ))}
            </span>
            <span className="drum-unit">perkiraan</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          <div className="field-set">
            <label className="field-label" htmlFor="berat">
              Berat tercatat
            </label>
            <div className="split-2">
              <input
                id="berat"
                className="field"
                type="number"
                inputMode="decimal"
                min={1}
                max={15}
                step={0.5}
                value={kg}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) setKg(Math.min(15, Math.max(1, next)));
                }}
              />
              <p className="field-note" style={{ marginTop: 0 }}>
                {formatNumber(kg)} kg dikali {formatCurrency(laundry.price_per_kg)} per kg.
              </p>
            </div>
          </div>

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

          {message ? (
            <p className="notice" role="status" aria-live="polite">
              {message}
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary">
            Simpan booking
          </button>
        </form>
      </section>

      <aside className="stack booking-aside">
        <div className="receipt">
          <p className="label">Perkiraan biaya</p>
          <p className="receipt-total figure" style={{ marginTop: 'var(--space-1)' }}>
            {formatCurrency(totalPrice)}
          </p>

          <div className="receipt-top">
            <div className="receipt-line">
              <span>Berat</span>
              <strong>{formatNumber(kg)} kg</strong>
            </div>
            <div className="receipt-line">
              <span>Tarif</span>
              <strong>{formatCurrency(laundry.price_per_kg)} per kg</strong>
            </div>
            <div className="receipt-line">
              <span>Jemput</span>
              <strong>{formatStamp(pickupTime)}</strong>
            </div>
            <div className="receipt-line">
              <span>Antar</span>
              <strong>{formatStamp(deliveryTime)}</strong>
            </div>
            <div className="receipt-line">
              <span>Kapasitas gerai</span>
              <strong>
                {statusLabel[laundry.status]}, {laundry.current_load_kg} dari {laundry.capacity_kg} kg
              </strong>
            </div>
            <div className="receipt-line">
              <span>Jam buka</span>
              <strong>{laundry.open_hours}</strong>
            </div>
          </div>

          <p className="label" style={{ marginTop: 'var(--space-4)' }}>
            Berat final ditimbang ulang di gerai.
          </p>
        </div>

        {savedBooking ? (
          <div className="receipt">
            <span className="stamp">Tercatat</span>
            <p className="ticket-code" style={{ marginTop: 'var(--space-4)' }}>
              {savedBooking.id}
            </p>
            <p className="body-copy" style={{ marginTop: 'var(--space-2)' }}>
              {formatNumber(savedBooking.kg)} kg untuk {savedBooking.laundryName},{' '}
              {formatCurrency(savedBooking.totalPrice)}.
            </p>
            <Link className="btn btn-primary" href="/status" style={{ marginTop: 'var(--space-4)' }}>
              Lihat status
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
