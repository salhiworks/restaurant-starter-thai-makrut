# Little Makrut — "Four flavors"

Design plan for the starter (Batch 02, row 2). The plan was made before the
build; the review rounds at the end say what changed and why.

## Subject, audience, the page's one job

Little Makrut is a fictional Thai kitchen on SE Alder Row in Portland, Oregon:
a wok line, a clay mortar, pink tables, a lime wall. People order a pad see
ew on a Tuesday or a table's worth on a Friday. The page's one job: turn "I
feel like something sour" into a som tam in the order.

## Signature: the caddy is the switch

Every Thai noodle shop puts a caddy (phuang phrik) on the table: chilies in
vinegar, fish sauce, chili flakes, sugar. Sour, salty, hot, sweet. Those four
jars stand on the counter at the foot of every screen, and they are the way
around the site.

Pressing one floods the page with that flavor's colour from the jar outwards,
throws the old dish off the bottom of the screen and drops the new one into a
word as wide as the window. The dish breaks the letters it lands on and one
letter passes in front of it, so neither is a background for the other. The
dish has its own price and Add button: the first screen already sells.

The idea carries the rest. The menu's ground is the leading flavor of the part
being read, and a dish that leads with another one wears its name. An item's
window is that flavor's poster again. The order shows which jars are still
missing. Tracking sets one jar per step on a beam over a makrut lime until it
is level.

## Palette

| World | Ground | Giant letters | Headings | Text |
|---|---|---|---|---|
| Sour | `#C6E03A` lime | `#0F6B3C` | `#0E5A36` | ink |
| Salty | `#DD8327` caramel | `#FFF1D2` | `#4A1708` soy | ink |
| Hot | `#D7261E` chili | `#FFB9C5` | cream `#FFFAF0` | cream |
| Sweet | `#FF8FA3` pink | `#CF1722` | `#840610` | ink |

Ink `#14261C` is the counter and every main button. The giant letters are
decoration, said again in text beside them; they do not have to pass 4.5:1,
everything read does, and the browser suite measures it on all four grounds.

## Type

- **Bowlby One** for the giant words, names and headings: swollen wood type
  with uneven edges, like a hand-pulled poster. One weight, set very big.
- **Kanit** for everything read, and for the Thai: a loopless Thai and Latin
  family drawn in Bangkok, so both scripts come from one hand.

The giant words are sized from Bowlby One's own letter widths, so they are
right on the first paint and any word of up to nine letters fits.

## Layout

```
wide                                   upright
+------------------------------+       +--------------+
|  S   O  .~pestle  U |R       |       | brand  pages |
|  S   O  ( som tam ) |R       |       | S  O   word  |
| question (  dish  )  name    |       |  ( dish )    |
| status    (      )   Add $   |       |  U |R        |
+--[jar][jar][jar][jar]--order-+       | name    Add  |
                                       +-jars---order-+
```

Colour does the structuring: no cards, no boxes, no panels. Pictures are
cut-outs with their own shadow, set big and small in a rhythm that depends on
how many dishes a part has, so any menu fills its rows. Items without a picture
are a plain ruled list.

## What was avoided

- Gold, temples, elephants, bamboo lettering, "exotic" copy. The room is a
  Portland lunch counter with a red tiled front.
- The usual header with a logo left and links right: on a wide screen
  everything lives on the counter.
- A page of four coloured panels. There is one colour at a time, and it moves.

## Motion

Only transforms and opacity. The change of flavor takes about half a second:
the flood 0.54 s, the letters up one after another, the dish down with a
small overshoot. Scrolling is never held; the ground changes when the next
part of the menu reaches the middle of the screen. With reduced motion the
colour, word and dish simply change.

## Review rounds

### Round 1 (stage first, then every page at 1440, 1024, 820 and 390)

The three weakest things:

1. **The dish stood in front of the word, not in it.** On wide screens every
   letter was behind the dish. Now one letter per flavor passes in front, and
   each dish was moved until that letter takes hold of it: the pestle goes
   behind the R, the chopsticks behind the T and out again, the plate of pad
   kra pao under the H and over the T.
2. **The menu was twenty screens long and began with the dish just seen.**
   Closer rows, parts of three side by side every other time, and the salads
   now open with larb.
3. **Phones: words ran into each other.** The question ran over the giant
   letters, a jar stood on the dish's line, the word in the item window was
   cut off at the edge, the top row wrapped on the order pages. The question
   is now sized to one line and each has its own space.

Also fixed: the restaurant's heading lay over the photograph of the room
(unreadable on the red tiles), "Sold out today" was struck through, and the
question turned white before the red arrived.

### Round 2 (all pages again, with the finished pictures; 320 px added)

The three weakest things:

1. **Between the phone and the desktop the poster came apart.** At 1024 the
   Thai word lay on the plate, at 820 the question touched the letters, at
   320 the links ran off the screen and the dish's name stood on the U. Each
   of those sizes now has its own distances, and the dish is a little smaller
   on small wide screens.
2. **The change left something behind on phones.** Stepping through it frame
   by frame showed the old mortar still standing at the foot of the screen
   when the new dish had landed. It now falls all the way out.
3. **The order pages were plainer than the stage.** At checkout the third dish
   was cut off by the edge of the screen; on the tracking page the beam floated
   above the lime. The dishes now fit their column, and the beam rests on the
   rind with the leaf standing up behind it.

Also changed: the item window has its front letter like the stage, the phone's
caddy page no longer gives every jar a whole screen, and the giant words keep
a little ground above them instead of being shaved by the edge.

### What the browser suite found

- The headings on the red ground were pink at 3.6:1. They are cream now
  (4.8:1); the pink stays with the giant letters. The wine red on pink went
  a shade darker, from 4.1:1 to 4.8:1.
- On phones the first screen did not say when the kitchen is closed or paused.
  It does now, and the giant word moves down to make room.
- The first dish was asked for twice: the preload named a width that does not
  exist. It names the real ones.
- Another dish on the sour stage kept the mortar's sideways place and ran
  over the text beside it. Only the four fitted pictures use those places now;
  any other dish stands in the middle. Two words keep a gap between them.
- Short page links ("Visit", "Track") are 44 px wide to the finger.
- The dish's name stood too close to its line on phones and on wide screens;
  the space between them now grows with the name.
- With reduced motion, the old dish stayed under the new one for four tenths
  of a second. It is gone at once now.
