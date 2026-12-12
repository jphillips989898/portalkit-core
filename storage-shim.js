/* portalkit-core (MIT License, see LICENSE). Storage shim (runs first, in <head>). Portals load games in sandboxed iframes and some browsers
   (incognito, blocked third-party storage) throw on localStorage access. The games already wrap reads/writes in
   try/catch, but progress would silently be lost; this gives them an in-memory fallback so the session still works.
   Poki requires the game to stay playable when localStorage is restricted. */
(function () {
  var ok = false;
  try { var k = '__portal_probe__'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); ok = true; } catch (e) {}
  if (ok) return;
  var mem = {};
  var fake = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem: function (k, v) { mem[k] = String(v); },
    removeItem: function (k) { delete mem[k]; },
    clear: function () { mem = {}; },
    key: function (i) { return Object.keys(mem)[i] || null; },
    get length() { return Object.keys(mem).length; }
  };
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return fake; } }); } catch (e) {}
  window.__PORTALKIT_STORAGE_MEMORY__ = true;
})();
