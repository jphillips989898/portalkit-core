# portalkit-core

A tiny, dependency-free runtime for putting one HTML5 game on web portals: **one API over itch.io, CrazyGames, Poki and GameDistribution**, a **storage fallback** for sandboxed iframes, and a **"progress won't be saved" notice**.

About 200 lines of plain JavaScript in three files. MIT licensed.

## What it does
- `portal-sdk.js`: `window.PortalSDK` with `loadingFinished()`, `gameplayStart()`, `gameplayStop()`, `midgame()` and `rewarded()`. Ad promises never reject, so your game always continues. `midgame()` resolves `true` only if an ad ran; `rewarded()` resolves `true` only when the reward should be granted. `onAdStart` / `onAdEnd` tell you when to pause and mute. It loads the chosen portal's SDK from that portal's own server.
- `storage-shim.js`: if `localStorage` throws (sandboxed iframe, private mode), `localStorage` becomes an in-memory store so the game keeps working.
- `save-notice.js`: shows a small dismissible notice on your home screen only when the shim had to fall back to memory.

## Quick start
In your game's HTML, in this order:

```html
<head>
  <script>window.PORTAL = { id: 'poki', ads: true };</script>   <!-- 'itch' | 'crazygames' | 'poki' | 'gamedistribution' | 'none' -->
  <script src="storage-shim.js"></script>
  <script src="portal-sdk.js"></script>
</head>
<body>
  ...your game...
  <script>
    // optional: tell the notice when you are on the home screen and where to put it
    window.__PORTALKIT_SAVE_ADAPTER__ = {
      isHome: function () { return document.getElementById('home').classList.contains('show'); },
      place:  function () { return { mode: 'float', bottom: 12 }; }
    };
  </script>
  <script src="save-notice.js"></script>
</body>
```

```js
PortalSDK.gameplayStart();                        // on the player's FIRST input of a round
PortalSDK.gameplayStop();                         // on pause, game over, any interruption
if (PortalSDK.ads.midgame) await PortalSDK.midgame();      // only when moving INTO gameplay
if (PortalSDK.ads.rewarded && await PortalSDK.rewarded()) { /* grant the reward */ }
PortalSDK.onAdStart = function () { /* pause and mute */ };
PortalSDK.onAdEnd   = function () { /* resume and unmute */ };
PortalSDK.ready.then(function () { PortalSDK.loadingFinished(); });
```

For the `gamedistribution` portal also set `gdGameId` from your dashboard: `{ id: 'gamedistribution', ads: true, gdGameId: 'YOUR-ID' }`.

## Testing status (please read)
Written from each portal's public documentation. Exercised against mock SDKs and, for CrazyGames, against the real CrazyGames SDK v3 in its local mode. **The real Poki and GameDistribution SDKs have not been run by the author**, because that needs developer accounts. Always run each portal's own tester (Poki Inspector, CrazyGames preview, GameDistribution admin test) before you submit.

## Core vs Launch Kit
| | portalkit-core (free, MIT) | PortalKit Launch Kit ($14.99 on itch.io) |
|---|---|---|
| One API over the portal SDKs | Yes | Yes |
| Storage fallback and save notice | Yes | Yes |
| **One command builds all four portals** (`portal-builds/<portal>/index.html`) | No | Yes |
| **Mock Poki / CrazyGames / GameDistribution SDKs** that flag ordering mistakes | No | Yes |
| **Automated smoke test** (builds, plays a round, ad hooks, blocked storage, five screen sizes, about 130 checks) | No | Yes |
| **Dot Dash reference demo** (start, pause, results, interstitial and rewarded hooks) | No | Yes |
| **Per-portal submission checklists** (file limits, cover and preview sizes, SDK rules) | No | Yes |
| License | MIT | Use in unlimited games; no reselling the kit |

**Get the Launch Kit:** https://pimplesquishery.itch.io/portalkit-html5-web-portal-launch-kit — **30% off ($10.49) through Jan 5, 2027** in the Winter Sale.

### More HTML5 packs from pimplesquishery
- **[Winter Sale 2026 3-Pack Bundle ($24.99, save 37% off $39.97)](https://itch.io/s/238606/winter-sale-2026):** PortalKit + Satisfying Fidget Game Template + Cartoon Juicy SFX & UI Pack (through Jan 5, 2027).
- **[Satisfying Fidget Game Template ($10.49 in sale)](https://pimplesquishery.itch.io/satisfying-fidget-game-template-html5-canvas-starter):** zero-dependency HTML5 Canvas starter with 3 playable touch mini-games, iOS-safe audio, haptics, daily levels, coins and a shop.
- **[Cartoon Juicy SFX + UI Pack ($6.99 in sale)](https://pimplesquishery.itch.io/cartoon-juicy-sfx-ui-pack-58-sounds-46-icons):** 58 original sounds (WAV + OGG) and 46 matching UI icons (SVG + PNG).
- **[Free CC0 Mini Sampler](https://pimplesquishery.itch.io/cartoon-juicy-sfx-ui-mini-sampler-free):** 6 sounds + 6 icons free under CC0 to test the quality first.

## License
MIT. See [LICENSE](LICENSE). Portal SDKs loaded by the adapters belong to their owners and are governed by those portals' own terms.
