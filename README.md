# Beat the Sprint (bts-game)

A satirical mobile-first card battle: you're a developer, your opponent is Gary, your manager.
Drain his patience before he drains your sanity.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, plus a Network URL you can open on your phone (same Wi-Fi)
npm test           # rules tests (Vitest)
npm run build      # typecheck + production build into dist/
npm run lint       # oxlint
```

## How a round works

- Both players hold 5 cards, refilled from their own deck at the end of each round.
  An empty deck reshuffles its discard pile.
- One player leads, the other responds. Who leads alternates every round (the manager leads round 1).
- Higher power wins; the loser takes the difference as damage (minimum 2).
- Quirks: `+3 if played second`, `wins ties`, `no damage if this loses`, `heal on win`,
  `self-damage on play`, and **lingering** effects that last several rounds
  (shown as chips under each player's name and a violet dot in the history).
- First to 0 loses. If both hit 0 on the same round, management wins. HR has spoken.

## Where things live

```
src/
  game/            Pure TypeScript rules, no React. Easy to test, and reusable on a server later.
    types.ts       Card, ability, effect and game-state types
    cards.ts       Both decks: add or tune cards here
    engine.ts      createGame() + reducer(): playing, resolving, effects, drawing
    ai.ts          Gary's strategy
    rng.ts         Seeded RNG so any game can be replayed from its seed
    engine.test.ts
  hooks/useGame.ts React glue: runs the reducer and makes Gary move after a short delay
  lib/peek.ts      Hover / tap-to-enlarge card logic
  components/      Table, History, Hand, PlayerBar, CardPreview, overlays
  ads.ts           Ad break between games (no-op until ads are enabled)
```

### Adding a card

Add an entry to `DEV_CARDS` or `MGR_CARDS` in `src/game/cards.ts`. Use existing ability kinds,
or add a new kind to `Ability` in `types.ts` and handle it in `engine.ts` (play time, round
resolution, or the end-of-round effect tick). Add a test for it in `engine.test.ts`.
Long words in titles can take a soft hyphen (`\u00AD`) so they break cleanly on narrow hand cards.

### Card art

Images live in `public/cards/player/` and `public/cards/manager/` (copied from sts-game), with the
card backs at `public/cards/*-back-image.webp`. Point a card at one with `image: card('player/<file-name>')`.
Each card face has three rows: title on top, the art in the middle (cropped to fill, power badge
on its corner), and rules text at the bottom. Landscape 4:3 images fit best. `npm test` fails if a
card points at a missing image.

## Ads

`src/ads.ts` wraps Google's H5 Games Ads (`adBreak`). The game calls `showAdBreak('new_sprint')`
between games only. Until the AdSense script is on the page it resolves immediately, so nothing
changes. To turn ads on once your AdSense account is approved for H5 Games Ads, add to `index.html`:

```html
<script async data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" data-adbreak-test="on"
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js" crossorigin="anonymous"></script>
<script>
  window.adsbygoogle = window.adsbygoogle || [];
  var adBreak = adConfig = function (o) { adsbygoogle.push(o); };
</script>
```

Remove `data-adbreak-test="on"` for production.
