# Aahanik design system

The rules for building any screen in this app. Tokens live in `app/globals.css` and `app/theme.css`; if this file and the code disagree, fix one of them in the same change.

## Principles

People from 18 to 50 open Aahanik once or twice a day, often for under a minute. It should feel calm, warm and quick.

1. **One thing first.** Each screen has one element you notice before anything else. On home it is today's Rajipo.
2. **Values beat labels.** The number is bigger than the words describing it.
3. **Colour means something.** Saffron is the main action. Each section has its own hue. Nothing is coloured just to fill space.
4. **Readable at 50, not childish at 18.** Large text and targets, no cartoon styling.

## Colour

Mostly warm cream and white. Colour comes from the section hues; solid saffron is kept for the one main action on a screen.

### Saffron

| Token | Hex | Use |
|---|---|---|
| `brand-50` | `#fff7ed` | Selected chip |
| `brand-100` | `#ffedd5` | Hover on `brand-50` |
| `brand-200` | `#fed7aa` | Outline of a selected chip |
| `brand-400` | `#fb923c` | Decoration only |
| `brand-500` | `#f97316` | Graphics and focus rings, never text |
| `brand-700` | `#c2410c` | Main action |
| `brand-800` | `#9a3412` | Pressed state; saffron text on a tint |

`brand-300`, `600`, `900` and `950` only complete the ramp for library components.

### Section hues

CSS variables `--tone-{section}` and `--tone-{section}-soft`, kept for the week strip's "logged" mark and anywhere else a section needs to be told apart from another. The flat task list itself (Home) is uncoloured — brand-700 for the tick, not the section's hue.

| Section | Tone | Soft |
|---|---|---|
| Aarti | `#9a3412` amber | `#fff1e0` |
| Mansi | `#5b21b6` violet | `#ede9fe` |
| Vanchan | `#075985` blue | `#e0f2fe` |
| Pooja | `#831843` rose | `#fce7f3` |
| Other | `#0f766e` teal | `#e0f7f2` |

### Gradients

Allowed in four places only: the progress ring, the leaderboard stage, the 100% celebration and the profile band. Never behind body text or on ordinary cards and buttons.

### Neutrals

| Token | Hex | Use |
|---|---|---|
| `ink` | `#3b1d0a` | Headings, body text, numbers |
| `ink-soft` | `#6b4321` | Secondary text on tints, icons |
| `muted-foreground` | `#7c4a26` | Captions, counts, inactive tabs |
| `hairline` | `#f5dfc6` | Borders, segmented control track |
| `surface` | `#fff3e0` | Page background, unticked task |
| `white` | `#ffffff` | Cards |

### Marigold

For **streaks, the 100% seal, bonus progress and points, notices and the leaderboard crown only**.

| Token | Hex | Use |
|---|---|---|
| `genda` | `#f5a623` | Streak bolt, 100% seal and crown |
| `genda-soft` | `#fdebc8` | Bonus points pill |
| `genda-deep` | `#8a4b08` | Text on `genda-soft` |

Badge tiers keep their own colours in `lib/constants.ts`.

### Contrast

Text needs at least 4.5:1; icons and progress graphics need 3:1.

| Pair | Ratio |
|---|---|
| `ink` on white | 15.4 |
| `muted-foreground` on `surface` | 6.7 |
| `brand-700` on white, or white on `brand-700` | 5.2 |
| `brand-800` on `brand-50` | 6.9 |
| `genda-deep` on `genda-soft` | 5.8 |
| `destructive` on white | 6.5 |
| `brand-700` on `brand-200` | 3.8, graphics only; use `brand-800` for text |
| `genda` on white | 2.0, so always pair the bolt with a number in ink or grey |

## Type

Agreed with the owner. Do not change fonts, sizes or weights without asking first.

Wix Madefor Display 700 for headings and numbers that matter. Instrument Sans 400 and 500 for everything else. Noto Sans Gujarati covers Gujarati text. Spline Sans Mono is reserved for Kshetra codes and other tabular/technical labels (`font-mono`).

| Class | Size | Use |
|---|---|---|
| `text-display` | 34 | Page title, or the one key number |
| `text-heading` | 22 | Section and card titles |
| `text-body` | 16 | Everything you read or tap |
| `text-caption` | 13 | Counts, dates, helper text |

- `text-hero` (64) is for podium numerals only.
- Never write `text-[17px]`. If a size seems missing, change weight or colour instead.
- A group title inside a card is `text-body font-display`; the items under it are Roboto 400. Weight separates them, not size.
- Use `tabular-nums` for any number that changes.

## Space and shape

- On home, left edges sit at **16** (cards and headings), **32** (anything directly in a card) or **44** (text in a tile). Nothing in between.
- Spacing is a multiple of 4. Within a group 8–12, between groups 24 or more.
- Page side padding 16. Cards 16 on home, posts and readings, otherwise 24.
- Corners: card 24, tile 16, sheet 28, buttons and chips fully round.
- `shadow-card` is the one resting shadow. Floating buttons and sheets may go deeper.

## Components

- **Primary button:** solid `brand-700`. One per screen, in thumb reach.
- **Secondary button:** white with a border. Tertiary is text only.
- **Destructive:** outlined or text, with an icon or a clear verb. Never solid red, because that is the primary button.
- **Segmented control:** two or three sibling views. `hairline` track, white thumb, ink text. Use `SegmentedLinks`; there is no other tab style.
- **Filter:** plain caption text with a caret at the end of the title row. Use `FilterMenu`, on Feed and Leaderboard alike.
- **Chip:** filters, or four or more views in a scrolling row. White when off; `brand-50` with `brand-800` text when on. Use `chip(on)`.
- **Hero card:** white. A line of encouragement (`lib/encouragement.ts`), the day's fraction and a flat `brand-700` progress bar, then the streak and the last seven days.
- **Day marks:** empty circle for nothing, teal tick for a logged day, gold seal for 100% Aahanik. The shapes differ, not only the colours.
- **Streak:** days in a row with at least one main task ticked. Bonus tasks do not count.
- **Praise:** a heart. It bursts once on the tap that praises, never on load or when removing praise.
- **Task row:** one flat, divided list per card ("Today's Aahanik", "Bonus Rajipo") — a tick circle, the name, an optional play/reading button, and a points chip. No per-section tone; the tick goes solid `brand-700` (bonus points chip stays `genda-soft`). The bonus card's header is solid `brand-600`.
- **Progress ring:** `surface` track, saffron-to-marigold arc. Used only by the 100%-day celebration now, not the hero card. On a dark card, pass `color="#ffffff"`.
- **Tab bar:** floats above the content on all four sides, four tabs (Aahanik, Leaderboard, Feed, Profile), a dark `ink` pill. The active tab is a solid `brand-700` pill with a filled icon; inactive tabs are translucent white text. Chaturmas is hidden for now; its pages still work.
- **Write button:** floats above the tab bar and shrinks to a circle while scrolling down.
- **Back link:** `BackLink` returns to where you came from.
- **Loading:** every main page has a `loading.tsx` that matches its layout.
- **Disabled button:** say next to it what is still missing.
- **Empty state:** say what belongs here and offer the next step.
- **Error:** say what went wrong and how to fix it, next to the field.

## Motion

- Use `--ease-out`. Presses 150ms, most changes 200–300ms, nothing over 500ms.
- Buttons and tiles press to 0.96–0.98 scale immediately.
- Animate `transform` and `opacity`. The ring's fill is the exception.
- Ticking a task pops its check once. Finishing the day's Aahanik shows the celebration, once a day. Praising a post bursts the heart. Nothing else celebrates.
- Under `prefers-reduced-motion`, keep fades and drop movement.

## Accessibility

- Tap targets are at least 44px.
- Never rely on colour alone: ticks have a check, the active tab has a filled icon, errors have words.
- Keep the visible focus outline and never disable zoom.

## Do and don't

| Do | Don't |
|---|---|
| Let one number lead the screen | Add rows of stat cards |
| Use flat, solid colour on cards and buttons | Add a gradient outside the four places above |
| Keep the tab bar floating, inset from the edges | Dock it full-width, or add a top bar |
| Use tints for "selected" | Use solid red or black for "selected" |
| Keep Home's task list flat and uncoloured | Group tasks back into per-section coloured cards |

## Icons

Material Symbols (outlined), all from `components/icons.tsx`, where each icon has one meaning. Each is baked-in static SVG path data — no icon font, no runtime dependency — generated by `node scripts/generate-material-icons.mjs` from `@material-symbols/svg-400`; regenerate it after adding an icon to that script's `ICONS`/`FILLABLE` maps rather than hand-editing `icons.tsx`. Outlined by default; a handful of icons that need to switch at runtime (the tab bar, the leaderboard crown, the streak bolt, the full-day seal) carry both an outline and a filled path, selected with `weight="fill"`. In a server component, hand an icon to `Button` as an element (`<Pencil data-icon="leading" />`); passing the function crashes the page.
