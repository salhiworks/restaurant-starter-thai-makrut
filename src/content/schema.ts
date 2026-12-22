// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });
const FLAVOR = [{ value: 'sour', label: 'Sour (lime green)' }, { value: 'salty', label: 'Salty (amber)' }, { value: 'hot', label: 'Hot (chili red)' }, { value: 'sweet', label: 'Sweet (pink)' }];
const CUTOUT = 'Used only when the dish above is not on the menu or has no picture of its own. Square, the dish cut out on a transparent background (PNG or WebP) looks best.';

export const MAKRUT_CONTENT = defineSiteContent({
  starterId: 'thai-makrut',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the restaurant appears on every page and in the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Restaurant name', help: 'Shown on every page and in the browser tab.', default: 'Little Makrut', maxLength: 32, required: true },
        { id: 'brand.place', kind: 'text', label: 'What and where', help: 'A few words beside the name.', default: 'Thai kitchen, Portland', maxLength: 40 },
        {
          id: 'brand.accent', kind: 'color', label: 'Button colour', help: 'The order buttons and the counter at the foot of the screen. It has to show on lime, amber, red and pink, so all the choices are dark.',
          default: '#14261c', contrastWith: '#ffffff', minContrast: 9,
          options: ['#14261c', '#1b1a3a', '#3a0d12', '#111111'],
        },
      ],
    },
    {
      id: 'stage',
      label: 'The four flavors',
      description: 'The first screen. Each jar brings in one word and one dish from your menu, with its price and its Add button.',
      fields: [
        { id: 'stage.headline', kind: 'text', label: 'Headline', default: 'Which flavor are you hungry for?', maxLength: 48, required: true, help: 'One short line, beside the dish.' },
        { id: 'sour.word', kind: 'text', label: 'Sour: the giant word', default: 'Sour', maxLength: 9, required: true, help: 'Four to six letters look best. It is set as wide as the screen.' },
        { id: 'sour.thai', kind: 'text', label: 'Sour: in Thai', default: 'เปรี้ยว', maxLength: 20 },
        { id: 'sour.dish', kind: 'text', label: 'Sour: the dish', default: 'Som tam', maxLength: 80, required: true, help: 'Exactly as it is named on your menu. Its price, picture and "sold out" follow the menu.' },
        { id: 'sour.line', kind: 'text', label: 'Sour: one line', default: 'Lime and tamarind, pounded into green papaya.', maxLength: 90 },
        { id: 'sour.image', kind: 'image', label: 'Sour: spare picture', help: CUTOUT, minWidth: 900, aspectRatio: 1, altRequired: true, default: photo('photos/som-tam.png', 'Shredded green papaya with tomatoes, long beans, peanuts and two red chilies, piled high in a clay mortar with its wooden pestle', 1600, 1600) },
        { id: 'salty.word', kind: 'text', label: 'Salty: the giant word', default: 'Salty', maxLength: 9, required: true },
        { id: 'salty.thai', kind: 'text', label: 'Salty: in Thai', default: 'เค็ม', maxLength: 20 },
        { id: 'salty.dish', kind: 'text', label: 'Salty: the dish', default: 'Pad see ew', maxLength: 80, required: true, help: 'Exactly as it is named on your menu.' },
        { id: 'salty.line', kind: 'text', label: 'Salty: one line', default: 'Fish sauce and dark soy, burned onto wide noodles.', maxLength: 90 },
        { id: 'salty.image', kind: 'image', label: 'Salty: spare picture', help: CUTOUT, minWidth: 900, aspectRatio: 1, altRequired: true, default: photo('photos/pad-see-ew.png', 'Chopsticks lifting wide, dark, charred rice noodles from a turquoise plate with Chinese broccoli, egg and pork', 1600, 1600) },
        { id: 'hot.word', kind: 'text', label: 'Hot: the giant word', default: 'Hot', maxLength: 9, required: true },
        { id: 'hot.thai', kind: 'text', label: 'Hot: in Thai', default: 'เผ็ด', maxLength: 20 },
        { id: 'hot.dish', kind: 'text', label: 'Hot: the dish', default: 'Pad kra pao', maxLength: 80, required: true, help: 'Exactly as it is named on your menu.' },
        { id: 'hot.line', kind: 'text', label: 'Hot: one line', default: 'Bird’s eye chilies and holy basil. The egg helps.', maxLength: 90 },
        { id: 'hot.image', kind: 'image', label: 'Hot: spare picture', help: CUTOUT, minWidth: 900, aspectRatio: 1, altRequired: true, default: photo('photos/kra-pao.png', 'Holy basil chicken with red chilies beside jasmine rice, a crisp-edged fried egg on top, on a yellow plate', 1600, 1600) },
        { id: 'sweet.word', kind: 'text', label: 'Sweet: the giant word', default: 'Sweet', maxLength: 9, required: true },
        { id: 'sweet.thai', kind: 'text', label: 'Sweet: in Thai', default: 'หวาน', maxLength: 20 },
        { id: 'sweet.dish', kind: 'text', label: 'Sweet: the dish', default: 'Mango sticky rice', maxLength: 80, required: true, help: 'Exactly as it is named on your menu.' },
        { id: 'sweet.line', kind: 'text', label: 'Sweet: one line', default: 'Palm sugar, coconut cream and a pinch of salt.', maxLength: 90 },
        { id: 'sweet.image', kind: 'image', label: 'Sweet: spare picture', help: CUTOUT, minWidth: 900, aspectRatio: 1, altRequired: true, default: photo('photos/mango-sticky-rice.png', 'Fanned ripe mango against a dome of sticky rice with coconut cream and crisp mung beans, on a mint plate', 1600, 1600) },
      ],
    },
    {
      id: 'leads',
      label: 'Which flavor leads',
      description: 'The colour each part of the menu, or a single dish, is shown in. This never hides anything: every dish on your menu is always listed.',
      fields: [
        {
          id: 'leads.list', kind: 'list', label: 'Menu parts and dishes', help: 'Write a menu category or a dish exactly as it is named on your menu. A dish wins over its category; anything not listed gets a colour by itself.', itemLabel: 'Line', max: 40,
          fields: [
            { id: 'name', kind: 'text', label: 'Category or dish', default: '', maxLength: 80, required: true },
            { id: 'flavor', kind: 'choice', label: 'Flavor', default: 'sour', options: FLAVOR },
          ],
          default: [
            { name: 'Salads & snacks', flavor: 'sour' },
            { name: 'Noodles', flavor: 'salty' },
            { name: 'Over rice', flavor: 'salty' },
            { name: 'Curries', flavor: 'hot' },
            { name: 'Rice & sides', flavor: 'hot' },
            { name: 'Sweets', flavor: 'sweet' },
            { name: 'Tea & coffee', flavor: 'sweet' },
            { name: 'Moo ping', flavor: 'salty' },
            { name: 'Crispy spring rolls', flavor: 'sweet' },
            { name: 'Pad Thai', flavor: 'sour' },
            { name: 'Pad kee mao', flavor: 'hot' },
            { name: 'Pad kra pao', flavor: 'hot' },
            { name: 'Cashew chicken', flavor: 'sweet' },
            { name: 'Massaman short rib', flavor: 'sweet' },
            { name: 'Crab fried rice', flavor: 'salty' },
            { name: 'Butterfly pea limeade', flavor: 'sour' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note over the menu',
      description: 'One line for a special, a holiday or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note without losing its words.', default: true },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'Khao soi is back on the stove for the winter.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'story',
      label: 'The caddy page',
      description: 'The story page: the four jars on every table and what each one does.',
      fields: [
        { id: 'story.title', kind: 'text', label: 'Heading', default: 'Four jars on every table', maxLength: 48, required: true },
        {
          id: 'story.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences under the heading.', maxLength: 360,
          default: 'Thai noodle shops leave the last word to you. The caddy, phuang phrik, holds vinegar, fish sauce, chili and sugar. Taste first, then fix it.',
        },
        { id: 'story.sour', kind: 'longText', label: 'Sour', help: 'How your kitchen makes things sour. Two or three sentences.', maxLength: 260, default: 'Lime goes in last, off the heat, or it turns bitter. Tamarind does the slow work in Pad Thai. For the table: green chilies in white vinegar.' },
        { id: 'story.salty', kind: 'longText', label: 'Salty', help: 'Two or three sentences.', maxLength: 260, default: 'Anchovy fish sauce instead of salt, almost everywhere. Dark soy where a noodle should char. Vegan dishes get yellow bean and light soy.' },
        { id: 'story.hot', kind: 'longText', label: 'Hot', help: 'Two or three sentences.', maxLength: 260, default: 'Fresh bird’s eye chilies for a quick burn, dried ones roasted dark for a slow one. Pick your level when you order.' },
        { id: 'story.sweet', kind: 'longText', label: 'Sweet', help: 'Two or three sentences.', maxLength: 260, default: 'A little palm sugar rounds the corners of nearly every dish. It should never taste of sugar until dessert.' },
        { id: 'story.jars', kind: 'image', label: 'The four jars', help: 'Wide (11:4), cut out on a transparent background, sour to sweet from left to right.', minWidth: 1200, aspectRatio: 11 / 4, altRequired: true, default: photo('photos/jars.png', 'The four jars of a Thai table caddy in a row: chilies in vinegar, fish sauce, chili flakes and sugar', 1600, 582) },
      ],
    },
    {
      id: 'visit',
      label: 'The visit page',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Lime wall, red counter', maxLength: 44, required: true, help: 'Something people can look for from the street.' },
        {
          id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the room and pickup. Leave an empty line between paragraphs.', maxLength: 500,
          default: 'Sixteen stools, no reservations. If they are taken, the wait is usually one bowl of noodles.\n\nPickup orders stand at the end of the red counter with your name on the bag.',
        },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'The bus stops across the street. Bike racks out front.', maxLength: 120 },
        {
          id: 'visit.image', kind: 'image', label: 'The room', help: 'Wide (3:2): the room, the counter or the front door.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/room.jpg', 'The room before opening: a lime wall, a red tiled counter, pink tables with four-jar caddies and an open kitchen', 2000, 1333),
        },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@little-makrut.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'One small kitchen: peanuts, shellfish and fish sauce are everywhere in it. Tell us about allergies before you order.', maxLength: 150 },
      ],
    },
  ],
});
