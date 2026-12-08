# Wilderist Entertainment website — "Look F / Cave Journal"

Static site (no build step) for Wilderist Entertainment, an independent game studio in Toronto
(founder: Matt Turner). Exported from a Claude design project in December 2026 so it can be
developed and tested on a local server.

## Run it

```
npx serve .              # or: python -m http.server 8080
```

Open the printed `localhost` URL. Test in a real desktop browser (Chrome/Edge first, then Firefox):
the flicker problem below only shows up on real hardware.

## Files

- `index.html`: all markup: header, nav, and the Home, Work, Studio and Contact sections.
  Elements use `data-ref` (wired to the JS), `data-on-click` (calls a handler from `renderVals()`, or
  `go:<page>` to go to any page), `data-if` (removed when that value is false).
- `games.js`: **the list of games** (`window.WILDERIST_GAMES`, field reference at the top) and the code that builds
  the cards on The Work, the filter buttons, the home quick links, and one page per game (inserted after The Work).
  Adding a game = adding an entry there; nothing in index.html or cave.js needs to change. Loads before cave.js.
- `styles.css`: all styles. `.wv-*` classes are the shared 3D engine; `.cv-*` are this look's UI.
- `cave.js`: `CONFIG` (former design-tool "Tweaks") at the top, then the `Component` class with all
  logic, then a tiny boot shim (`DCLogic` stand-in + wiring). `window.__cave` is the live component.
- `assets/wilderist-mark.png`: the logo (floats in the 3D scene at the cave entrance). Other images are WebP;
  `favicon.png` and `thumbnail.jpg` (Open Graph) are referenced from the `<head>`. The OG/Twitter image URLs point
  at the GitHub Pages address: update them if the site moves to its own domain.

The JS still has the shape of the design tool's component format (renderVals, componentDidMount,
setState). Refactoring into plain modules is fine. Keep the behaviour described below.

## How the scene works

- `#root` (`data-ref="rootRef"`) is `position:fixed`, `perspective:1300px`. Mouse position and the camera
  are smoothed in a rAF loop (time-based, so the same speed on 60Hz and 180Hz screens) and `render()` writes
  transforms **directly onto the ~20 elements that move**, only when they changed. Do not go back to per-frame
  CSS variables on the root: that re-styled the whole page every frame (see Performance below).
- `.wv-art` is a `preserve-3d` diorama that tilts with the cursor and moves with the camera. There are **three**
  `.wv-art` groups with the same transform, stacked in DOM order: back (glows + `[data-fx]`, planes deeper than
  the logo), the logo, and front (`[data-fx-front]`, planes with z > 74). `layer()` picks the group by z.
  Inside them:
  - 3 colour glows (they cancel the camera's translateZ, so they travel with the camera as ambient light),
  - the logo at `translateZ(74px)`,
  - `[data-fx]`, filled by `buildFx()` with full-screen "layers" (`this.layer(host, z)`), each at
    a depth z with parallax proportional to z.
- **Cave tunnel**: 12 SVG rock sheets from z=+240 to z=-2100. Each is a rock area with a ragged opening
  cut through it (evenodd path), plus a lit rim and two faint contour lines. Openings get smaller and
  the passage bends further back. The cave is drawn in a 1600x1000 space scaled to **cover** the window, so it
  keeps a fixed 16:10 shape (walls run off-screen on other aspect ratios instead of the tunnel stretching).
  Each sheet is sized to what can actually be seen of it (its opening, the view through the sheet in front,
  and a full-screen cover if the camera can travel far enough to make it the front sheet), with margins for
  tilt and parallax. Sheets are rebuilt on window resize. Depth is shown with colour fog (rock gets lighter toward
  `FAR = rgb(46,61,80)`), not with blur.
- **Far end**: the root background is set to the FAR colour so the space behind the last rock blends
  into the haze, plus a normal-size amber glow layer at z=-2300.
- **Embers/dust**: 6 layers of 16 dots, animated with `element.animate()` as 4 groups of 4 per layer
  (24 animations; each running animation costs main-thread time every frame).
- **Spotlight (lamp)**: `drawLamp()` paints the dark veil (`#0a0e15` at 96%, with a soft hole at the cursor)
  and the warm glow into one half-resolution `<canvas data-lamp>`. Replaces a full-screen CSS mask.
- **Pages in the cave**: `PAGES` (order, also used for scroll-to-descend) and `PAGEZ` depths: home 0, work -1000,
  studio -2000, contact -2500, and the game pages between The Work and Studio, alternating -1350 / -1700 so
  game-to-game is always a short trip however many games there are. `NAVGROUP` lights "The Work" in the nav while on
  a game page. The camera `cam` eases toward the current page. Only the current page and the one being left are
  drawn: the old one fades out over the first half of the trip, the new one fades in as you arrive. The cave moves
  `cam * CAVEK` (0.336), so it travels less than the pages.
- **Page links**: every page has its own address (`#work`, `#studio`, `#cube-conquest`, ...; Home has none).
  `navigate(scene)` pushes a history entry, so Back/Forward move between pages, and opening a link starts the
  camera at that page. The tab title follows the page. (They're `#` links, so this works on any static host.)
- **Lite scene for phones** (`CONFIG.lite`, default 'auto' = screens up to 900px wide or touch-only devices):
  7 rock sheets instead of 12, 3 ember layers of 2 groups, lamp canvas at 0.35 resolution, lamp a little dimmer.
  Force it with `?lite=1` / `?lite=0` in the URL. Measured on an emulated phone (390x844 at 3x, CPU slowed 4x):
  ~130 -> ~174 fps at rest, ~110 -> ~145 fps while travelling.
- **Sub-pages** (template for any future section with child pages): a page with a `NAVGROUP` parent gets a
  smaller stop under its parent in the nav, shown while you're on one of that parent's sub-pages (`buildSubNav()`,
  built from `PAGES` / `NAVGROUP` / `TITLES`). On phones they're a second row under the nav. To add another group,
  give its pages a `NAVGROUP` entry pointing at a nav item; everything else follows.
- **Portrait screens (phones)** get a tall cave: a 1000x1600 space with a tall, narrower opening and brighter rims
  (`portrait` in `buildFx()`). With the wide cave a phone only saw the inside of the first opening, so it didn't read
  as a cave. The logo is smaller and higher on phones, and the lamp radius scales with the screen.
- **Phone nav**: up to 900px wide the nav is a full-screen menu opened from the header ("Menu" button,
  `setMenu()`); it closes when you pick a page or press Esc, and lists the games under The Work.
- **Tilt (phones, `CONFIG.tiltLamp`)**: tilting the phone moves the lamp and parallax (`setupTilt()`). The first
  reading is the centre and it re-centres over ~5s; ±18° covers the screen. iPhones need a permission prompt,
  asked on the first tap. Needs HTTPS (or localhost), so test it on a deployed preview, not the PC's local server.
  Falls back to finger + idle drift. Home shows "Tilt your phone to look around" once tilt data arrives.
- **Home text** sits on a soft dark pool (`.cv-home::before`) so it stays readable when the lamp passes behind it.
- **Near-camera guard (important)**: any layer whose effective z goes above `NEARZ0`=270 fades out
  and is `visibility:hidden` by `NEARZ1`=380. The logo is hidden once it has faded.
- **Camera**: a critically damped spring toward the page (~0.55s, no overshoot). While it moves, the root gets
  `.is-travel`, which puts `will-change` on pages and fx layers so the browser keeps their rasters instead of
  re-rasterizing every frame (`CONFIG.travelHint`).
- **Scroll to descend** (`CONFIG.scrollDescend`, experimental): wheel/swipe works normally inside a
  page. At the bottom (or top) edge, extra scrolling "pulls" the camera (`this.pull`). Past 150px it
  travels to the next (or previous) page **on the same level**: the main pages (Home, The Work, Studio,
  Contact), or the sub-pages of one parent (the games). It never crosses levels: you click into a game, scroll
  between games, and leave with "← All games" or the nav. Input is ignored while the camera travels and until the
  wheel/trackpad has been quiet for 250ms, and also after scrolling a page's own content to its edge, so one
  flick (or trackpad momentum) moves exactly one page.

## Performance (Dec 2026 audit)

Measured in Edge on an RTX 2060 / 180Hz screen, original export vs now: home 138 -> 180 fps; travelling between
pages 70 fps with a 234ms freeze -> 179 fps; main thread 82% busy -> ~29%; composited layer area at 1080p
224 -> 123 megapixels. Causes fixed: per-frame CSS vars on the root (whole-page style recalc), `var()` inside
ember `@keyframes` (kept ~100 animations off the compositor), full-screen mask repaint, SVG-turbulence slab
texture (now a generated PNG, `makeNoise()`), frame-rate-dependent easing, oversized rock sheets.

Too much layer area makes Chrome silently skip tiles (parts of the scene go missing) and is a likely flicker
source. Check with `LayerTree` in DevTools if you add planes. Benchmark scripts used for the audit drove Edge
over the DevTools protocol; the in-app browser pane is throttled when not focused, so don't time things there.

Known quirk (also in the original): with the window portrait and the cursor in the top-right corner, Chrome
clips the bottom of the logo. The logo is in darkness then, so it's barely visible.

## Known problem: flicker (top priority)

The lamp/spotlight flickers and the UI flashes on the owner's Windows PC. The causes found so far are
all **GPU compositing overload or planes too close to the camera**:

1. CSS `filter: blur()` on far cave layers, plus `will-change: transform` on ~30 full-screen layers:
   fixed by removing both.
2. Camera travel pushed rock and ember layers to z≈650–1260 with a 1300px perspective, and the 32°
   tilt brings plane edges even closer. Planes near or behind the camera render inverted or huge and
   change every frame. Fixed with the NEARZ guard and by pinning glows to the camera.
3. A fog plane 7× the screen size at z=-2500: the GPU texture was too big. In this export it has been
   **replaced** with the root background colour. This was the newest suspect when the flicker came
   back, so verify this first.

Remaining suspects if it still flickers:
- (Done in the Dec audit: the veil mask is now a canvas, rock sheets are sized to what's visible, embers
  are 24 compositor animations.) If it still flickers, next options are fewer sheets or rendering the tunnel
  to a single `<canvas>`/WebGL.
- `prefers-reduced-motion` is respected via `CONFIG.reduceMotion`. Turn it on to isolate what's
  animating.

Useful tools: Chrome DevTools → Rendering → *Paint flashing*, *Layer borders*, *Frame rendering
stats*; the Layers panel (texture memory); and `chrome://gpu`.

## Design decisions the owner has made (keep these)

- Keep the colour scheme: bg `#0a0e15`, ink `#eef2ec`, muted `#9ca99f`, amber `#e2bc7c`,
  sage `#9aab6b`, dusk blue `#8ba6c0`, cream `#f1e6cf`. The accent follows time of day.
- Keep the parallax / cursor-tilt / spotlight feel. The owner asked for real depth: the logo sits
  *inside* the cave, and the tunnel should feel endless (no visible dark "end").
- No "generic AI site" styling: avoid pill buttons, big rounded glass cards and confetti. UI uses
  chipped-stone panels, angled-corner buttons, lamp indicators and mono readouts.
- Headings use Barlow Condensed (the stencil font was rejected). The other options in `CONFIG` are
  still there to try.
- Nav names stay plain so people can find things: **Home, The Work, Studio, Contact** (plain wording everywhere: no depth readouts, "chambers" or "levels" in the UI).
- No dimming on inner pages by default (`dimPages: false`).
- Other pages are fully invisible while you're on a page.
- Scroll-to-descend is on for evaluation; the owner hasn't decided whether to keep it.

## Before launch

- Share previews (`og:image`, `og:url`, `twitter:image` in index.html) point at `https://wilderist.com/`. Change them
  if the site lives elsewhere.
- Visitor stats: a commented-out Cloudflare Web Analytics tag is in the `<head>`; it needs the token from the
  Cloudflare dashboard (or switch Web Analytics on in the Cloudflare Pages project instead).
- contact@wilderist.com needs email set up on the domain (e.g. Cloudflare Email Routing forwarding to Gmail).

## Links

itch.io: https://wilderistentertainment.itch.io (Cube Conquest: /cube-conquest) ·
Discord: https://discord.gg/KzQuPYqVHC · Instagram: https://www.instagram.com/wilderistentertainment/ ·
Email: contact@wilderist.com
