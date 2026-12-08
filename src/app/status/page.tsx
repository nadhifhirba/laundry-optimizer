"use client";

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock3, PackageSearch, RefreshCcw } from 'lucide-react';
import { seedLaundries } from '@/lib/seed';

const STORAGE_KEY = 'laundry-bookings-v1';

const stages = ['Confirmed', 'Picked Up', 'Washing', 'Ready', 'Delivered'] as const;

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

const sampleBookings: BookingRecord[] = [
  {
    id: 'booking-sample-1',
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
    id: 'booking-sample-2',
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

export default function StatusPage() {
  const [hydrated, setHydrated] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    setHydrated(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setBookings(JSON.parse(stored) as BookingRecord[]);
        return;
      }
      setBookings(sampleBookings);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleBookings));
    } catch {
      setBookings(sampleBookings);
    }
  }, []);

  const stats = useMemo(() => {
    const totalKg = bookings.reduce((sum, item) => sum + item.kg, 0);
    const delivered = bookings.filter((item) => item.stageIndex === stages.length - 1).length;
    const active = bookings.length - delivered;
    return { totalKg, delivered, active };
  }, [bookings]);

  const advanceStatus = (bookingId: string) => {
    setBookings((current) => {
      const updated = current.map((booking) =>
        booking.id === bookingId
          ? { ...booking, stageIndex: Math.min(booking.stageIndex + 1, stages.length - 1) }
          : booking,
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  if (!hydrated) {
    return (
      <div className="panel rise" role="status">
        <p className="meta">Memuat status booking…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="panel" aria-labelledby="status-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Pelacakan</p>
            <h2 id="status-heading" className="page-title mt-2">Status booking</h2>
            <p className="meta mt-2 max-w-2xl">
              Setiap booking baru masuk ke Confirmed, lalu bisa maju satu langkah sampai Delivered.
              Perubahan hanya tersimpan di browser ini.
            </p>
          </div>
          <div className="panel-soft text-sm font-semibold text-[#1A1F24]">
            {bookings.length} booking
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Metric label="Total kilo" value={`${stats.totalKg.toFixed(1)} kg`} />
          <Metric label="Sedang berjalan" value={`${stats.active}`} />
          <Metric label="Selesai" value={`${stats.delivered}`} />
        </div>
      </section>

      {bookings.length === 0 ? (
        <div className="panel text-center">
          <p className="meta">Belum ada booking. Buat satu dari halaman cari laundry.</p>
          <Link href="/" className="btn-ghost mt-4">Cari laundry</Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <article key={'booking-' + booking.id} className="panel">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="status-badge open">{stages[booking.stageIndex]}</span>
                    <span className="status-badge" style={{ background: 'rgba(184,212,227,0.22)', color: '#1A1F24' }}>
                      {booking.kg.toFixed(1)} kg
                    </span>
                    <span className="status-badge" style={{ background: 'rgba(123,169,137,0.12)', color: '#3F6350' }}>
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>

                  <div>
                    <h3 className="section-title">{booking.laundryName}</h3>
                    <p className="meta mt-1">Kode booking: {booking.id}</p>
                    <p className="small mt-1">Catatan: {booking.notes || '-'}</p>
                  </div>

                  <div className="grid gap-2 text-sm text-[#5C6B78] sm:grid-cols-2">
                    <span className="inline-flex items-center gap-2 rounded-2xl border border-[#EEF2F5] bg-white px-3 py-2">
                      <Clock3 className="h-4 w-4 text-[#7BA989]" aria-hidden="true" />
                      Pickup: {booking.pickupTime.replace('T', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-2xl border border-[#EEF2F5] bg-white px-3 py-2">
                      <PackageSearch className="h-4 w-4 text-[#7BA989]" aria-hidden="true" />
                      Delivery: {booking.deliveryTime.replace('T', ' ')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => advanceStatus(booking.id)}
                  disabled={booking.stageIndex >= stages.length - 1}
                  className="btn-primary"
                >
                  {booking.stageIndex >= stages.length - 1 ? 'Sudah delivered' : 'Update status'}
                  <RefreshCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="panel-soft mt-5">
                <div className="stage-track text-center">
                  {stages.map((stage, index) => {
                    const done = index < booking.stageIndex;
                    const current = index === booking.stageIndex;
                    return (
                      <div key={'stage-' + stage}>
                        <div className="stage-dot" data-state={done ? 'done' : current ? 'current' : 'idle'}>
                          {done ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                        </div>
                        <p className={`mt-2 text-[10px] font-bold uppercase tracking-[0.14em] sm:text-xs ${done || current ? 'text-[#3F6350]' : 'text-[#63727F]'}`}>
                          {stage}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div
                  className="meter-wrap mt-5"
                  role="progressbar"
                  aria-label={`Progres booking ${booking.laundryName}`}
                  aria-valuemin={1}
                  aria-valuemax={stages.length}
                  aria-valuenow={booking.stageIndex + 1}
                  aria-valuetext={`${stages[booking.stageIndex]} — langkah ${booking.stageIndex + 1} dari ${stages.length}`}
                >
                  <div className="meter">
                    <div className="meter-fill" style={{ width: `${(booking.stageIndex / (stages.length - 1)) * 100}%` }} />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="meta">Butuh booking baru?</p>
          <Link href="/" className="btn-ghost">
            Buka daftar laundry
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-tile">
      <p className="eyebrow">{label}</p>
      <p className="metric mt-2 text-[#1A1F24]">{value}</p>
    </div>
  );
}
