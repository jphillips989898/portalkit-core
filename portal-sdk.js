/* portalkit-core: PortalSDK (MIT License, see LICENSE). One small interface your game calls; one adapter per portal.
 *
 *   window.PORTAL  (you set this inline, before this file)  { id: 'itch'|'crazygames'|'poki'|'gamedistribution'|'none', ads, gdGameId?, ... }
 *   window.PortalSDK = {
 *     id, ready:Promise, ads:{midgame:bool, rewarded:bool},      // flags are false until the portal SDK has initialised
 *     loadingFinished(), gameplayStart(), gameplayStop(),
 *     midgame():Promise<boolean>,   // resolves true if an ad actually ran; NEVER rejects; your game must continue either way
 *     rewarded():Promise<boolean>,  // resolves true ONLY if the reward should be granted
 *     onAdStart, onAdEnd            // set these to pause and mute / unmute your game
 *   }
 *
 * TESTING STATUS (please read): 'itch' and 'none' are complete (no SDK, no ads). The 'crazygames', 'poki' and
 * 'gamedistribution' adapters were written from each portal's public documentation. They have been exercised
 * against mock SDKs written from those docs, and the CrazyGames adapter also against the real CrazyGames SDK v3 in
 * its local mode. The real Poki and GameDistribution SDKs have NOT been run by the author, because that needs
 * developer accounts. Lines marked TODO(ACCOUNT) need an account-issued value. Always run the portal's own tester
 * (Poki Inspector, CrazyGames Preview, GameDistribution admin test) before you submit.
 */
(function () {
  'use strict';
  var P = window.PORTAL || { id: 'none' };
  var S = window.PortalSDK = {
    id: P.id, ads: { midgame: false, rewarded: false }, onAdStart: function () {}, onAdEnd: function () {},
    loadingFinished: function () {}, gameplayStart: function () {}, gameplayStop: function () {},
    midgame: function () { return Promise.resolve(false); }, rewarded: function () { return Promise.resolve(false); },
    ready: Promise.resolve()
  };
  function loadScript(src, ms) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'), t = setTimeout(function () { rej(new Error('sdk timeout')); }, ms || 8000);
      s.src = src; s.async = true; s.onload = function () { clearTimeout(t); res(); }; s.onerror = function () { clearTimeout(t); rej(new Error('sdk load failed')); };
      document.head.appendChild(s);
    });
  }
  // Wrap an ad call so audio is muted/paused for exactly the time an ad is on screen, and the promise always settles.
  function guard(run, maxMs) {
    return new Promise(function (resolve) {
      var done = false, started = false;
      function end(v) { if (done) return; done = true; if (started) { try { S.onAdEnd(); } catch (e) {} } resolve(!!v); }
      function start() { if (started || done) return; started = true; try { S.onAdStart(); } catch (e) {} }
      var t = setTimeout(function () { end(false); }, maxMs || 120000);
      try { run(start, function (v) { clearTimeout(t); end(v); }); } catch (e) { clearTimeout(t); end(false); }
    });
  }

  if (P.id === 'crazygames') {
    // Docs: https://docs.crazygames.com/sdk/intro/ and /sdk/video-ads/ . Needs a Developer Portal account only to upload/QA.
    S.ready = loadScript('https://sdk.crazygames.com/crazygames-sdk-v3.js').then(function () {
      return window.CrazyGames.SDK.init();
    }).then(function () {
      var env = window.CrazyGames.SDK.environment;           // 'local' | 'crazygames' | 'disabled'
      if (env === 'disabled') return;                          // off-portal: play with no ads
      S.ads.midgame = true; S.ads.rewarded = true;
      S.loadingFinished = function () { try { window.CrazyGames.SDK.game.loadingStop(); } catch (e) {} };
      S.gameplayStart = function () { try { window.CrazyGames.SDK.game.gameplayStart(); } catch (e) {} };
      S.gameplayStop = function () { try { window.CrazyGames.SDK.game.gameplayStop(); } catch (e) {} };
      function req(type) {
        return guard(function (start, finish) {
          window.CrazyGames.SDK.ad.requestAd(type, {
            adStarted: start,
            adFinished: function () { finish(true); },
            adError: function () { finish(false); }          // unfilled / adblock / adCooldown / adsDisabled: no reward, game continues
          });
        });
      }
      S.midgame = function () { return req('midgame'); };
      S.rewarded = function () { return req('rewarded'); };
    }).catch(function () {});
  } else if (P.id === 'poki') {
    // Docs: https://developers.poki.com/guide/sdk-html5 . No account needed to run locally; Poki Inspector validates events.
    S.ready = loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js').then(function () {
      return window.PokiSDK.init();
    }).then(function () {
      S.ads.midgame = true; S.ads.rewarded = true;
      var playing = false;                                   // Poki rejects two starts or two stops in a row
      S.loadingFinished = function () { try { window.PokiSDK.gameLoadingFinished(); } catch (e) {} };
      S.gameplayStart = function () { if (playing) return; playing = true; try { window.PokiSDK.gameplayStart(); } catch (e) {} };
      S.gameplayStop = function () { if (!playing) return; playing = false; try { window.PokiSDK.gameplayStop(); } catch (e) {} };
      S.midgame = function () { return guard(function (start, finish) { window.PokiSDK.commercialBreak(start).then(function () { finish(true); }, function () { finish(false); }); }); };
      S.rewarded = function () { return guard(function (start, finish) { window.PokiSDK.rewardedBreak(start).then(function (ok) { finish(ok === true); }, function () { finish(false); }); }); };
    }).catch(function () {                                   // "Initialized, something went wrong, load your game anyway"
      S.ads.midgame = S.ads.rewarded = false;
    });
  } else if (P.id === 'gamedistribution') {
    // Docs: https://github.com/GameDistribution/GD-HTML5 (README events) + developer dashboard. Needs the account-issued gameId.
    var GAME_ID = P.gdGameId || 'TODO(ACCOUNT)-gamedistribution-game-id';
    S.ready = new Promise(function (resolve) {
      var ready = false, t = setTimeout(function () { resolve(); }, 10000);
      window.GD_OPTIONS = { gameId: GAME_ID, onEvent: function (e) {
        if (!e) return;
        if (e.name === 'SDK_READY') { ready = true; S.ads.midgame = true; S.ads.rewarded = true; clearTimeout(t); resolve(); }
        if (e.name === 'SDK_GAME_PAUSE') { try { S.onAdStart(); } catch (x) {} }
        if (e.name === 'SDK_GAME_START') { try { S.onAdEnd(); } catch (x) {} }
      } };
      loadScript('https://html5.api.gamedistribution.com/main.min.js').catch(function () { clearTimeout(t); resolve(); });
    });
    function gdShow(kind) {
      return guard(function (start, finish) {
        if (!window.gdsdk || !window.gdsdk.showAd) return finish(false);
        var p = kind === 'rewarded' ? window.gdsdk.showAd('rewarded') : window.gdsdk.showAd();
        Promise.resolve(p).then(function () { finish(true); }, function () { finish(false); });
        // TODO(ACCOUNT): confirm resolve/reject semantics for rewarded (grant only on a completed view) in GD admin iframe test.
      });
    }
    S.midgame = function () { return gdShow('midgame'); };
    S.rewarded = function () { return gdShow('rewarded'); };
  }
  // 'itch' / 'none': nothing to do.
})();
