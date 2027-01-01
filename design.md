# Aahanik design system

The rules for building any screen in this app. Tokens live in `app/globals.css` and `app/theme.css`; if this file and the code disagree, fix one of them in the same change.

## Principles

People from 18 to 50 open Aahanik once or twice a day, often for under a minute. It should feel calm, warm and quick.

1. **One thing first.** Each screen has one element you notice before anything else. On home it is the Rajipo card.
2. **Values beat labels.** The number is bigger than the words describing it.
3. **Colour means something.** Orange is the main action and a ticked task, green is success, yellow is streaks, red is a problem. Nothing is coloured just to fill space.
4. **Readable at 50.** Large text and targets.

## Colour

Apple's system colours ([HIG > Color](https://developer.apple.com/design/human-interface-guidelines/color)), with orange as the primary. Every colour has a light and a dark value in `app/globals.css`, and each has one job.

| Job | Token | Light | Dark |
|---|---|---|---|
| Page | `surface` | `#f2f2f7` | `#000000` |
| Card | `background` | `#ffffff` | `#1c1c1e` |
| Fill inside a card | `surface-elevated` | `#f2f2f7` | `#2c2c2e` |
| Lines | `hairline` | `#e5e5ea` | `#38383a` |
| Text | `ink` | `#000000` | `#ffffff` |
| Quiet text | `muted-foreground` | `#6c6c70` | `#aeaeb2` |
| Main action, filled | `brand-700` | `#c55300` | `#c55300` |
| Main action, text and icons | `tint` | `#b34a00` | `#ff9230` |
| Success | `success` | `#007a2c` | `#30d158` |
| Streaks and rewards | `genda` | `#ffcc00` | `#ffd600` |
| Problems and unread | `destructive` | `#e9152d` | `#ff6165` |

Text needs at least 4.5:1 against what is behind it. Section hues are `--tone-{section}` and `--tone-{section}-soft`.

## Type

Agreed with the owner. Do not change fonts, sizes or weights without asking first.

Instrument Sans 600 and 700 (free, from Google Fonts) for headings and numbers that matter, and 400 for the task names on home. Inter for everything else, except the daily quote on home, which is Instrument Serif 400, centred under the photo between two larger yellow quote marks (`#ffb800`; loaded only in `daily-quote-card.tsx`). Noto Sans Gujarati covers Gujarati text. Google Sans 500 is only for the Google button. Reddit Mono is reserved for Kshetra codes and other tabular/technical labels (`font-mono`).

| Class | Size | Use |
|---|---|---|
| `text-display` | 34 | Page title, or the one key number |
| `text-heading` | 22 | Section and card titles |
| `text-body` | 16 | Everything you read or tap |
| `text-subhead` | 15 | A post's words and comments, which can run long |
| `text-caption` | 13 | Counts, dates, helper text |

- Never write `text-[17px]`. If a size seems missing, change weight or colour instead.
- A group title inside a card is `text-body font-display`; the items under it are Roboto 400. Weight separates them, not size.
- Use `tabular-nums` for any number that changes.

## Space and shape

- On home, left edges sit at **16** (cards and headings), **32** (anything directly in a card) or **44** (text in a tile). Nothing in between.
- Spacing is a multiple of 4. Within a group 8–12, between groups 24 or more.
- Page side padding 16. Cards 16 on home, posts and readings, otherwise 24.
- **Home follows Apple's spacing and corner rules:** 16 at the sides, inside every card and between cards. Where a card holds tiles or a picture, the inset is 12 (`p-3`).
- **Corners share a centre:** inner radius = outer radius minus the gap. Home cards are 16 (`rounded-2xl`); a picture or tile inside is 8 (`rounded-lg`), the smallest we use. Small buttons and chips in a row are capsules.
- **Drawer padding:** 16 at every edge, 16 above and below the title, 8–12 inside a group and 24 between groups.
- Corners: home card 16, other cards 24, tile 16, sheet 28, buttons and chips fully round.
- `shadow-card` is the one resting shadow. Floating buttons and sheets may go deeper.

## Components

- **Primary button:** solid `brand-700`. One per screen, in thumb reach.
- **Secondary button:** white with a border. Tertiary is text only.
- **Destructive:** outlined or text, with an icon or a clear verb. Never solid red, because that is the primary button.
- **Segmented control:** two or three sibling views. `hairline` track, white thumb, ink text. Use `SegmentedButtons`. Only a profile uses `TabLinks` instead: plain words with a line under the open one.
- **Filter:** plain caption text with a caret at the end of the title row. Use `FilterMenu`. On the Leaderboard it is the line under the title, and only for people who look after more than one Kshetra.
- **Chip:** filters, or four or more views in a scrolling row. White when off; `brand-50` with `brand-800` text when on. Use `chip(on)`.
- **Rajipo card:** the first thing on home, filled deep orange (`#d0430c` to `#9e2800`) with three faint, wavy, lighter layers at the right, with no ribbon or icon, so the numbers lead. Total Rajipo is the one big number (`text-display`) with what the day added in a small pill beside it, and the streak as a white pill with an orange flame in the top right corner (left out at 0). Under them the day's Aahanik with its count and one bar per main task, filled white as they are ticked. No ring, no greeting. Home shows each of these numbers only here.
- **Week card:** the last seven days on a white card tucked behind the bottom of the Rajipo card, at the same width: only the marks, with the day ("Sat", `text-caption`) under each. No heading. It slides out once when home opens (450ms; a fade with reduced motion).
- **Day marks:** empty circle for nothing, quiet grey tick for a logged day, the bright orange Super day seal with a pale centre (`super-badge.tsx`) for 100% Aahanik. The shapes differ, not only the colours.
- **Streak:** days in a row with anything recorded, a bonus task or "No Aahanik" included. Today never breaks it. There is one streak, for the day; single tasks have none.
- **Past days:** the last 3 days can be filled in. One bar above the tasks steps through them: a slim `hairline` track (36 high, 44 to tap), a plain orange chevron (`brand-600`) at each end, and only the date in `ink` between them, because the title under it names the day. An arrow with nowhere to go is faint. No other link or picker.
- **Names:** "bhai" or "ben" joins the first name from the person's gender, never from a guess, and never twice. No gender known, or no account: the name as written. Use `politeName`. Gender is asked at sign-up, or once of someone who joined earlier, and can't be changed after.
- **Sign-in:** one centred group: logo, seven enamel medals without numbers around the Aarti one (`sign-in-art.tsx`), two lines, and one button. The button is Google's own pill in light and dark at 1.2 times its size, with their colours, Google Sans and their "G" (`public/google-g.png`, from their download). Don't restyle it: [Google's rules](https://developers.google.com/identity/branding-guidelines).
- **Sign-up:** two steps, one subject each: Personal info (name, gender, birthday) and Kshetra. What can't be changed freely later says so under its field, with a small orange lock (`LockNote`), with a bar on top and the button at the bottom. The username is made from the name (kavya_shah, then kavya_shah2) and only an admin can change it. Then three swipeable welcome pages: one medal, a title, a line or two.
- **Year story:** opens on the birthday and covers the last birthday up to this one. In the drawer, one number per screen, and a screen that would say 0 is skipped. Ends with "Share my year".
- **Post (ગુણ):** corners 16. The header is a small line, "Writer took ગુણ of" (`text-subhead`, only the last three words grey, nothing bold), then the person it is about on their own line in bold (`text-body font-display`), then the time posted in grey. Only the person it is about is bold, so nobody mistakes who did the good thing. The avatar is 32 with no ring or glow, and streaks are not shown. Sizes: the person it is about leads, at `text-body` 600 in `ink`; the post's words and comments are `text-subhead`; details and footer are `text-caption`. Spacing is one number, 16: around the inside of the card, between header, words, picture and footer, and between cards. Everything starts on the same left edge; the avatar is 12 from the names. The words come first, then the picture (4:3, corners 8), never words on top of a picture. The footer is icons only, with a number when it isn't zero: praise and comment on the left, share on the right, 24 in `ink` with a 48 tap area; a praised heart is filled and pink (`--praise`, the same in light and dark) and its number stays in `ink`. Comments open in the drawer, with the input pinned at the bottom (above the keyboard) and a cross to close. Comments are 24 apart and start 24 under the title, with 12 beside the avatar and 4 between name and text. No dots menu: a post can't be edited, deleted or hidden from the card, except that one sent back can be edited and sent again.
- **Leaderboard:** two tabs, This month and Lifetime, both ranked only by Rajipo. Title, one line under it (Kshetra, and what is counted), and the 3D trophy on the right. The podium is 3D pictures in the trophy's style (`public/leaderboard`, drawn by `scripts/trophy/podium.js`): orange, silver and bronze blocks with fine glitter and puffy numbers, fading into the page. Avatars have a thin gold, silver or bronze ring, and first place wears the crown. On opening, the blocks rise (3, 2, 1), people land, the crown drops, and one glint crosses the blocks; afterwards only two small stars and a little gold dust move. Reduced motion: fades only. The rest are bordered rows in a sheet: rank, avatar, name with the streak under it, Rajipo. Only people with Rajipo are ranked; you are always shown, with “–” for a rank if you have none yet. Your row has an orange border.
- **Praise:** a heart, filled once praised. Double-tapping a post's words or picture also praises it, with a big heart where you tapped; it never removes praise. A single tap there opens the post or picture after a 300 ms wait for the second tap. It springs in once (`--spring`, 600 ms) on the tap that praises, never on load or when removing praise.
- **Task row:** one flat, divided list per card, with only its title ("Today's Aahanik", "Bonus Rajipo") on the page above it, in line with the card's edge: `text-title` bold with one grey line, "+10 Rajipo each", and no count (the Rajipo card has it). "Today's Aahanik" has a bell at the right that opens every task's reminder in one sheet — a tick box, the name (Instrument Sans 400, `text-body`, so the title clearly leads), then only what the task has: its reminder time and a plain orange reading, play or link icon. No points or empty bell on a row. No per-section tone; the tick box fills with the bright `brand-600`, tick in white. On the tap or swipe that marks it done, the box springs once (`--spring`, 400 ms) while the tick draws itself from left to right; unticking is instant, and changing days plays nothing. Done changes only the tick box: the name is never crossed out or greyed, and the row gets no fill, because it is marked done, not selected. The row keeps its height. A tap ticks or unticks. A swipe to the right only marks it done: a grey tick shows behind the row, turning the same orange once letting go counts.
- **Drawer:** every pop-up on home and the profile is the same bottom drawer (`components/sheet.tsx`): 560 high, corners 28, a handle on top, and its one action button (`size="lg"`, full width) always in the same place at the bottom: white Done to close, orange only for a real action or a celebration. Longer content scrolls above the button. Only the small delete confirmations are separate.
- **Reminders:** in the drawer, choose a task from the dropdown and a time appears beside it, already filled in; the bottom button turns into an orange Save. Each saved reminder is a line with its time and a remove cross. One switch, "Basic Aahanik", sets all the main tasks at their usual times. Every reminder is daily: no day picker.
- **Super day celebration:** in the drawer, top to bottom: "Super day" at 40, two short lines (tasks done, bonus), a tilted 3D medal (`super-medal.tsx`) over faint rings and a floor shadow, then the primary button. Warm golden peach behind it, brown in dark mode. No streak.
- **Medals:** 20, in `lib/medals.ts`: 5 easy, 10 medium, 5 hard. Metal rim, bright enamel, raised emblem; the frame's shape hints at the kind. Earned ones are in full colour, the rest grey and faint. Home and your own profile show them in one sideways row: the hardest earned first, then the closest. "View all" on home opens the Medals page with all 20, five across, without names. A tap opens one big, on its own colours, with what it takes and how far along you are, closed by the drawer's white Done button (white in dark mode too). A newly earned one has the primary Continue. Only you see your medals. They cover the core Aahanik, and anything devotional goes by its own plain name, never a made-up title. The art is drawn in `scripts/medals`; run its `generate.mjs` after changing it.
- **Profile:** under the usual top bar, which never changes from page to page. Everything sits straight on the page's own `surface` grey, 16 from the sides; only the posts are cards, the same as in the feed. The person comes first, centred, with no cover picture: the photo (56), the name (`text-title`) and one grey line, "@username · Kshetra", with a small moon or sun in the top right corner that switches light and dark. Then three numbers in equal columns (`StatTiles`, `text-heading` over grey `text-caption`): Rajipo, Longest streak and ગુણ written. Then two quiet white buttons, Settings and Share streak, and the medal row without a heading, like highlights. Last the ગુણ about you and by you under `TabLinks`, 24 below them and 16 apart. Gaps: 24 under the top bar and around the numbers, 32 around the medals. Someone else's profile is the same with what is public (day streak, ગુણ received, praise) and the primary "Write a ગુણ", without medals. The Medals page has no card either.
- **Tab bar:** docked to the bottom edge, full width, solid white with a hairline on top. Tabs are Aahanik, Leaderboard and Feed, plus Admin for moderators and admins. The photo at the top right opens your profile. Every tab has an icon and a `text-caption` 500 label. The active tab is `brand-700` with a filled icon; the rest are `muted-foreground`. Chaturmas is hidden for now; its pages still work.
- **Write button:** floats above the tab bar and shrinks to a circle while scrolling down.
- **Settings:** name, birthday and Kshetra; the username is shown but locked (`LockNote`). Light and dark is on the profile, not here. A card with nothing to show is left out, not drawn empty.
- **Back link:** `BackLink` returns to where you came from. On Settings and Medals it is only the arrow (`iconOnly`), in one row with the title.
- **Loading:** every main page has a `loading.tsx` that matches its layout.
- **Disabled button:** say next to it what is still missing.
- **Empty state:** say what belongs here and offer the next step.
- **Error:** say what went wrong and how to fix it, next to the field.

## Motion

- Use `--ease-out`. Presses 150ms, most changes 200–300ms, nothing over 500ms.
- Buttons and tiles press to 0.96–0.98 scale immediately.
- Animate `transform` and `opacity`. The ring's fill is the exception.
- Medals land once, one after the other, on sign-in. Ticking a task pops its check once. Finishing the day's Aahanik shows the celebration, once a day. Praising a post bursts the heart. A new medal pops up once, after the Super day card if both come together; several at once share one card. Nothing else celebrates.
- A swiped row follows the finger exactly, then slides back in 260ms. It counts past about a third of the row, or with a quick flick.
- Under `prefers-reduced-motion`, keep fades and drop movement.

## Accessibility

- Tap targets are at least 44px.
- Never rely on colour alone: ticks have a check, the active tab has a filled icon, errors have words.
- Keep the visible focus outline and never disable zoom.

## Do and don't

| Do | Don't |
|---|---|
| Let one number lead the screen | Add rows of stat cards |
| Use neutral cards, and orange only for actions and the Rajipo card | Fill whole cards with colour, except the Rajipo card |
| Keep the tab bar docked, solid and labelled | Float it, blur it or drop the labels |
| Use tints for "selected" | Use solid red or black for "selected" |
| Keep Home's task list flat and uncoloured | Group tasks back into per-section coloured cards |

## Icons

Material Symbols (outlined), all from `components/icons.tsx`, where each icon has one meaning. Each is baked-in static SVG path data — no icon font, no runtime dependency — generated by `node scripts/generate-material-icons.mjs` from `@material-symbols/svg-400`; regenerate it after adding an icon to that script's `ICONS`/`FILLABLE` maps rather than hand-editing `icons.tsx`. Outlined by default; a handful of icons that need to switch at runtime (the tab bar, the leaderboard crown, the streak bolt, the full-day seal) carry both an outline and a filled path, selected with `weight="fill"`. In a server component, hand an icon to `Button` as an element (`<Pencil data-icon="leading" />`); passing the function crashes the page.
