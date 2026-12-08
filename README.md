# Laundry Optimizer

Weigh a load on the dial, see what every nearby laundry would charge for it, then book the pickup.

![The weighing dial on the home page](public/readme/hero.png)

## What it does

- **Weigh first.** A 0.5 kg slider drives the scale dial and the price drum; every laundry on the page
  shows its total for that load, and the cheapest open one is named under the dial.
- **Eight laundries around Jakarta Pusat**, each with price per kilo, distance from the fixed point at
  -6.2088, 106.8456, opening hours, rating, and current load against capacity.
- **Sort and filter** by nearest, cheapest, best rated, or by capacity state (tersedia, ramai, penuh).
- **Booking** at `/booking/[id]` takes the weight, pickup and delivery times, and notes, rejects a
  delivery earlier than the pickup, and prints a local receipt with a booking code.
- **Status** at `/status` shows each booking as a five stage track and advances it one stage per click.

Everything is front end only: bookings and the laundry load live in `localStorage`; there is no
backend and no real laundry integration.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Production check: `npm run build`.

Stack: Next.js 16 (App Router), React 19, Tailwind 4, Zustand. Type is Barlow Condensed over
JetBrains Mono, loaded through `next/font/google`.
