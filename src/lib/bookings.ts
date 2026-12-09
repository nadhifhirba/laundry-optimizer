export const BOOKINGS_KEY = 'laundry-optimizer-bookings';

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
};

export function orderNumber(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return 1000 + h;
}
