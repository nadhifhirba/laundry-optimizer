import type { Laundry } from './seed';

export const statusLabel: Record<Laundry['status'], string> = {
  open: 'Lega',
  busy: 'Ramai',
  full: 'Penuh',
};

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function remainingKg(laundry: Laundry) {
  return Math.max(0, laundry.capacity_kg - laundry.current_load_kg);
}

export function fits(laundry: Laundry, kg: number) {
  return laundry.status !== 'full' && remainingKg(laundry) >= kg;
}

export function valueCost(laundry: Laundry) {
  const busy = laundry.current_load_kg / laundry.capacity_kg >= 0.8 ? 1500 : 0;
  return laundry.price_per_kg + (5 - laundry.rating) * 2000 + busy + laundry.pickup_fee / 5;
}

export function bestPick(laundries: Laundry[], kg: number) {
  const open = laundries.filter((laundry) => fits(laundry, kg));
  if (!open.length) return null;
  return open.reduce((best, laundry) => (valueCost(laundry) < valueCost(best) ? laundry : best));
}

export function formatTurnaround(hours: number) {
  return hours % 24 === 0 ? `${hours / 24} hari` : `${hours} jam`;
}

export function openWindow(openHours: string) {
  const [from, to] = openHours.split('-').map((part) => {
    const [h, m] = part.trim().split('.').map(Number);
    return h * 60 + (m || 0);
  });
  return { from, to };
}
