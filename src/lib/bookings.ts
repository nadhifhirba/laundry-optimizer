export const BOOKINGS_KEY = 'timbang-pesanan-v4';

export type BookingRecord = {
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
  service?: 'reguler' | 'express';
};

export const stages = ['Dikonfirmasi', 'Dijemput', 'Dicuci', 'Siap', 'Diantar'] as const;

const HOUR = 3_600_000;

export function stageAt(booking: BookingRecord, now: number) {
  const pickup = new Date(booking.pickupTime).getTime();
  const delivery = new Date(booking.deliveryTime).getTime();
  if (Number.isNaN(pickup) || Number.isNaN(delivery)) return booking.stageIndex;
  if (now < pickup) return 0;
  if (now < pickup + 2 * HOUR) return 1;
  if (now < delivery - 3 * HOUR) return 2;
  if (now < delivery) return 3;
  return 4;
}

export function orderNumber(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return 1000 + h;
}
