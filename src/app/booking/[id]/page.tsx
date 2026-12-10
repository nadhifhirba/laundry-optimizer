'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { PriceDrum } from '@/components/price-drum';
import { ScaleDial } from '@/components/scale-dial';
import { useWeight } from '@/components/use-weight';
import { WeighStepper } from '@/components/weigh-control';
import { BOOKINGS_KEY, orderNumber, type BookingRecord } from '@/lib/bookings';
import { formatHours, formatKg, formatRupiah, formatStamp } from '@/lib/format';
import { seedLaundries } from '@/lib/seed';
import { useLaundryStore } from '@/lib/store';

const NOTE_LIMIT = 200;
const MAX_DAYS_AHEAD = 7;

function toDateTimeLocalInput(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function validateTimes(pickup: string, delivery: string) {
  const errors: { pickup: string | null; delivery: string | null } = { pickup: null, delivery: null };
  const now = Date.now();
  const p = pickup ? new Date(pickup).getTime() : NaN;
  const d = delivery ? new Date(delivery).getTime() : NaN;

  if (!pickup) errors.pickup = 'Isi waktu jemput.';
  else if (Number.isNaN(p)) errors.pickup = 'Format waktu jemput tidak dikenali.';
  else if (p < now - 5 * 60_000) errors.pickup = 'Waktu jemput sudah lewat. Pilih waktu berikutnya.';
  else if (p > now + MAX_DAYS_AHEAD * 86_400_000)
    errors.pickup = `Jemput paling lambat ${MAX_DAYS_AHEAD} hari dari sekarang.`;

  if (!delivery) errors.delivery = 'Isi waktu antar.';
  else if (Number.isNaN(d)) errors.delivery = 'Format waktu antar tidak dikenali.';
  else if (!errors.pickup && d <= p) errors.delivery = 'Waktu antar harus setelah waktu jemput.';
  else if (d > now + (MAX_DAYS_AHEAD + 3) * 86_400_000)
    errors.delivery = 'Waktu antar terlalu jauh. Pilih paling lambat 10 hari dari sekarang.';

  return errors;
}

const statusLabel = { open: 'Tersedia', busy: 'Ramai', full: 'Penuh' } as const;

export default function BookingPage() {
  const params = useParams<{ id: string }>();
  const bookLaundry = useLaundryStore((state) => state.bookLaundry);
  const laundry = useMemo(() => seedLaundries.find((item) => item.id === params.id), [params.id]);

  const weight = useWeight(5);
  const [pickupTime, setPickupTime] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(null);

  const { setKg } = weight;

  useEffect(() => {
    const now = new Date();
    setPickupTime(toDateTimeLocalInput(new Date(now.getTime() + 2 * 60 * 60 * 1000)));
    setDeliveryTime(toDateTimeLocalInput(new Date(now.getTime() + 24 * 60 * 60 * 1000)));

    const fromUrl = Number(new URLSearchParams(window.location.search).get('kg'));
    if (Number.isFinite(fromUrl) && fromUrl >= 1 && fromUrl <= 15) setKg(fromUrl);
  }, [setKg]);

  const kg = weight.shown;
  const totalPrice = laundry ? Math.round(kg * laundry.price_per_kg) : 0;
  const timeErrors = validateTimes(pickupTime, deliveryTime);
  const noteError = notes.length > NOTE_LIMIT ? `Catatan terlalu panjang, maksimal ${NOTE_LIMIT} huruf.` : null;
  const blocker = !weight.valid
    ? weight.error
    : timeErrors.pickup || timeErrors.delivery || noteError;
  const canSubmit = !blocker;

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
    if (!canSubmit) return;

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
      <section className="floor floor-order" aria-labelledby="judul">
        <div className="order-id">
          <Link className="back-link" href="/">
            Semua laundry
          </Link>
          <h1 className="page-title" id="judul">
            {laundry.name}
          </h1>
          <p className="on-blue">{laundry.address}</p>
          <p className="on-blue">
            {statusLabel[laundry.status]}, <span className="figure">{laundry.current_load_kg}</span> dari{' '}
            <span className="figure">{laundry.capacity_kg}</span>&nbsp;kg terisi. Buka{' '}
            {formatHours(laundry.open_hours)}.
          </p>
        </div>

        <div className="floor-weigh">
          <WeighStepper
            id="berat"
            text={weight.text}
            shown={weight.shown}
            error={weight.error}
            onText={weight.setText}
            onStep={weight.setKg}
          />
        </div>

        <div className="rig">
          <div className="rig-dial" data-stale={weight.valid ? undefined : 'true'}>
            <ScaleDial kg={kg} onChange={weight.setKg} caption="untuk pesanan ini" />
          </div>
          <div className="plate settle">
            <PriceDrum value={totalPrice} label="Perkiraan harga" stale={!weight.valid} />
            <p className="plate-caption">
              Perkiraan harga, {formatKg(kg)} dengan tarif {formatRupiah(laundry.price_per_kg)} per&nbsp;kg
            </p>
          </div>
        </div>
      </section>

      <section className="sheet">
        <div className="shell">
          <form onSubmit={handleSubmit} className="order-form" noValidate>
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
                    aria-invalid={timeErrors.pickup ? 'true' : undefined}
                    aria-describedby={timeErrors.pickup ? 'pickup-error' : undefined}
                  />
                  {timeErrors.pickup ? (
                    <p className="field-error" id="pickup-error" role="alert">
                      {timeErrors.pickup}
                    </p>
                  ) : null}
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
                    aria-invalid={timeErrors.delivery ? 'true' : undefined}
                    aria-describedby={timeErrors.delivery ? 'delivery-error' : undefined}
                  />
                  {timeErrors.delivery ? (
                    <p className="field-error" id="delivery-error" role="alert">
                      {timeErrors.delivery}
                    </p>
                  ) : null}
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
                  placeholder="Contoh: pisahkan pakaian putih, tanpa pewangi."
                  onChange={(event) => setNotes(event.target.value)}
                  aria-invalid={noteError ? 'true' : undefined}
                  aria-describedby="catatan-note"
                />
                <p className={noteError ? 'field-error' : 'field-note'} id="catatan-note" role={noteError ? 'alert' : undefined}>
                  {noteError ?? 'Kosongkan kalau tidak ada permintaan khusus.'}{' '}
                  <span className="figure count">
                    {notes.length}/{NOTE_LIMIT}
                  </span>
                </p>
              </div>
            </div>

            <div className="slip">
              <h2 className="slip-title">Rincian pesanan</h2>
              <dl className="slip-lines">
                <div>
                  <dt>Berat</dt>
                  <dd className="figure">{formatKg(kg)}</dd>
                </div>
                <div>
                  <dt>Tarif per kg</dt>
                  <dd className="figure">{formatRupiah(laundry.price_per_kg)}</dd>
                </div>
                <div>
                  <dt>Jemput</dt>
                  <dd className="figure">{timeErrors.pickup ? '-' : formatStamp(pickupTime)}</dd>
                </div>
                <div>
                  <dt>Antar</dt>
                  <dd className="figure">{timeErrors.delivery ? '-' : formatStamp(deliveryTime)}</dd>
                </div>
              </dl>
              <p className="slip-total">
                <span>Perkiraan harga</span>
                <strong className="figure">{formatRupiah(totalPrice)}</strong>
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
                <>
                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={!canSubmit}
                    aria-describedby={canSubmit ? undefined : 'submit-reason'}
                  >
                    Pesan laundry
                  </button>
                  {!canSubmit ? (
                    <p className="field-error" id="submit-reason">
                      Belum bisa dipesan: {blocker?.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
