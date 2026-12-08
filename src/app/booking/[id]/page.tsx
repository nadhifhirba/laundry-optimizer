'use client';

import Link from 'next/link';
import { useMemo, useState, useEffect, type FormEvent, type ReactNode } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CalendarClock, CheckCircle2, ReceiptText, Sparkles } from 'lucide-react';
import { seedLaundries } from '@/lib/seed';
import { useLaundryStore } from '@/lib/store';

const STORAGE_KEY = 'laundry-bookings-v1';

type BookingRecord = {
  id: string;
  laundryId: string;
  laundryName: string;
  kg: number;
  pickupTime: string;
  deliveryTime: string;
  notes: string;
  totalPrice: number;
  stageIndex: number;
  createdAt: string;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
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

export default function BookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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
    const pickup = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const delivery = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    setPickupTime(toDateTimeLocalInput(pickup));
    setDeliveryTime(toDateTimeLocalInput(delivery));
  }, []);

  const totalPrice = useMemo(() => {
    if (!laundry) return 0;
    return kg * laundry.price_per_kg;
  }, [kg, laundry]);

  if (!laundry) {
    return (
      <div className="mx-auto max-w-2xl panel text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-[#63727F]">Booking</p>
        <h2 className="page-title mt-3">Laundry tidak ditemukan</h2>
        <p className="meta mt-2">Coba kembali ke dashboard untuk memilih tempat laundry yang aktif.</p>
        <Link
          href="/"
          className="btn-primary mt-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    if (!pickupTime || !deliveryTime) {
      setMessage('Lengkapi jadwal pickup dan delivery dulu ya.');
      return;
    }

    if (new Date(deliveryTime).getTime() <= new Date(pickupTime).getTime()) {
      setMessage('Waktu delivery harus setelah pickup.');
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
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as BookingRecord[];
      localStorage.setItem(STORAGE_KEY, JSON.stringify([booking, ...existing]));
      bookLaundry(laundry.id, kg);
      setSavedBooking(booking);
      setMessage('Booking berhasil disimpan. Cek detail status di bawah atau buka halaman status.');
      router.refresh();
    } catch {
      setMessage('Gagal menyimpan booking. Coba lagi ya.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="panel">
        <div className="flex items-center gap-2 text-sm text-[#5C6B78]">
          <Link href="/" className="inline-flex items-center gap-2 text-[#3F6350] transition hover:text-[#1A1F24]">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
          <span>•</span>
          <span>Booking Laundry</span>
        </div>

        <div className="mt-4 space-y-2">
          <p className="eyebrow">Siap booking</p>
          <h2 className="page-title">{laundry.name}</h2>
          <p className="meta">{laundry.address}</p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <MiniStat label="Harga/kg" value={formatCurrency(laundry.price_per_kg)} icon={<ReceiptText className="h-4 w-4" />} />
          <MiniStat label="Rating" value={laundry.rating.toFixed(1)} icon={<Sparkles className="h-4 w-4" />} />
          <MiniStat label="Jam operasional" value={laundry.open_hours} icon={<CalendarClock className="h-4 w-4" />} />
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="panel-soft">
            <label className="text-sm font-semibold text-[#1A1F24]">Berat cucian (kg)</label>
            <input
              type="number"
              min="1"
              step="0.5"
              aria-label="Berat cucian dalam kilogram"
              value={kg}
              onChange={(event) => setKg(Number(event.target.value))}
              className="field mt-2"
            />
            <p className="mt-2 text-xs text-[#63727F]">Gunakan estimasi berat total pakaian kotor kamu.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Waktu pickup" type="datetime-local" value={pickupTime} onChange={setPickupTime} />
            <Field label="Waktu delivery" type="datetime-local" value={deliveryTime} onChange={setDeliveryTime} />
          </div>

          <div className="panel-soft">
            <label className="text-sm font-semibold text-[#1A1F24]">Catatan khusus</label>
            <textarea
              rows={4}
              aria-label="Catatan khusus"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Contoh: pisahkan pakaian putih, jangan pakai pewangi kuat"
              className="field mt-2"
            />
          </div>

          {message ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[#B23A34]/20 bg-[#B23A34]/[0.06] p-4 text-sm text-[#B23A34]">
              {message}
            </div>
          ) : null}

          <button
            type="submit"
            className="btn-primary w-full"
          >
            <CheckCircle2 className="h-4 w-4" />
            Simpan booking
          </button>
        </form>
      </section>

      <aside className="space-y-4 panel">
        <p className="eyebrow">Ringkasan harga</p>
        <div className="rounded-2xl border border-[#B8D4E3] bg-[#F0F5F8] p-5">
          <p className="text-sm text-[#3F6350]">Estimasi total</p>
          <p className="metric mt-2 text-[#1A1F24]">{formatCurrency(totalPrice)}</p>
          <p className="meta mt-2">{kg.toFixed(1)} kg × {formatCurrency(laundry.price_per_kg)} / kg</p>
        </div>

        <div className="panel-soft space-y-3 text-sm text-[#1A1F24]">
          <SummaryLine label="Pickup" value={formatStamp(pickupTime)} />
          <SummaryLine label="Delivery" value={formatStamp(deliveryTime)} />
          <SummaryLine label="Lokasi" value={laundry.name} />
          <SummaryLine label="Status okupansi" value={laundry.status.toUpperCase()} />
        </div>

        {savedBooking ? (
          <div className="rounded-2xl border border-[#7BA989]/30 bg-[#7BA989]/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#1A1F24]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" />
                <path d="m8.4 12.2 2.5 2.5 4.7-4.9" />
              </svg>
              Booking tersimpan
            </p>
            <p className="small mt-1">Kode: {savedBooking.id}</p>
            <Link
              href="/status"
              className="btn-primary mt-4 w-full"
            >
              Lihat Status Booking
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function MiniStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="stat-tile p-3">
      <div className="flex items-center gap-2 eyebrow">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-sm font-semibold text-[#1A1F24]">{value}</p>
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: 'datetime-local';
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="panel-soft">
      <label className="text-sm font-semibold text-[#1A1F24]">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field mt-2"
      />
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#EEF2F5] pb-3 last:border-0 last:pb-0">
      <span className="text-[#63727F]">{label}</span>
      <span className="text-right font-medium text-[#1A1F24]">{value}</span>
    </div>
  );
}
