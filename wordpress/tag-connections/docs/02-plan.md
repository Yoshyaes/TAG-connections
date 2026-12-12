# Connections: visual improvement plan

Built on `01-audit.md`. The idea in one line: **every group is a constellation.** The board sits on a quiet night sky, picking tiles draws a
thin line of light between them, and each solved group lands as a lit bar in TAG's own colours. That is the game's name made visible, it fits
the dark arcade, and it looks like nobody else's grouping puzzle. Two tracks: **art from ForgeUI** around the board (sky, banner, results
pictures, badges), and **code changes** to the board itself, which stays live text and CSS.

Nothing here is built yet. The mockups (`index.html` in this folder) are the real bundle restyled in a scratch copy: A1 to A3 and B1 to B10.

## How it ships

- **One place for the look.** Today the theme's `app.css` re-tokens the game (`.tag-arcade-stage #tag-connections-root { --accent-primary: cyan … }`).
  The new tokens move into the game's own `index.css`, and that theme block shrinks to nothing, so a colour is changed in one file, not two.
  The theme change and the plugin release go out together.
- **No logic changes.** Every item is CSS, markup in `GroupReveal`, `MistakeTracker`, `Header`, `ResultsModal`, `ShareCard`, and one small
  overlay for B6. `usePuzzle`, the touch code and the REST calls are untouched, so `npm test` (vitest) and `npm run test:e2e` (touch) should
  pass unchanged; run both, plus the audit shot script in this folder (`_work/shoot.py`) for a before and after.
- **Saves and daily puzzles are safe.** Puzzles store colour *names* (`green`, `blue`, `purple`, `gold`), and saved games store the same
  names. B4 only changes which colour each name paints, in the client. No puzzle content, no database, no saved game changes.
- **Art loads beside the bundle.** WebP files in `plugin/dist/art/`, passed to the app as `tagConnections.artUrl` from the shortcode. If an
  image fails, the panel falls back to a CSS gradient and the game plays the same. Measured as WebP (quality 78): night sky 10 KB wide and
  8 KB tall, banner 16 KB, win 21 KB, loss 15 KB, badges 19 KB. About 90 KB in all, and only the sky and banner load before play.

## Track A: ForgeUI art

| Item | What | Answers | Mocked |
|---|---|---|---|
| A1 | **Night-sky backdrop** behind the board panel: a dark indigo sky with a few small constellations at the edges and a calm empty middle. One wide version, one tall for phones. | 3 | yes |
| A2 | **Banner** for the top of the board: four small constellations in the four tier colours, the puzzle number and date set over it in live text. | 3, 8 | yes |
| A3 | **Results pictures**: a trophy made of four puzzle pieces for a win, three pieces locked and the fourth just out of reach for a loss. | 7 | yes (win) |
| A4 | **Tier badges** (one to three stars, then a crown) for the rules sheet and the archive cards, so difficulty is never colour alone. The first render got the star counts and colours wrong (FLUX can't count), so the shipped version is blank badges from it with the stars drawn in code. | 4, 11 | no |
| A5 | **New poster and share image** (`art/`) from A2 in the new colours, so the hub card and the link preview match the game. | 3 | no |

Style lock, one shared prompt line: flat vector, soft gradients, gentle paper grain, warm retro arcade glow, no people, no lettering. Fixed
seeds so re-renders stay stable. Art never goes on a tile.

## Track B: code changes

| Item | What | Answers | Mocked |
|---|---|---|---|
| B1 | **Readable buttons**: dark ink on cyan for Submit, Copy, View results and the "One away!" toast (1.87:1 today, 9.1:1 after). | 1 | yes |
| B2 | **Words never break mid-word**: one text size per board, set by the longest word that has to fit, with line breaks only at spaces. The share text loses the theme's `break-all`. | 2 | yes |
| B3 | **Board on a panel**: the board sits on a framed night-sky panel (A1); tiles become lit keycaps with a lighter face, a top highlight and a dark bottom edge, so they read as pieces, not holes. | 3 | yes |
| B4 | **TAG's own tier colours**, cool to hot: Straightforward cyan, Medium gold, Tricky ember, Devious magenta. Share squares follow: 🟦 🟨 🟧 🟪. | 4 | yes |
| B5 | **Solved bars as constellations**: group name in Bungee, a tier label with pips ("Tricky ●●●○"), a soft gradient with a faint star line, a quick light sweep when it lands. | 4, 5 | yes (still) |
| B6 | **Threads of light**: a thin glowing line joins the selected tiles in the order you picked them, with a small star on each. Off under reduced motion, it just doesn't animate. | 3, 5 | yes |
| B7 | **Lives, not dots**: four small stars labelled "Lives"; a lost one dims and drops. A wrong guess flashes the four tiles ember at full strength and shakes them, instead of fading the whole board to 60%. | 6 | stars only |
| B8 | **Compact header**: number, date, streak and an Archive pill on one row inside the banner. The lone centred Archive line goes. Saves about 40 px on desktop. | 8 | yes |
| B9 | **Results card**: the A3 picture at the top, a Bungee heading, your guesses drawn as real coloured squares (not monospace emoji), chips for mistakes, time and streak, Copy in ink on cyan, your leaderboard row highlighted. On a loss, the four answer bars appear in the card. | 7 | yes (win) |
| B10 | **Button row**: Shuffle and Clear as solid steel buttons with small icons; disabled Submit as a dashed outline that says what it needs ("Pick 4"). | 9 | yes |
| B11 | **Archive cards**: centred under the banner, with a strip of the four tier colours showing how you did that day, and the badge of the hardest group you cleared. | 10 | no |
| B12 | **Small SVG icons** for streak, lives and share in place of 🔥 and 🎮 on screen (the share *text* keeps its emoji, they have to paste anywhere). | 11 | partly |

## Order of work after you approve

1. B1 and B2 first, on their own: they fix readability today and touch nothing else. Ship.
2. B4 and B5 together (the colours and the bars), then B3 with A1 and A2, then B8.
3. B6 and B7 (the threads and lives), then B9 with A3, then B10.
4. A4, A5, B11, B12.
5. After each step: `npm test`, `npm run test:e2e`, rebuild, rerun `_work/shoot.py` for the before and after set, and check the phone shots.

## Your calls

1. **Tier colours.** Default: TAG's cool-to-hot ramp (cyan, gold, ember, magenta) with share squares 🟦 🟨 🟧 🟪. The alternative is to keep
   green, blue, purple and gold and only restyle the bars, which is safer for regulars but keeps the borrowed look.
2. **Show the day's puzzle title on the banner** ("Roguelike Run")? Every puzzle has one, the API already sends it, and the archive already
   shows old ones, but today it never appears. Default: yes, small, under the number. It hints at the theme, never a group.
3. **Threads of light (B6).** Default: on for everyone. It is the most distinctive piece of the redesign and costs nothing to play, but if you
   find it busy it can be a setting or dropped.
