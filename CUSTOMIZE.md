# Making Little Makrut yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices (protein, spice level, rice, extras), what
  is sold out, opening and ordering hours, closures, delivery areas, payment
  methods, tax, pausing orders.** The website shows them as the dashboard
  sets them.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section. The starter's own are cut-outs without a background. A photograph
  with a background (a JPEG) is shown round, like a plate, so it still sits
  on the colour; a PNG or WebP with a transparent background looks best. An
  item without a picture is a line in the plain list, which looks intended.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and colour:* the restaurant's name, its short line, and the colour
    of the buttons and the counter (four choices, each checked against white).
  - *The four flavors:* the headline, and for each flavor its giant word
    (four to six letters look best; up to nine fit), the word in Thai, the
    dish that stands in it, one line, and a picture for when that dish is not
    on the menu. The dish is named exactly as on your menu: its price,
    picture and "sold out" then follow the menu by themselves.
  - *Which flavor leads:* your menu categories and dishes, each with a
    flavor. It decides the colour of each part of the menu and of each dish's
    window. A dish wins over its category; anything not listed gets a colour
    by itself.
  - *Note over the menu:* one line for news; switch it off when there is
    nothing to say.
  - *The caddy page:* heading, introduction, a text for each jar and the picture
    of the four jars.
  - *The visit page:* heading, text, parking, and the room (also on the home
    page).
  - *Footer:* links (email, social) and the small print (allergens).

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The four colours:** the four `[data-world]` blocks at the top of
  `src/styles.css` (and the same grounds in `GROUND` in `src/lib/flavors.ts`,
  which colours the browser's bar, and in the `html[data-ground]` lines). Each
  has the ground, the text, the giant letters and the headings. Text and
  headings need 4.5:1 on their ground.
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is the four grounds around a dark circle.
- **The chilies:** `src/content/site.ts` names the option group that is drawn
  as a row of chilies (`Spice level`). It needs three to six steps, one of
  them chosen, mildest first. If you rename the group in the dashboard, rename
  it here too; under any other name it is shown as ordinary choices.
- **The jars:** the four on the counter are the picture files
  `public/photos/jar-*.png`.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The
  button colour comes from the dashboard; the rest is set there. The giant
  words, names and headings are Bowlby One, a heavy wood-type face; everything
  read at length, and the Thai, is Kanit. Both are self-hosted from
  `@fontsource`. The giant words are sized from Bowlby One's own letter
  widths (`src/lib/flavors.ts`): another display face needs its widths there.
- **Where the dishes stand:** `FRONT` in `src/site/Stage.tsx` picks the letter
  that passes in front of each dish; the `[data-flavor]` lines under "The
  stage" in `src/styles.css` place the dish. Change them together, by eye.
  They are drawn for the four pictures that come with the starter (named there
  too); any other dish stands in the middle, a little smaller, clear of the text.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px
  up, and no motion when the visitor asks for reduced motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
