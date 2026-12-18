# TAG Connections: visual pass (December 2026)

Built 2026-12-12 from `02-plan.md`, with Fred's answers in `03-decisions.md` (both beside this file, with the audit in `01-audit.md`).
The idea: **every group is a constellation.** The board sits on a night sky, picking tiles draws a thread of light between them,
and each solved group lands as a lit bar in TAG's own colours.

Branch `feat/visual-pass-2026-12-11` in this repo (Yoshyaes/TAG-connections). Live on production since 2026-12-13 (see "Deployed" below).

## What changed

Readability fixes first, in their own commit:

| Item | Change |
|---|---|
| B1 | Ink (#0B0F1A) on cyan for Submit, Copy Result, View results, See pricing, Got it and the "One away!" toast. Was near-white on cyan at 1.87:1; now 9.1:1. The arcade shell's tokens (cyan accent, midnight tiles, Space Grotesk) now live in the game's own `index.css`. |
| B2 | One text size per board: the largest at which every word fits whole (`client/src/lib/fitText.js`). Each word is an unbreakable run, so lines break only at spaces ("Permadeath" never becomes "Permadeat / h", "Run-Based" never splits at the hyphen). Only a word too long even at the 11px floor may wrap, with a hyphen. The share preview no longer inherits the theme's `break-all`. |

Then the rest of the plan:

| Item | Change |
|---|---|
| B4 | Tier colours repainted **by name**, cool to hot: green = cyan (Straightforward), blue = gold (Medium), purple = ember (Tricky), gold = magenta (Devious). `client/src/lib/tiers.js` and the `--tier-*` tokens. Share squares follow: 🟦 🟨 🟧 🟪. |
| B3 + A1 | The board sits on a framed night-sky panel (wide art on desktop, tall on phones, gradient underneath if the image fails). Tiles are lit keycaps. |
| B8 + A2 | Compact banner over the constellation art: puzzle number, date, streak, the day's title ("Today: Roguelike Run", decision 2) and an Archive pill. The lone Archive line is gone; the board starts ~40px higher. |
| B5 | Solved bars name their tier with pips ("Tricky ●●●○"), set the group name in Bungee, and carry a faint per-tier constellation. |
| B6 | Threads of light (decision 3: on for everyone): a glowing line joins the picked tiles in pick order, a star on each (`components/Threads.jsx`). Screen-blended, so where a line crosses a word the letters stay white. |
| B7 | Lives as four stars. A wrong guess flashes the four tiles ember at full strength and shakes them; the board no longer fades to 60%. |
| B9 + A3 | Results card: trophy art (win) or three-pieces-and-one-missing (loss), Bungee heading, chips (lives, your time when your row is on today's board, streak), your guesses drawn as coloured squares, ink-on-cyan Copy, your own leaderboard row highlighted, and on a loss the four answers inside the card. A failed copy leaves the raw share text on screen to copy by hand. |
| B10 | Shuffle and Clear (was "Deselect All") as steel buttons with icons. Disabled Submit is a dashed button that says what it needs: "Pick 4", "Pick 2 more". |
| B11 | Archive cards centred under the banner, with a strip of the four tier colours lit for the groups you found that day, and the badge of the hardest one (read from the saved game on this device). |
| B12 + A4 | SVG icons for streak, lives, copy and share; tier badges (one to three stars, then a crown) drawn in code, since the FLUX badge render got the counts wrong. The share **text** keeps its emoji so it pastes anywhere. |
| A5 | New poster and share image in the new look: `video-pipeline/cover-art/connections.html` in the main site repo, rendered to `tag-arcade/connections/art/` (branch `claude/connections-visual-pass-ddf796` there). |

### Motion (Fred: "tasteful and not overwhelming and actually add to the experience")

One short beat at each moment that matters:

- **Selecting:** the key springs up and a ring of light leaves it; the next thread draws itself from the last star and the new star twinkles in. On the fourth pick, Submit lights up with one small pop.
- **A group solving:** the four tiles slide together (as before), then the bar lands with a little weight, a band of light sweeps across it, and its constellation draws itself star by star.
- **A wrong guess:** the four tiles flash ember and shake, the threads flicker ember, and the lost star flares, tips and drops. On the last life the remaining star breathes.
- **The finish:** light runs down all four bars in turn and the panel glows once; then the results card opens with its art, heading, chips and squares arriving in sequence. Confetti is smaller and in the tier colours (a second burst only for a perfect game).

Only bars solved in this visit get the landing beat. A reloaded game, and the answers revealed after a loss, fade in quietly.

**Reduced motion:** everything above is off under `prefers-reduced-motion` (bottom of `visual-pass.css`; the results card uses
framer-motion's `reducedMotion="user"`). The end states are identical; a wrong guess still shows the ember border while the board
is locked.

## Where it lives

- `client/src/visual-pass.css`: the look and all motion, imported after `index.css` (`main.jsx`). Every rule is scoped to
  `#tag-connections-root`, and tile rules go through `.tag-grid .tag-tile`, so they win over the theme's own Connections block in
  `app.css` whichever loads last.
- `client/src/index.css`: tokens (B1, B4) and the B2 text rules.
- `client/src/art/`: the five WebP images (about 72 KB). Vite emits them to `dist/assets/` with hashes. `vite.config.js` now has
  `base: './'` so they resolve from the plugin's `dist/` folder; the shortcode's bundle lookup (`/assets/index-*.js`) still matches
  `./assets/index-*.js`. The sky and banner load with the board; the win and loss pictures only when the results card opens.
- `tag-connections.php`: `wp_localize_script` now also passes `displayName` (empty for guests) so the card can find your row.
- No gameplay change: `usePuzzle`, the touch code, the REST calls, scoring, saves and daily puzzles are untouched. Saved games store
  colour names, which did not change.

## Checks

- `npm test` (vitest): 14 of 14 pass.
- `npm run lint`: clean.
- `npm run test:e2e` (needs `PLAYWRIGHT_DIR` pointing at the main repo's `scripts/arcade/node_modules/playwright`): 210 pass,
  7 fail, the **same 7 as the untouched build**: the kit-version check expects a different Touch Kit version than the 1.1.1 in
  `tag-arcade/_shared`, and the kit 1.0.0 run needs a temp file (`KIT10`) that no longer exists. The e2e's label checks now expect
  "Clear" and "Pick 4", and it reads lives and bars from the new markup.
- Before and after shots at 1000x620 and 390x844, every main screen, zero page errors, plus frame strips of a pick, a wrong guess,
  a solve and the finish, with and without reduced motion. They are in the main checkout's
  `tag-arcade/connections/design/visual-pass-2026-12-11/build-shots/` (`pair-*.jpg` puts before and after side by side).

Bundle: JS 324 KB to 333 KB (108 KB gzipped), CSS 16 KB to 37 KB (7.5 KB gzipped), plus 72 KB of art.

## Deploying (Fred)

1. `npm run build` here (postbuild copies `dist/` into `wordpress/tag-connections/dist/`).
2. Copy `wordpress/tag-connections/dist/` and `tag-connections.php` to the deploy folder `tag-arcade/connections/plugin/` and deploy
   as usual. Note that the deploy folder's `includes/` differs from this repo's (line endings, and puzzle-content.php here holds the
   newer pool), so copy `dist/` and the main PHP file only, not `includes/`.
3. Purge Breeze and Cloudflare for `/connections/`.
4. Optional, later: the theme's `app.css` block that re-tokens `.tag-arcade-stage #tag-connections-root` (and the `.tag-tile`,
   `.tag-tile-selected` and `[role=dialog] .rounded-tile` rules) is now redundant. The game wins over it either way, so it can be
   removed whenever the theme next ships.
5. Upload the new `connections-poster.jpg` / `connections-og-1200x630.jpg` wherever the hub card and the page's featured image use
   the old ones.

## Deployed (2026-12-13)

Fred approved the pass and said to put it live. What went up:

- **Bundle** `index-BW5xLvFE.js` / `index-A1mVXDRF.css` plus the art (`bg`, `bgm`, `hero`, `win`, `loss` webp) and the new
  `dist/index.html`, built from `0d5bce4`. That commit merges `fix/copy-2026-11-21` first: production had been running that
  branch's build (`index-DbDP-yxx.js`, no em dashes, upgrade links to `/founding/`) since 2026-11-21, and `main` did not have it.
- **`tag-connections.php`** with the three `displayName` lines, applied to production's own copy (LF), nothing else changed.
- **`includes/` untouched**: the deploy folder was built from a copy of production's plugin taken minutes before, so its
  `class-rest-api.php` and `puzzle-content.php` (newer than this repo's in places) went back up byte for byte. The older
  bundles (`index-BC_0aRTt.js`, `index-DbDP-yxx.js`, `index-DOpUgK6I.js`) stay in `dist/assets/` for any cached page.
- Staging first (`/home/master/tag_backups/tag-connections.bak.20261213-122646` on the staging app), then production
  (backup `/home/master/tag_backups/tag-connections.bak.20261213-122730`). No Breeze flush; `/connections/` and `/arcade/` were
  cleared by `scripts/publish/purge_pages.py` (Breeze files, Varnish, Cloudflare prefix).
- Checked as a visitor at 1366x900 and on an iPhone 13 profile: new board, banner, tiles fit with no overflow, star lives,
  zero page errors, no failed requests; PHP error log clean.

To roll back the plugin: restore that backup folder over `wp-content/plugins/tag-connections` (file-only, no database change)
and clear `/connections/` the same way.

## Answers after a loss (2026-12-18)

A player asked to see the right answers after running out of lives. The game already asked for every group after the
fourth miss, but `/puzzle/reveal` let only signed-in players in (route permission plus a miss count kept only for
accounts), so a guest who lost got a frozen board and no answers.

- **Server** (`includes/class-rest-api.php`): the reveal route is open to guests. `reveal_all_groups` still answers only
  after four server-counted misses or a stored result. A guest's misses are counted under a hash of their address
  (`CF-Connecting-IP`, trusted because the origin lock lets only Cloudflare in). A faked address starts at zero, so it
  gains nothing. A player can still lose on purpose as a guest to see the answers, then sign in; every daily game has
  that hole.
- **Board**: an "Out of lives. Here are the answers." toast, then the missed groups land one at a time (1.2 s lead,
  900 ms apart; all at once under reduced motion). Each is dimmer and labelled "Missed". The results card waits for
  them and labels them too. If the answers can't be fetched, the board says so with a Try again button. A lost game saved
  before its answers arrived fills them in on load.
- **Bundle** `index-DoBFkZVL.js` / `index-9Y6mk15V.css`.
- **Checks**: vitest 18/18 (4 new). Locally, against the saved page with stubbed calls, on desktop and phone: the
  reveal, then a forced failure and retry. On production, a server test from a made-up guest address: 403 before any
  miss, 403 after three, 200 with four groups after four, 403 for another address. Then a real guest loss on the live
  page on a phone profile: four misses, reveal 200, four "Missed" bars, results card, no page errors.
- **Backups**: production `/home/master/tag_backups/tag-connections.bak.20261218-105454` (before this change) and
  `...-105808` (the first pass, before the route fix). Staging `...-105402` and `...-105937`.
- **Rolling back**: put the 20261218-105454 backup back as the plugin folder, then purge `/connections/`.

## Rolling back

- Whole pass: `git revert` the two visual-pass commits (or redeploy the previous `dist/`, `index-BC_0aRTt.js`, still in the deploy
  folder). Nothing in the database or saved games changes, so a rollback is file-only.
- Only the colours: put the old `--tier-*` values back in `index.css` and the old emoji in `lib/tiers.js`.
- Only the threads: delete the `<Threads … />` element in `PuzzleGrid.jsx`.
- Only the motion: wrap the keyframe uses in `visual-pass.css` in `@media (prefers-reduced-motion: no-preference)`, or delete the
  animation lines; the static look stays.

## Left out, and why

- **The arcade shell's "How to play" sheet** (theme `inc/arcade-shell.php`) still lists the tiers as words only. The tier badges (A4)
  are in the game's own rules modal, which the shell hides on the live page. Adding them to the shell sheet is a theme change, and
  the theme has its own prod-truth branch rules; left for the theme's next release. The tier labels on every bar mean colour is no
  longer the only difficulty cue on the board itself.
- **Theme cleanup** of the redundant Connections block in `app.css`: same reason, see Deploying step 4.
- **The time chip** shows only when your own row is on today's leaderboard (logged-in players with a solve). The solve time lives
  inside `usePuzzle`, which the plan keeps untouched.
- **The `icons.webp` badge render** was not shipped (FLUX miscounted the stars); the badges are drawn in code instead.
- **The admin panel** was not restyled; it only gets the new tokens.
