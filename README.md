# Laundry Optimizer

Pick a laundry nearby by price, distance, or rating, book a pickup slot, then follow the order
through its stages.

## What it does

- Lists seed laundries around Jakarta Pusat with price per kilo, opening hours, rating, and a
  capacity state (available / busy / full).
- Filters by capacity and sorts by nearest, cheapest, or top rated. Distance is a haversine
  calculation from a fixed point (-6.2088, 106.8456), not a live location.
- `/booking/[id]` takes weight, pickup and delivery times, and notes, then guards against a delivery
  time earlier than pickup.
- `/status` shows each booking as a five-stage track and lets you advance it one step.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Production check: `npm run build`.

## Status

Front end only. Bookings and status live in `localStorage`; there is no backend and no real
laundry integration. Capacity states come from the seed file. Note for local work: `Figtree` is
loaded without an explicit `weight` list because the weight array breaks the Next 16 Turbopack
font pipeline.

Stack: Next.js 16 (App Router), React 19, Tailwind 4, Zustand, lucide-react.
