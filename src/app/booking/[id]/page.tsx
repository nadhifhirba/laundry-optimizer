'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { LoadGauge } from '@/components/load-gauge';
import { PriceDrum } from '@/components/price-drum';
import { ScaleDial } from '@/components/scale-dial';
import { useWeight } from '@/components/use-weight';
import { WeighStepper } from '@/components/weigh-control';
import { BOOKINGS_KEY, orderNumber, type BookingRecord } from '@/lib/bookings';
import { formatAmount, formatHours, formatKg, formatRupiah, formatStamp } from '@/lib/format';
import { fits, formatTurnaround, openWindow, remainingKg, statusLabel } from '@/lib/laundry';
import { useLaundryStore } from '@/lib/store';

const NOTE_LIMIT = 200;
const LEAD_MINUTES = 60;
const DAY_NAMES = ['Hari ini', 'Besok', 'Lusa'];

type Service = 'reguler' | 'express';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function localStamp(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

const dayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

export default function BookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const laundries = useLaundryStore((state) => state.laundries);
  const bookLaundry = useLaundryStore((state) => state.bookLaundry);
  const laundry = useMemo(() => laundries.find((item) => item.id === params.id), [laundries, params.id]);

  useEffect(() => {
    if (laundry) document.title = `${laundry.name} · Timbang`;
  }, [laundry]);

  const weight = useWeight(5);
  const [now, setNow] = useState<number | null>(null);
  const [service, setService] = useState<Service>('reguler');
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(null);

  const { setKg } = weight;

  useEffect(() => {
    setNow(Date.now());
    const fromUrl = Number(new URLSearchParams(window.location.search).get('kg'));
    if (Number.isFinite(fromUrl) && fromUrl >= 1 && fromUrl <= 15) setKg(fromUrl);
  }, [setKg]);

  const days = useMemo(() => {
    if (now === null || !laundry) return [];
    const { from, to } = openWindow(laundry.open_hours);
    return DAY_NAMES.map((name, offset) => {
      const base = new Date(now);
      base.setHours(0, 0, 0, 0);
      base.setDate(base.getDate() + offset);
      const slots = [];
      for (let minute = Math.ceil(from / 60) * 60; minute + 60 <= to; minute += 60) {
        const start = new Date(base.getTime() + minute * 60_000);
        slots.push({
          value: localStamp(start),
          label: `${pad(start.getHours())}.00`,
          past: start.getTime() < now + LEAD_MINUTES * 60_000,
        });
      }
      return { name, date: dayFormat.format(base), slots };
    });
  }, [now, laundry]);

  useEffect(() => {
    if (slot || days.length === 0) return;
    for (let index = 0; index < days.length; index += 1) {
      const first = days[index].slots.find((item) => !item.past);
      if (first) {
        setDay(index);
        setSlot(first.value);
        return;
      }
    }
  }, [days, slot]);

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

  const kg = weight.shown;
  const express = service === 'express' ? laundry.express : null;
  const rate = laundry.price_per_kg + (express?.surcharge ?? 0);
  const hours = express?.hours ?? laundry.regular_hours;
  const washPrice = Math.round(kg * rate);
  const totalPrice = washPrice + laundry.pickup_fee;
  const deliveryTime = slot ? localStamp(new Date(new Date(slot).getTime() + hours * 3_600_000)) : '';
  const left = remainingKg(laundry);
  const fitsHere = fits(laundry, kg);
  const noteError = notes.length > NOTE_LIMIT ? `Catatan terlalu panjang, maksimal ${NOTE_LIMIT} huruf.` : null;
  const blocker = !weight.valid
    ? weight.error
    : !fitsHere
      ? laundry.status === 'full'
        ? 'Laundry ini penuh untuk hari ini.'
        : `Sisa kapasitas hanya ${formatAmount(left)} kg.`
      : !slot
        ? 'Pilih jam jemput.'
        : noteError;
  const canSubmit = !blocker;
  const currentDay = days[day];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    if (!canSubmit || !slot) return;

    const booking: BookingRecord = {
      id: `booking-${Date.now()}`,
      laundryId: laundry.id,
      laundryName: laundry.name,
      kg,
      pickupTime: slot,
      deliveryTime,
      notes: notes.trim(),
      totalPrice,
      stageIndex: 0,
      createdAt: new Date().toISOString(),
      service,
    };

    try {
      const existing = JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]') as BookingRecord[];
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify([booking, ...existing]));
      bookLaundry(laundry.id, kg);
      setSavedBooking(booking);
      setMessage('Pesanan tersimpan di perangkat ini.');
      router.push(`/status?baru=${booking.id}`);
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
            {statusLabel[laundry.status]}. Sisa <span className="figure">{formatAmount(left)}</span>&nbsp;kg dari{' '}
            <span className="figure">{laundry.capacity_kg}</span>&nbsp;kg hari ini. Buka{' '}
            {formatHours(laundry.open_hours)}.
          </p>
          <div className="order-gauge">
            <LoadGauge load={laundry.current_load_kg} capacity={laundry.capacity_kg} kg={kg} ok={fitsHere} />
          </div>
        </div>

        <div className="rig">
          <div className="rig-dial" data-stale={weight.valid ? undefined : 'true'}>
            <ScaleDial kg={kg} onChange={weight.setKg} caption="untuk pesanan ini" />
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
          />
        </div>

        <div className="plate settle">
          <PriceDrum value={totalPrice} label="Perkiraan harga" stale={!weight.valid} />
          <p className="plate-caption">
            {`Perkiraan harga, ${formatKg(kg)} dengan tarif${express ? ' express' : ''} ${formatRupiah(rate)} per kg${
              laundry.pickup_fee ? `, ditambah antar-jemput ${formatRupiah(laundry.pickup_fee)}` : ''
            }.`}
          </p>
        </div>
      </section>

      <section className="sheet">
        <div className="shell">
          <form onSubmit={handleSubmit} className="order-form" noValidate>
            <div className="form-fields">
              <fieldset className="field-set">
                <legend className="field-label">Layanan</legend>
                <div className="segments service">
                  <button
                    type="button"
                    className="segment"
                    aria-pressed={service === 'reguler'}
                    onClick={() => setService('reguler')}
                  >
                    Reguler, {formatTurnaround(laundry.regular_hours)}
                  </button>
                  {laundry.express ? (
                    <button
                      type="button"
                      className="segment"
                      aria-pressed={service === 'express'}
                      onClick={() => setService('express')}
                    >
                      Express, {formatTurnaround(laundry.express.hours)}
                    </button>
                  ) : null}
                </div>
                <p className="field-note">
                  {laundry.express
                    ? `Express menambah ${formatRupiah(laundry.express.surcharge)} per kg.`
                    : 'Laundry ini belum punya layanan express.'}
                </p>
              </fieldset>

              <fieldset className="field-set">
                <legend className="field-label">Jam jemput</legend>
                <div className="chips day-tabs" role="group" aria-label="Hari jemput">
                  {days.map((item, index) => (
                    <button
                      key={'day-' + item.name}
                      type="button"
                      className="chip"
                      aria-pressed={day === index}
                      onClick={() => setDay(index)}
                    >
                      {item.name}
                      <span className="chip-count">{item.date}</span>
                    </button>
                  ))}
                </div>
                {currentDay ? (
                  currentDay.slots.every((item) => item.past) ? (
                    <p className="field-note">Jam jemput hari ini sudah habis. Pilih besok.</p>
                  ) : (
                    <div className="slots" role="radiogroup" aria-label={`Jam jemput ${currentDay.name}`}>
                      {currentDay.slots.filter((item) => !item.past).map((item) => (
                        <button
                          key={'slot-' + item.value}
                          type="button"
                          role="radio"
                          className="slot"
                          aria-checked={slot === item.value}
                          onClick={() => setSlot(item.value)}
                        >
                          <span className="figure">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )
                ) : null}
                <p className="field-note">
                  {slot
                    ? `Diantar kembali sekitar ${formatStamp(deliveryTime)}, ${formatTurnaround(hours)} setelah dijemput.`
                    : 'Jemput paling cepat satu jam dari sekarang, selama jam buka.'}
                </p>
              </fieldset>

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
                <div className="field-foot">
                  <p className={noteError ? 'field-error' : 'field-note'} id="catatan-note" role={noteError ? 'alert' : undefined}>
                    {noteError ?? 'Kosongkan kalau tidak ada permintaan khusus.'}
                  </p>
                  <span className="figure count">
                    {notes.length}/{NOTE_LIMIT}
                  </span>
                </div>
              </div>
            </div>

            <div className="slip">
              <h2 className="slip-title">Rincian pesanan</h2>
              <dl className="slip-lines">
                <div>
                  <dt>Cuci {formatKg(kg)}</dt>
                  <dd className="figure">{formatRupiah(washPrice)}</dd>
                </div>
                <div>
                  <dt>Layanan</dt>
                  <dd>{express ? `Express, +${formatRupiah(express.surcharge)}/kg` : 'Reguler'}</dd>
                </div>
                <div>
                  <dt>Antar-jemput</dt>
                  <dd className="figure">{laundry.pickup_fee ? formatRupiah(laundry.pickup_fee) : 'Gratis'}</dd>
                </div>
                <div>
                  <dt>Jemput</dt>
                  <dd className="figure">{slot ? formatStamp(slot) : '-'}</dd>
                </div>
                <div>
                  <dt>Antar</dt>
                  <dd className="figure">{slot ? formatStamp(deliveryTime) : '-'}</dd>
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
                    Pesan di {laundry.name}
                  </button>
                  {!canSubmit ? (
                    <p className="field-error" id="submit-reason">
                      {weight.valid ? `Belum bisa dipesan: ${blocker?.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.` : 'Belum bisa dipesan. Perbaiki berat cucian di atas.'}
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
