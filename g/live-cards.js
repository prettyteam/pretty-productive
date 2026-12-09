/* Pretty Life live cards (Alexandra, Dec 3 2026: "every single thing that lives in Pretty Life should update automatically").
   Some cards (trip plans, plans that change during the day) live in their own small sealed file, briefing/<id>.live.json.
   Any Claude thread that changes one runs pretty-life-tools/live.py, which re-seals just that file in seconds.
   This script reads it when the page opens, every minute, and whenever she comes back to the page,
   and swaps in the newest version of each card. No full rebuild and no page reload needed.
   window.PL_KEY = {id, s, p} is set by briefing/index.html after she unlocks the page. */
(function () {
  var K = window.PL_KEY; if (!K || !K.id || !K.s || !K.p) return;
  var url = '/briefing/' + K.id + '.live.json', enc = new TextEncoder(), key = null, keySalt = '', last = '', busy = false;
  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function getKey(f) {
    if (key && keySalt === f.salt) return Promise.resolve(key);
    return crypto.subtle.importKey('raw', enc.encode(K.s + ':' + K.p), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(f.salt), iterations: f.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (k) { key = k; keySalt = f.salt; return k; });
  }
  /* Pinterest link (Dec 9 2026): her plain Pinterest link becomes /pinterest/, which previews the new Come Follow Me picture. */
  function fixPin(h) { return String(h).replace(/(https?:\/\/)?(www\.)?pinterest\.com\/taffetasalonandspa\/?(?![\w\/-]|\.\w)/gi, 'https://prettyteam.taffetadesign.com/pinterest/'); }
  function frag(html) { var t = document.createElement('template'); t.innerHTML = fixPin(html).trim(); return t.content; }
  /* A section gets its new insides but stays the same element, so the page's tabs, Back button and tile keep working.
     The h3 groups fold into tap-to-open rows the same way the page's own nav script does it. */
  function refillSection(sec, n) {
    var open = {}; [].forEach.call(sec.querySelectorAll('details.cat'), function (d) { var s = d.querySelector('summary'); if (s && d.open) open[s.firstChild ? s.firstChild.textContent : ''] = 1; });
    var bar = sec.querySelector(':scope > .navbar');
    [].forEach.call(n.attributes, function (at) { if (at.name !== 'class' && at.name !== 'id') sec.setAttribute(at.name, at.value); });
    while (sec.firstChild) sec.removeChild(sec.firstChild);
    if (bar) sec.appendChild(bar);
    while (n.firstChild) sec.appendChild(n.firstChild);
    var cur = null;
    [].slice.call(sec.children).forEach(function (el) {
      if (el.tagName === 'H3') {
        cur = document.createElement('details'); cur.className = 'cat';
        var sm = document.createElement('summary'); sm.textContent = el.textContent; cur.appendChild(sm);
        if (open[el.textContent]) cur.open = true;
        sec.insertBefore(cur, el); el.remove();
      } else if (cur && !el.classList.contains('navbar') && !el.classList.contains('sec-head')) { cur.appendChild(el); }
    });
    [].forEach.call(sec.querySelectorAll('details.cat'), function (d) {
      var c = d.querySelectorAll('.row, tbody tr, .day').length;
      if (c) { var x = document.createElement('span'); x.className = 'cnt'; x.textContent = c; d.querySelector('summary').appendChild(x); }
    });
    var tile = document.querySelector('a.tile[href="#' + sec.id + '"]');
    if (tile) {
      var h = sec.querySelector('h2'), pill = sec.querySelector('.sec-head .pill');
      var t = tile.querySelector('.t'), b = tile.querySelector('.b');
      if (t && h) t.textContent = h.textContent;
      if (b && sec.dataset.blurb != null) b.textContent = sec.dataset.blurb;
      var old = tile.querySelector('.pill'); if (old) old.remove();
      if (pill) tile.appendChild(pill.cloneNode(true));
    }
  }
  function apply(data) {
    var cards = (data && data.cards) || {};
    Object.keys(cards).forEach(function (id) {
      var c = cards[id] || {}, el = document.getElementById(id);
      if (c.gone) { if (el) el.remove(); var tl = document.querySelector('a.tile[href="#' + id + '"]'); if (tl) tl.remove(); return; }
      if (!c.html || (el && el.getAttribute('data-live-at') === String(c.at))) return;
      var n = frag(c.html).firstElementChild; if (!n) return;
      if (el && el.tagName === 'SECTION' && n.tagName === 'SECTION') { refillSection(el, n); el.setAttribute('data-live-at', String(c.at)); return; }
      n.setAttribute('data-live-at', String(c.at));
      if (el) el.replaceWith(n);
      else if (c.after) { var a = document.getElementById(c.after); if (a) a.after(n); }
    });
    document.dispatchEvent(new CustomEvent('pl:live', { detail: { at: data.sealedAt } }));
  }
  function check() {
    if (busy || document.visibilityState === 'hidden') return; busy = true;
    fetch(url + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (t) {
      if (!t || t === last) return; var f = JSON.parse(t);
      return getKey(f).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(f.iv) }, k, b64(f.ct)); })
        .then(function (pt) { last = t; apply(JSON.parse(new TextDecoder().decode(pt))); });
    }).catch(function () {}).then(function () { busy = false; });
  }
  check(); setInterval(check, 60000);
  document.addEventListener('visibilitychange', check); window.addEventListener('focus', check);
})();
