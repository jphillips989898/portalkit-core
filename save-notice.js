/* portalkit-core (MIT License, see LICENSE). Progress-not-saved notice (portal builds only). Shown only when the storage shim fell back to memory,
   i.e. localStorage is blocked (sandboxed portal iframe, private mode). Home only; dismissible; remembered for the session. */
(function () {
  if (!window.__PORTALKIT_STORAGE_MEMORY__) return;
  var TEXT = 'Heads up: progress won\u2019t be saved in this browser. You can still play, but it resets when you close the game.';
  var TEXT_SHORT = window.__PORTALKIT_SAVE_SHORT__ || '\uD83D\uDCBE Progress won\u2019t be saved in this browser';
  var mem = {};
  var closed = function () { if (mem.c) return true; try { return sessionStorage.getItem('portalkitSaveNoteClosed') === '1'; } catch (e) { return false; } };
  var close = function () { mem.c = 1; try { sessionStorage.setItem('portalkitSaveNoteClosed', '1'); } catch (e) {} };
  var css = document.createElement('style'); css.id = 'portalSaveCss';
  css.textContent =
    '.portalSaveNote{box-sizing:border-box;display:flex;align-items:center;gap:7px;background:#fff8dc;color:#4a3500;border:2px solid #e0b43a;border-radius:12px;padding:5px 6px 5px 9px;' +
    'font:700 13px/1.3 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:left;box-shadow:0 3px 10px rgba(20,50,74,.18);z-index:30}' +
    '.portalSaveNote .psnIco{flex:0 0 auto;font-size:16px;line-height:1}.portalSaveNote .psnTxt{flex:1 1 auto;min-width:0}' +
    '.portalSaveNote .psnX{flex:0 0 auto;border:0;background:rgba(120,90,0,.12);color:#4a3500;border-radius:50%;width:26px;height:26px;min-height:0;min-width:0;padding:0;margin:0;font:900 13px/1 system-ui;cursor:pointer;box-shadow:none}' +
    '.portalSaveNote.psnFloat{position:fixed;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:min(94vw,620px)}' +
    '.portalSaveNote.psnInline{position:relative;width:100%;margin:8px 0 0}' +
    '.portalSaveNote.psnCompact{font-size:10.5px;white-space:nowrap;padding:3px 4px 3px 8px;border-radius:10px;gap:6px}.portalSaveNote.psnCompact .psnX{width:22px;height:22px;font-size:12px}' +
    '.portalSaveNote.psnSettings{position:relative;width:100%;margin:10px 0 4px;box-shadow:none}';
  document.head.appendChild(css);

  function make(cls) {
    var n = document.createElement('div'); n.className = 'portalSaveNote ' + cls; n.setAttribute('role', 'status'); n.dataset.portalSave = '1';
    n.innerHTML = '<span class="psnIco" aria-hidden="true">\uD83D\uDCBE</span><span class="psnTxt">' + TEXT + '</span><button type="button" class="psnX" aria-label="Dismiss notice">\u2715</button>';
    n.querySelector('.psnX').onclick = function (e) { e.stopPropagation(); close(); document.querySelectorAll('.portalSaveNote:not(.psnSettings)').forEach(function (x) { x.remove(); }); };
    return n;
  }
  var visible = function (e) { if (!e) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0; };

  /* Game adapters: isHome(), place() returns {parent, before, mode:'inline'|'float', top, bottom} */
  var A = window.__PORTALKIT_SAVE_ADAPTER__ || { isHome: function () { return true; }, place: function () { return { mode: 'float', bottom: 12 }; } };
  var current = null;
  function update() {
    if (closed()) { if (current) { current.remove(); current = null; } return; }
    if (!A.isHome()) { if (current) { current.remove(); current = null; } return; }
    var spot = A.place();
    if (!spot) return;
    if (!current || !current.isConnected) { current = make(spot.mode === 'inline' ? 'psnInline' : 'psnFloat'); }
    var wantCls = 'portalSaveNote ' + (spot.mode === 'inline' ? 'psnInline' : 'psnFloat');
    if (current.className !== wantCls) current.className = wantCls;
    if (spot.mode === 'inline') {
      if (current.parentNode !== spot.parent || (spot.before ? current.nextSibling !== spot.before : current.nextSibling)) spot.parent.insertBefore(current, spot.before || null);
      current.style.top = current.style.bottom = current.style.left = '';
    } else {
      if (current.parentNode !== document.body) document.body.appendChild(current);
      current.style.bottom = spot.bottom != null ? spot.bottom + 'px' : '';
      if (spot.vcenter != null) { current.style.top = Math.round(spot.vcenter - current.offsetHeight / 2) + 'px'; } else current.style.top = spot.top != null ? spot.top + 'px' : '';
      current.style.left = spot.centerX != null ? Math.round(spot.centerX - current.offsetWidth / 2) + 'px' : '';
      current.style.transform = spot.centerX != null ? 'none' : '';
    }
    current.classList.toggle('psnCompact', !!spot.compact);
    var txt = current.querySelector('.psnTxt'), ico = current.querySelector('.psnIco');
    if (spot.compact) { if (txt.textContent !== TEXT_SHORT) txt.textContent = TEXT_SHORT; ico.style.display = 'none'; }
    else { if (txt.textContent !== TEXT) txt.textContent = TEXT; ico.style.display = ''; }
    if (spot.maxWidth) current.style.maxWidth = spot.maxWidth + 'px'; else current.style.maxWidth = '';
  }
  /* Settings: a persistent line (not dismissible) so the information stays reachable after the Home notice is dismissed. */
  function settings() {
    if (!A.settingsHost) return;
    var host = A.settingsHost(); if (!host) return;
    if (host.querySelector('.psnSettings')) return;
    var d = make('psnSettings'); d.querySelector('.psnX').remove();
    var txt = d.querySelector('.psnTxt'), ico = d.querySelector('.psnIco');
    if (txt.textContent !== TEXT) txt.textContent = TEXT; ico.style.display = '';
    var before = A.settingsBefore ? A.settingsBefore(host) : null;
    host.insertBefore(d, before);
  }
  setInterval(function () { update(); settings(); }, 400); update(); settings();
  window.__portalkitSaveNotice = { update: update, text: TEXT, makeSettings: function () { return make('psnSettings'); } };
})();
