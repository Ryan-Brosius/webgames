# Web Games

**Live: https://ryanbrosius.com/webgames/**

The hub for Ryan Brosius's little daily games, in the same paper-and-line-boil style as ryanbrosius.com: a short intro, a grid of game cards (from `games.json`) and a small anonymous visitor count. This repo also holds the pieces every game shares.

## What's here
| Path | What it is |
|---|---|
| `index.html`, `css/hub.css`, `js/hub.js` | The hub page. |
| `games.json` | The list of games shown on the hub. |
| `site-config.js` | **The one config file for all games**: AdSense IDs and the stats backend. |
| `kit/kit.js`, `kit/kit.css` | The shared daily-game kit (daily numbering, seeded random, local stats and streaks, share text, level links, anonymous counters, ad slots). Each game keeps a copy in its own `kit/` folder. |
| `kit/privacy-template.html` | Privacy page template (replace `{{GAME}}`). |
| `backend/` | Optional Cloudflare Worker + D1 counter backend, with `DEPLOY.md`. |
| `img/` | Hub preview image and the ReZerodle card image. |

## Add a game to the hub
1. Make the game its own repo (`Ryan-Brosius/<Name>`) with GitHub Pages on, so it's served at `https://ryanbrosius.com/<Name>/`.
2. Give it a 1200×630 `media/preview.png` (also used as its `og:image`).
3. Add an entry to `games.json`:
   ```json
   {
       "slug": "mygame",
       "title": "My Game",
       "url": "/MyGame/",
       "pitch": "One sentence about why it's fun.",
       "preview": "/MyGame/media/preview.png",
       "tags": ["daily", "logic"],
       "tape": "#f6c75a",
       "isNew": true,
       "counter": "mygame-visits",
       "save": { "key": "mygame:v1", "history": "stats.history", "streak": "stats.streak" }
   }
   ```
   - `counter`: the game's visit-counter key. Games using the kit call `Kit.visit('mygame')`, which counts `mygame-visits`. Use `null` for no count.
   - `save`: where the game keeps its local save, so the hub can tick "played today" and show streaks (same domain, so the hub can read it). Use `null` to skip.
   - Cards show in the order of the list.
4. Commit and push. That's it.

## Making a new game with the kit
Load the shared config, then the kit, then your game:
```html
<link rel="stylesheet" href="kit/kit.css">
<script src="https://ryanbrosius.com/webgames/site-config.js"></script>
<script src="kit/kit.js"></script>
<script src="js/game.js"></script>
```
Then in your game: `Kit.today()` for the puzzle number, `Kit.rng('mygame-' + day)` for the seeded puzzle, `Kit.store()` / `Kit.recordDaily()` for stats, `Kit.share()`, `Kit.levelUrl()` / `Kit.decodeLevel()` for player-made levels, `Kit.visit('mygame')`, and `Kit.world.submit()` / `Kit.world.fetch()` for worldwide result buckets. Put `<div class="ad-slot" data-slot="belowGame"></div>` where an ad may go. See Halvsies, Bankshot, Penned or Beanjar for complete examples.

## Ads (Ryan only)
Ads are **off** until `adsenseClient` in `site-config.js` is filled in. Then every game that has ad slots shows them: Halvsies, Bankshot, Penned, Beanjar and Enginedle. Determindle never shows ads.
1. Get AdSense approved for `ryanbrosius.com`. The `ads.txt` file must go at the domain root, which means the `Ryan-Brosius.github.io` repo.
2. Create two display ad units (horizontal, responsive): one for below the game, one for the results card.
3. Fill in `adsenseClient` (`ca-pub-...`) and `adSlots.belowGame` / `adSlots.endCard` in `site-config.js`, then push this repo.
4. Turn on Google's consent message for EEA/UK visitors (AdSense → Privacy & messaging). Each game's `privacy.html` already covers ads.

Keep it light: at most one ad below the game and one on the results card.

## Visitor count and worldwide stats
Everything is anonymous: one +1 per visit per browser per day, and one +1 into a result bucket per daily result. No cookies, no IDs, no personal data.
- **Today:** a free public counter API, [Abacus](https://abacus.jasoncameron.dev), under the namespace `ryanbrosius.com`. No account needed. Counters that go unused for months can expire.
- **Later (optional):** your own Cloudflare Worker + D1 database. Follow `backend/DEPLOY.md`, then change `statsBackend` in `site-config.js`. Nothing else changes.
- Local testing (`localhost`) writes to a separate `-dev` namespace, so it never touches the real numbers.
