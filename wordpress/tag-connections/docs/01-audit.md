# Connections: visual and design audit

Date: 2026-12-11. Build audited: `plugin/dist` (entry `index-BC_0aRTt.js`, `index-SkQhfxxm.css`, built 5 Nov), source in `source/client/src`.
Captured with Playwright (Chromium) at 1000 by 620 and on a 390 by 844 phone, inside a stand-in for the WordPress arcade page that loads the
theme's real `app.css`, the shell's Connections CSS and its "How to play" sheet. The WordPress REST API is stubbed with a real puzzle from
`puzzle-content.php` ("Roguelike Run", #287). Screens: board, rules, selection, "One away", the solve slide, three groups solved, two mistakes,
win and loss results, the board after the game, and the archive. All shots are in `img/audit-*.jpg`.

One thing to know first: **the game players see is not the game the bundle describes.** `DESIGN.md` and the bundle are violet ("The Neon
Monolith", accent #7C4DFF). On the live page the theme's `app.css` re-tokens the root to the arcade shell palette: cyan accent, midnight
tiles, Space Grotesk. Every finding below is about the live look, the cyan one.

## What the game looks like today, in one paragraph

A tidy, dark, all-type puzzle: sixteen midnight rounded boxes on a near-black page, cyan for selection and Submit, and four flat solid bars
(green, blue, purple, gold) as groups are found. It works and it is calm, but it has no face. There is no wordmark, no art, no texture and
no moment: the tiles are barely lighter than the page, the solve is a coloured rectangle, and the results screen is a block of monospace
text. The poster in `art/` has more personality than the game, and the four-flat-colours-plus-emoji-squares look is the convention of the
best-known daily grouping puzzle rather than anything TAG's own.

## What works (keep it)

| Area | Why it works |
|---|---|
| The board layout | A 4 by 4 grid, 8 px gaps, 64 px tiles on desktop, 58 px on phones. Everything fits on a phone with room to spare. |
| Selection state | A 2 px cyan ring with a soft glow and a 3% lift. Clear at a glance, and the same cyan as the rest of the arcade. |
| The solve slide | The four tiles take the group colour and slide into the top row before the bar replaces them (`tileCollapse`). The right idea, just under-dressed. |
| Touch handling | Drag-select across tiles, tap on pointer-up, 48 px buttons, a ghost-hand coach on first visit. Do not touch any of this. |
| Toast placement | "One away!" floats over the grid's top edge, so the board never jumps. |
| Reduced motion | Every animation has a reduced-motion fallback already. |
| Dark ink on group bars | #0F0F14 text on every tier colour clears 4.5:1 (lowest is purple at 4.8:1). |

## Findings, most important first

### 1. White text on cyan buttons is unreadable (high)
The theme swaps `--accent-primary` to cyan (#22C5D4) but leaves `--text-primary` as near-white. Submit, Copy Result, "View results" and the
"One away!" toast are white on cyan at **1.87:1** (needs 4.5:1). The shell already patched "Got it" for the same reason
(`arcade-shell.php`, "ghost text on cyan"), but not these. Where: `PuzzleGrid.jsx` (Submit, View results), `ShareCard.jsx` (Copy), `.tag-toast`
in `index.css`; shots `audit-desk-03-selected`, `audit-phone-04-oneaway`, `audit-desk-08-results-win`. Submit is the most-pressed button in the
game and the hardest to read.

### 2. Words break in the middle on phones (high)
At 390 px a tile is 75 px wide, and "Permadeath" renders as "Permadeat / h" (`audit-phone-01-board`). Long words get
`word-break: break-word`, and the 12 px floor stops the auto-shrink from helping (the CSS comment says so). The share preview does the same
with the theme's `break-all` rule: "abo / ut", "co / nnections" (`audit-phone-11-results-loss`). On desktop the shrink works but gives the grid
three text sizes, so "Permadeath" and "Binding Isaac" look smaller and less important than "Seed". In a word game, a word you can't read
whole is a broken tile.

### 3. The game has no face (high)
No wordmark, no art, no texture, no sense of place. The page title is the theme's generic Bungee "CONNECTIONS". The tiles (#151A2B) sit on
the page (#0B0F1A) at 1.11:1, so the board reads as sixteen holes rather than sixteen pieces. The poster (`art/connections-poster.jpg`) has a
cyan-to-violet wordmark, tilted glowing bars and a soft violet light, and none of it reaches the game. First impression: a form, not a game.

### 4. The group colours are borrowed, not TAG's (high)
Green, blue, purple and gold are Tailwind's stock 500 shades, flat fills, and with the matching emoji squares in the share text they repeat
the look of the most famous daily grouping puzzle. None of them is a TAG colour (the theme's are cyan, ember, magenta, purple, gold). Colour is
also the only difficulty cue: the bars carry no tier mark, and the shell's rules sheet names the four tiers but no longer shows which colour is
which (the game's own modal had coloured dots; the shell sheet replaced it). Colour-blind players cannot tell blue from purple bars.

### 5. The solve moment is a plain rectangle (medium)
`GroupReveal.jsx` draws a flat fill with the name in 15 px Space Grotesk and the words in 13 px. No difficulty label, no light, no edge, no
pop beyond a small scale. `DESIGN.md` calls this "the Valorant moment"; today it is the quietest thing on screen after the tiles. Solving a
group is the reward the whole puzzle builds to (`audit-desk-07-solved3`).

### 6. A wrong guess barely registers (medium)
The red flash is 30% red for 400 ms on dark tiles and is almost invisible; meanwhile the whole board drops to 60% opacity while it locks,
which reads as "loading" or "broken" rather than "wrong" (`audit-desk-04-oneaway`). The mistake dots are four plain white dots under the grid
with a 13 px "Mistakes remaining:" label; losing one has no moment, so the tension of the last life is lost.

### 7. Results is a text dump (medium)
The modal leads with "NICE WORK!" (uppercased by the theme's `h2` rule) and then the raw share text in a monospace box: the emoji grid, the
URL wrapping across two lines. There is no picture, no score shape, no sense of how you did beyond "Solved with 1 mistake". The leaderboard
is below the fold on both sizes and your own row is not highlighted. On a loss, the answers you just missed sit hidden behind the scrim
(`audit-desk-11-results-loss`).

### 8. The board starts too low on desktop (medium)
Above the grid sit the puzzle number and date, then an "Archive" link alone on its own centred line, then a 24 px margin. The grid starts at
259 px and Submit ends at 650 px, below the fold of a 620 px window, before the site's own header and breadcrumbs are counted
(`audit-desk-01-board`). On phones it fits, but the same block costs 140 px.

### 9. The buttons below the grid are faint and unequal (low)
Shuffle and Deselect All are ghost buttons whose 1 px border is 1.49:1 against the page. Disabled Submit is a dark slab at 50% that looks like
a hole. No icons, so the row reads as three similar boxes.

### 10. The archive is off-centre and plain (low)
The theme's `.tag-content ul` padding pushes the puzzle cards 24 px right of the Pro banner above them (`audit-desk-12-archive`). Cards are
name and date only: nothing shows whether you played that day or how you did.

### 11. Emoji stand in for icons (low)
🔥 for the streak, 🎮 in the share text, coloured circles in the old rules. They render differently on every phone and do not match the art
the shell uses for other games.

## What ForgeUI can and cannot do here

- **Can:** a quiet night-sky backdrop for the board, a header banner where the wordmark sits, a win and a near-miss illustration for the
  results card, and a set of tier badges for the rules sheet. The game is all type, so art lives around the board, never on the tiles.
- **Cannot:** the tiles, bars, buttons and share text must stay live text and CSS. Words change every day and must be crisp, selectable and
  read by screen readers.
- **Budget:** the bundle is 324 KB of JS; art loads beside it as WebP. Measured sizes are in `02-plan.md`.
