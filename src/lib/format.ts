const NBSP = '\u00a0';

export const MIN_KG = 1;
export const MAX_KG = 15;

export function formatRupiah(value: number) {
  return `Rp${NBSP}${new Intl.NumberFormat('id-ID').format(Math.round(value))}`;
}

export function formatKg(value: number) {
  const n = value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${n}${NBSP}kg`;
}

export function formatNumber(value: number) {
  return value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatAmount(value: number) {
  return value.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

export function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)}${NBSP}m` : `${km.toFixed(1).replace('.', ',')}${NBSP}km`;
}

export function formatHours(value: string) {
  return value.replace(/\s*-\s*/, '\u2013');
}

const stampFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Jakarta',
});

const WIB_OFFSET = 7 * 3_600_000;
const DAY = 24 * 3_600_000;

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function wibHour(time: number) {
  return new Date(time + WIB_OFFSET).getUTCHours();
}

export function wibDayStart(time: number, addDays = 0) {
  return Math.floor((time + WIB_OFFSET) / DAY) * DAY - WIB_OFFSET + addDays * DAY;
}

export function wibStamp(time: number) {
  const d = new Date(time + WIB_OFFSET);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(
    d.getUTCMinutes(),
  )}:00+07:00`;
}

export function formatStamp(value: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace('T', ' ');
  return stampFormat.format(date).replace(/\s(?=[^\s]+$)/, NBSP);
}

export function parseKg(text: string): { kg: number | null; error: string | null } {
  const raw = text.trim();
  if (raw === '') return { kg: null, error: 'Isi berat cucian dulu.' };
  if (!/^-?\d+([.,]\d+)?$/.test(raw)) return { kg: null, error: 'Tulis berat dengan angka, contoh 6,5.' };
  const value = Number(raw.replace(',', '.'));
  if (value <= 0) return { kg: null, error: value === 0 ? 'Berat tidak boleh nol.' : 'Berat tidak boleh minus.' };
  if (value < MIN_KG) return { kg: null, error: `Minimal ${MIN_KG} kg per pesanan.` };
  if (value > MAX_KG) return { kg: null, error: `Maksimal ${MAX_KG} kg per pesanan.` };
  return { kg: Math.round(value * 10) / 10, error: null };
}
