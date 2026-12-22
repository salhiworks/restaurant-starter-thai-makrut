# Little Makrut — Four flavors

**Live demo:** https://restaurant-demo-thai-makrut.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a Thai restaurant, built on the Profit Studio
Restaurant & Ordering Engine. Every Thai table has a caddy with four jars, so
the site has four: press sour, salty, hot or sweet on the counter and the
whole page takes that colour, a giant word fills the screen and the dish
that leads with it lands in the middle of its letters, ready to order. The
menu below changes ground with its part; tracking puts a jar on a beam for
each step until it is level. Menu, pickup and delivery, scheduled orders,
checkout, live order tracking and the restaurant's dashboard are included.

Little Makrut is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5760 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, `DESIGN.md` for why it looks as it does, and `RESTAURANT_ENGINE.md`
for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
