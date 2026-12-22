#!/usr/bin/env node
// Builds Little Makrut's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_makrut_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-makrut-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55021';
process.env.RTE_HARNESS_POSTGREST_PORT = '55022';
process.env.RTE_HARNESS_AUTH_PORT = '55023';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@little-makrut.example', password: 'makrut-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5760', gatewayPort: 55021, postgrestPort: 55022, authPort: 55023 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Little Makrut', phone: '+15035550138', email: 'hello@little-makrut.example',
      addressLine1: '2914 SE Alder Row', locality: 'Portland', region: 'OR', postcode: '97214', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/Los_Angeles',
      pickupEnabled: true, pickupPrepMinutes: 20, deliveryEnabled: true, deliveryPrepMinutes: 45,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 3, slotMinutes: 15,
      // Oregon has no sales tax, so no tax line is added (the owner sets the real rule).
      taxMode: 'none', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Lunch and dinner, closed on Monday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [
      ...[2, 3, 4].flatMap((d) => [P(d, '11:30', '14:30'), P(d, '17:00', '21:30')]),
      ...[5, 6].map((d) => P(d, '11:30', '22:30')), P(7, '11:30', '21:00'),
    ],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Buckman & Sunnyside', fee: 299, minimum: 1800, freeOver: 5000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Hawthorne & Richmond', fee: 399, minimum: 2000, active: true, postcodes: [{ postcode: '97215' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Alberta & Irvington', fee: 549, minimum: 3000, active: true, postcodes: [{ postcode: '97212' }, { postcode: '97211' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Sellwood', fee: 599, minimum: 3500, active: false, postcodes: [{ postcode: '97202' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const BRINGS = {
    'Crispy fried egg': ['eggs'],
    'Shrimp': ['crustaceans'],
    'Fried tofu': ['soybeans'],
    'Extra protein': ['crustaceans', 'soybeans'],
    'Prik nam pla on the side': ['fish'],
    'Evaporated milk': ['milk'],
    'Oat milk': ['gluten'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  // The website draws this group as a row of chilies, mildest first: keep the order.
  const spice = await group({ name: 'Spice level', description: 'We cook to this level. Thai hot is a lot of chilies.', min: 1, max: 1, options: [o('No heat'), o('Mild'), o('Medium', 0, true), o('Hot'), o('Thai hot')] });
  const wok = await group({ name: 'Protein', min: 1, max: 1, options: [o('Pork', 0, true), o('Chicken'), o('Fried tofu'), o('Beef', 200), o('Shrimp', 350)] });
  const padThai = await group({ name: 'Protein', min: 1, max: 1, options: [o('Shrimp', 0, true), o('Chicken'), o('Fried tofu'), o('Pork')] });
  const kraPao = await group({ name: 'Protein', min: 1, max: 1, options: [o('Minced chicken', 0, true), o('Minced pork'), o('Fried tofu'), o('Crispy pork belly', 300), o('Shrimp', 350)] });
  const curry = await group({ name: 'Protein', min: 1, max: 1, options: [o('Chicken thigh', 0, true), o('Beef', 200), o('Fried tofu'), o('Shrimp', 350)] });
  const rice = await group({ name: 'Rice', min: 1, max: 1, options: [o('Jasmine rice', 0, true), o('Sticky rice', 100), o('Brown jasmine rice', 100), o('No rice')] });
  const stickySide = await group({ name: 'With it', min: 0, max: 1, options: [o('Sticky rice', 350), o('Jasmine rice', 250)] });
  const extras = await group({ name: 'Add to it', description: 'Up to three.', min: 0, max: 3, options: [o('Crispy fried egg', 250), o('Extra protein', 400), o('Extra vegetables', 200), o('Prik nam pla on the side', 50)] });
  const somTam = await group({ name: 'Pounded with', min: 1, max: 1, options: [o('Dried shrimp and peanuts', 0, true), o('Peanuts, no shrimp'), o('Dried shrimp, no peanuts')] });
  const skewers = await group({ name: 'Dip', min: 1, max: 1, options: [o('Jaew, roasted chili', 0, true), o('Sweet chili')] });
  const sweetness = await group({ name: 'Sweetness', min: 1, max: 1, options: [o('Full', 0, true), o('Half'), o('A little')] });
  const milk = await group({ name: 'Milk', min: 1, max: 1, options: [o('Evaporated milk', 0, true), o('Coconut milk'), o('Oat milk', 75), o('No milk, with lime')] });

  // ---- Menu -------------------------------------------------------------------
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const snacks = await cat({ name: 'Salads & snacks', description: 'Pounded, dressed or fried when you order. Lime first, everything else after.' });
  const noodles = await cat({ name: 'Noodles', description: 'One wok, one portion at a time, on the highest flame we have.' });
  const over = await cat({ name: 'Over rice', description: 'Lunch-counter plates. Jasmine rice underneath, a fried egg if you are wise.' });
  const curries = await cat({ name: 'Curries', description: 'Pastes are pounded here. Each comes with rice in its own box.' });
  const sides = await cat({ name: 'Rice & sides', description: 'To put out the fire, or to start one.' });
  const sweets = await cat({ name: 'Sweets', description: 'Coconut, fruit and a pinch of salt.' });
  const drinks = await cat({ name: 'Tea & coffee', description: 'Brewed strong, poured over crushed ice.' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, maxQuantity: 10, ...withOptions(i) } })).id; return ids[i.name]; };
  const WOK = ['gluten', 'soybeans', 'fish', 'molluscs'];

  await item({ categoryId: snacks, name: 'Larb gai', description: 'Minced chicken with lime, mint, shallots and toasted rice powder.', price: 1450, groupIds: [spice, stickySide], ...A(['fish']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: snacks, name: 'Som tam', description: 'Green papaya pounded with lime, palm sugar, fish sauce, tomato and long beans.', price: 1300, groupIds: [spice, somTam, stickySide], ...A(['fish', 'peanuts', 'crustaceans']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: snacks, name: 'Tod mun pla', description: 'Six red curry fish cakes with long bean and makrut lime leaf. Cucumber relish.', price: 1250, ...A(['fish', 'eggs', 'crustaceans', 'peanuts']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: snacks, name: 'Moo ping', description: 'Pork skewers glazed with coconut milk over charcoal.', variants: [v('Three skewers', 950), v('Five skewers', 1450)], groupIds: [skewers, stickySide], ...A(['gluten', 'soybeans', 'fish', 'molluscs']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: snacks, name: 'Crispy spring rolls', description: 'Glass noodles, cabbage and carrot, fried hard. Sweet plum sauce.', price: 975, ...A(['gluten', 'soybeans']), dietaryTags: ['vegan'] });

  await item({ categoryId: noodles, name: 'Pad see ew', description: 'Wide rice noodles charred in dark soy with Chinese broccoli and egg.', price: 1625, groupIds: [wok, spice, extras], ...A([...WOK, 'eggs']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: noodles, name: 'Pad Thai', description: 'Thin noodles, tamarind, tofu, egg and garlic chives. Peanuts and chili on the side.', price: 1650, groupIds: [padThai, spice, extras], ...A(['fish', 'eggs', 'peanuts', 'soybeans', 'crustaceans']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: noodles, name: 'Pad kee mao', description: 'Drunken noodles: holy basil, long chilies, green peppercorns, a lot of smoke.', price: 1625, groupIds: [wok, spice, extras], ...A(WOK), dietaryTags: ['spicy', 'dairy_free'] });
  await item({ categoryId: noodles, name: 'Khao soi', description: 'Chiang Mai curry noodles with a chicken leg, pickled mustard greens and a crisp nest on top.', price: 1775, groupIds: [spice], ...A(['gluten', 'eggs', 'fish', 'soybeans', 'crustaceans', 'mustard']), dietaryTags: ['dairy_free'] });

  await item({ categoryId: over, name: 'Pad kra pao', description: 'Holy basil, garlic and bird’s eye chilies over rice, with a crispy fried egg.', price: 1575, groupIds: [kraPao, spice, rice, extras], ...A([...WOK, 'eggs']), dietaryTags: ['spicy', 'dairy_free'] });
  await item({ categoryId: over, name: 'Cashew chicken', description: 'Roasted chili jam, onion, dried chilies and a fistful of cashews.', price: 1625, groupIds: [spice, rice, extras], ...A([...WOK, 'nuts', 'crustaceans']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: over, name: 'Garlic pepper pork', description: 'Seared pork under fried garlic and cracked pepper. Cucumber on the side.', price: 1575, groupIds: [rice, extras], ...A(WOK), dietaryTags: ['dairy_free'] });
  await item({ categoryId: over, name: 'Basil eggplant', description: 'Long eggplant and fried tofu in yellow bean sauce with Thai basil. No fish sauce.', price: 1475, groupIds: [spice, rice], ...A(['gluten', 'soybeans']), dietaryTags: ['vegan'] });

  await item({ categoryId: curries, name: 'Green curry', description: 'The hottest of the three. Thai eggplant, pea eggplant and basil.', price: 1725, groupIds: [curry, spice, rice], ...A(['fish', 'crustaceans']), dietaryTags: ['spicy', 'gluten_free', 'dairy_free'] });
  await item({ categoryId: curries, name: 'Panang curry', description: 'Thick and nutty, cooked down until it clings. Shredded makrut lime leaf on top.', price: 1750, groupIds: [curry, spice, rice], ...A(['fish', 'crustaceans', 'peanuts']), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: curries, name: 'Massaman short rib', description: 'Braised four hours with potato, onion, peanuts and cinnamon.', price: 2250, groupIds: [spice, rice], ...A(['fish', 'crustaceans', 'peanuts']), dietaryTags: ['gluten_free', 'dairy_free'] });

  await item({ categoryId: sides, name: 'Crab fried rice', description: 'Dungeness crab, egg and white pepper. Squeeze the lime.', price: 2150, ...A(['crustaceans', 'eggs', 'fish', 'soybeans', 'gluten']), dietaryTags: ['dairy_free'] });
  await item({ categoryId: sides, name: 'Jasmine rice', price: 300, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: sides, name: 'Sticky rice', description: 'Steamed in a basket. Eat it with your fingers.', price: 400, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: sides, name: 'Crispy fried egg', description: 'Lacy edges, soft yolk.', price: 275, ...A(['eggs']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: sides, name: 'Morning glory', description: 'Stir-fried with garlic, chilies and yellow bean.', price: 1050, groupIds: [spice], ...A(['gluten', 'soybeans']), dietaryTags: ['vegan'] });
  await item({ categoryId: sides, name: 'Prik nam pla', description: 'Bird’s eye chilies in fish sauce and lime. Two ounces.', price: 150, ...A(['fish']), dietaryTags: ['spicy', 'gluten_free'] });

  await item({ categoryId: sweets, name: 'Mango sticky rice', description: 'Ripe mango, warm coconut rice, salted coconut cream and crisp mung beans.', price: 1100, ...A([], ['sesame']), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: sweets, name: 'Coconut ice cream', description: 'Three scoops in the shell with peanuts, sweet corn and palm seeds.', price: 925, ...A(['peanuts']), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: sweets, name: 'Banana roti', description: 'Fried in butter, cut in nine, condensed milk over everything.', price: 950, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });

  const big = (a, b) => [v('16 oz', a), v('24 oz', b)];
  await item({ categoryId: drinks, name: 'Thai iced tea', description: 'Orange, creamy, and stronger than it looks.', variants: big(525, 675), groupIds: [milk, sweetness], ...A(['milk']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Butterfly pea limeade', description: 'Blue until the lime goes in.', variants: big(550, 700), groupIds: [sweetness], ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Oliang', description: 'Black iced coffee brewed through a cloth filter with roasted corn and sesame.', variants: big(500, 650), groupIds: [sweetness], ...A(['sesame', 'soybeans']), dietaryTags: ['vegan'] });
  await item({ categoryId: drinks, name: 'Hot jasmine tea', description: 'A pot for two.', price: 450, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Sparkling water', price: 350, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });

  // Tonight: the coconut ice cream and the large limeade are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const largeLimeade = all().find((i) => i.id === ids['Butterfly pea limeade']).variants.find((x) => x.name === '24 oz');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: largeLimeade.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Coconut ice cream'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const tea = all().find((i) => i.id === ids['Thai iced tea']);
  const teaOptions = adminMenu.modifierGroups.filter((g) => [milk, sweetness].includes(g.id)).map((g) => (g.options.find((x) => x.isDefault) ?? g.options[0]).id);
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: tea.id, quantity: 1, variantId: tea.variants[0].id, options: teaOptions }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+15035550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 57;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name.startsWith('Alberta') ? '97212' : '97215' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Coconut ice cream'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
