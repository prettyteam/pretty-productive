/* Hi Pretty Merch in Pretty Life (Alexandra, Dec 3 2026: "a section on my Pretty Life that can mimic the way we have inventory
   lists and counts set up for the salon, but for all of the Hi Pretty merchandise"). Works like the salon Full Color List.
   - The live card section#merch (pretty-life-tools/merch/bake_merch.py) carries the Shopify stock as JSON in .mroot[data-j].
     The Hi Pretty Shopify stock is the one real count (her yes, Dec 3), so an online sale lowers it by itself.
   - Tap a style to see its sizes; tap a size to change In stock or Keep, then Save. Saves go to the desk script (type 'merch',
     Merch.js). Saved counts show here right away; Claude's hourly run sets them in Shopify and rebuilds the card.
   - To Order = Keep minus In stock for every size with a Keep. Keep is set as she goes (her answer, Dec 3).
   window.PL_MERCH = {a: desk script url, k: key} is set in briefing.html (MERCH SCRIPT block). */
(function () {
  var C = window.PL_MERCH || {}, D = [], keep = {}, pend = {}, openS = {}, showAll = {}, edit = null, msg = null, view = 'all', busy = false;
  var GROUPS = ['Clothing', 'Hats', 'Makeup & Brows'];
  var css = '#merch .mtabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '#merch .mtab{font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;padding:12px 8px;border:1px solid var(--ink);background:var(--paper);color:var(--ink);cursor:pointer;min-height:48px}' +
    '#merch .mtab b{display:block;font:500 24px/1.1 var(--display);letter-spacing:0;text-transform:none}' +
    '#merch .mtab[aria-pressed=true]{background:var(--ink);color:var(--bg)}' +
    '#merch .mnote{font-size:13px;color:var(--muted);text-align:center;margin:0 0 8px}' +
    '#merch .mst{border-bottom:1px solid var(--line)}#merch .mst:last-child{border-bottom:0}' +
    '#merch .msb{all:unset;box-sizing:border-box;width:100%;display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;cursor:pointer;text-align:left}' +
    '#merch .msb img,#merch .msb .ph{width:48px;height:48px;object-fit:cover;background:var(--blush)}' +
    '#merch .msb .nm{font-weight:500;line-height:1.3}#merch .msb .dt{font-size:14px;color:var(--muted)}' +
    '#merch .mnum{font:500 22px/1 var(--display);white-space:nowrap;text-align:right}#merch .mnum small{display:block;font:12px var(--body);color:var(--muted)}' +
    '#merch table{width:100%;border-collapse:collapse;font-size:14px;margin:0 0 12px}' +
    '#merch th{font-weight:500;font-size:11px;white-space:nowrap;letter-spacing:.04em;color:var(--muted);text-align:right;padding:6px;border-bottom:1px solid var(--line)}' +
    '#merch th:first-child,#merch td:first-child{text-align:left}' +
    '#merch td{padding:10px 6px;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}' +
    '#merch tr.msz{cursor:pointer}#merch .z{color:var(--blush-ink)}#merch .ord{color:var(--warn);font-weight:500}' +
    '#merch .med td{background:var(--blush);text-align:left}' +
    '#merch .medg{display:grid;grid-template-columns:repeat(auto-fit,minmax(12em,1fr));gap:10px 18px;align-items:center}' +
    '#merch .mstep{display:flex;align-items:center;gap:8px}#merch .mstep span{flex:1}' +
    '#merch .mstep button,#merch .mgb{font:inherit;min-width:44px;min-height:44px;border:1px solid var(--ink);background:var(--paper);color:var(--ink);cursor:pointer;font-size:18px}' +
    '#merch .mstep output{font:500 22px var(--display);min-width:2ch;text-align:center}' +
    '#merch .mgb{font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:0 16px}#merch .mgb.dark{background:var(--ink);color:var(--bg)}' +
    '#merch .mbtns{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;grid-column:1/-1}' +
    '#merch .msaved{font-size:13px;color:var(--ok)}#merch .merr{font-size:13px;color:var(--warn)}' +
    '#merch .mmore{all:unset;cursor:pointer;font-size:13px;color:var(--blush-ink);text-decoration:underline;display:block;margin:0 0 12px}' +
    '#merch .mtot{border:1px solid var(--ink);background:var(--paper);text-align:center;padding:16px}#merch .mtot b{font:500 32px/1.1 var(--display);display:block}' +
    '#merch .mempty{text-align:center;color:var(--muted);font-size:15px;padding:18px;border:1px dashed var(--line)}' +
    '#merch .mol .r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);align-items:center}' +
    '#merch .mol .r:last-child{border-bottom:0}#merch .mol .nm{font-weight:500}#merch .mol .dt{font-size:14px;color:var(--muted)}' +
    '@media(max-width:600px){#merch table{font-size:13px}#merch th,#merch td{padding:8px 4px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function root() { return document.querySelector('#merch .mroot'); }
  function n(v) { return pend[v.id] ? pend[v.id].n : Math.max(0, v.n); }
  function kp(v) { return keep[v.id] == null ? null : keep[v.id]; }
  function toOrd(v) { return kp(v) == null ? 0 : Math.max(0, kp(v) - n(v)); }
  function stock(p) { return p.v.reduce(function (a, v) { return a + n(v); }, 0); }
  function money(x) { return '$' + Math.round(+x); }
  function sizes(p) { return p.v.filter(function (v) { return n(v) > 0 || kp(v) != null || showAll[p.id]; }); }
  function sizeRows(p) {
    var rs = sizes(p).map(function (v) {
      var r = '<tr class="msz" data-v="' + esc(v.id) + '"><td>' + esc(v.t) + (pend[v.id] ? ' <span class="msaved">· saved</span>' : '') + '</td><td class="' + (n(v) ? '' : 'z') + '">' + n(v) + '</td><td>' + (kp(v) == null ? '–' : kp(v)) + '</td><td class="' + (toOrd(v) ? 'ord' : '') + '">' + (toOrd(v) || '–') + '</td></tr>';
      if (edit && edit.id === v.id) r += '<tr class="med"><td colspan="4"><div class="medg">' +
        '<div class="mstep"><span>In stock</span><button type="button" data-a="n-" aria-label="One less">−</button><output>' + edit.n + '</output><button type="button" data-a="n+" aria-label="One more">+</button></div>' +
        '<div class="mstep"><span>Keep</span><button type="button" data-a="k-" aria-label="Keep one less">−</button><output>' + (edit.k == null ? '–' : edit.k) + '</output><button type="button" data-a="k+" aria-label="Keep one more">+</button></div>' +
        '<div class="mbtns"><button type="button" class="mgb" data-a="x">Cancel</button><button type="button" class="mgb dark" data-a="s">' + (busy ? 'Saving…' : 'Save') + '</button></div></div></td></tr>';
      if (msg && msg.id === v.id) r += '<tr><td colspan="4" class="' + (msg.bad ? 'merr' : 'msaved') + '">' + esc(msg.t) + '</td></tr>';
      return r;
    }).join('');
    var hid = p.v.length - sizes(p).length, anyOut = p.v.some(function (v) { return n(v) === 0; });
    return '<table><thead><tr><th>Size</th><th>In stock</th><th>Keep</th><th>To order</th></tr></thead><tbody>' + rs + '</tbody></table>' +
      (hid > 0 ? '<button type="button" class="mmore" data-more="' + esc(p.id) + '">Show ' + hid + ' sold-out size' + (hid > 1 ? 's' : '') + '</button>' :
        (showAll[p.id] && anyOut ? '<button type="button" class="mmore" data-more="' + esc(p.id) + '">Hide sold-out sizes</button>' : ''));
  }
  function styleRow(p) {
    var o = p.v.reduce(function (a, v) { return a + toOrd(v); }, 0);
    var pr = p.v.map(function (v) { return money(v.p); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' / ');
    return '<div class="mst"><button type="button" class="msb" data-s="' + esc(p.id) + '" aria-expanded="' + !!openS[p.id] + '">' +
      (p.img ? '<img alt="" loading="lazy" src="' + esc(p.img) + '">' : '<span class="ph"></span>') +
      '<span><span class="nm">' + esc(p.t) + '</span><br><span class="dt">' + esc(pr) + (o ? ' · <span class="ord">order ' + o + '</span>' : '') + '</span></span>' +
      '<span class="mnum">' + stock(p) + '<small>in stock</small></span></button>' + (openS[p.id] ? sizeRows(p) : '') + '</div>';
  }
  function render() {
    var r = root(); if (!r) return;
    var open = {}; [].forEach.call(r.querySelectorAll('details[data-g]'), function (d) { open[d.dataset.g] = d.open; });
    var units = 0, ord = 0, rows = [];
    D.forEach(function (p) { units += stock(p); p.v.forEach(function (v) { if (toOrd(v)) { ord += toOrd(v); rows.push([p, v]); } }); });
    var h = '<div class="mtabs"><button type="button" class="mtab" data-view="all" aria-pressed="' + (view === 'all') + '"><b>' + units + '</b>Everything</button>' +
      '<button type="button" class="mtab" data-view="ord" aria-pressed="' + (view === 'ord') + '"><b>' + ord + '</b>To Order</button></div>';
    if (view === 'all') {
      h += GROUPS.map(function (g, i) {
        var ps = D.filter(function (p) { return p.g === g && stock(p) > 0; }); if (!ps.length) return '';
        var u = ps.reduce(function (a, p) { return a + stock(p); }, 0), isOpen = open[g] == null ? i === 0 : open[g];
        return '<details class="cat" data-g="' + esc(g) + '"' + (isOpen ? ' open' : '') + '><summary>' + esc(g) + '<span class="cnt">' + u + '</span></summary><div>' +
          (g === 'Makeup & Brows' ? '<p class="mnote">Many of these show 10, an old starting number. Tap a size to fix it when you count.</p>' : '') + ps.map(styleRow).join('') + '</div></details>';
      }).join('');
      var out = D.filter(function (p) { return stock(p) === 0; });
      if (out.length) h += '<details class="cat" data-g="out"' + (open.out ? ' open' : '') + '><summary>Sold Out Online<span class="cnt">' + out.length + '</span></summary><div><p class="mnote">Still listed on the shop with 0 left. Tap one to set a count or a Keep.</p>' + out.map(styleRow).join('') + '</div></details>';
    } else {
      h += rows.length ? '<div class="mtot"><b>' + ord + '</b>pieces to order (' + rows.length + ' item' + (rows.length > 1 ? 's' : '') + ')</div><div class="mol">' +
        rows.map(function (x) { var p = x[0], v = x[1]; return '<div class="r"><div><div class="nm">' + esc(p.t) + '</div><div class="dt">' + esc(v.t) + ' · ' + n(v) + ' in stock, keep ' + kp(v) + '</div></div><span class="pill warn">Order ' + toOrd(v) + '</span></div>'; }).join('') + '</div>'
        : '<div class="mempty">Nothing to order yet. Tap any size in Everything and set a Keep number. When the count drops below it, the size shows up here with how many to order.</div>';
    }
    r.innerHTML = h;
    var pill = document.querySelector('#merch .sec-head .pill'); if (pill) pill.textContent = ord ? ord + ' To Order' : units + ' Pieces';
  }
  function post(o) {
    o.type = 'merch'; o.key = C.k;
    return fetch(C.a, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'Could not save'); return j; });
  }
  function load() {
    var r = root(); if (!r) return; r.setAttribute('data-done', '1');
    try { var j = JSON.parse(r.getAttribute('data-j') || '[]'); if (j.length) D = j; } catch (e) {}
    render();
    if (!C.a || !C.k) return;
    post({ op: 'list' }).then(function (j) {
      keep = j.keep || {}; pend = {};
      var asof = +(r.getAttribute('data-asof') || 0);
      Object.keys(j.pending || {}).forEach(function (id) { if (j.pending[id].at > asof) pend[id] = j.pending[id]; });
      render();
    }).catch(function () {});
  }
  function find(id) { for (var i = 0; i < D.length; i++) for (var k = 0; k < D[i].v.length; k++) if (D[i].v[k].id === id) return [D[i], D[i].v[k]]; }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#merch [data-s],#merch [data-more],#merch tr.msz,#merch [data-a],#merch [data-view]'); if (!t) return;
    if (t.dataset.view) view = t.dataset.view;
    else if (t.dataset.s) { openS[t.dataset.s] = !openS[t.dataset.s]; edit = null; msg = null; }
    else if (t.dataset.more) showAll[t.dataset.more] = !showAll[t.dataset.more];
    else if (t.matches('tr.msz')) { var f = find(t.dataset.v); edit = edit && edit.id === f[1].id ? null : { id: f[1].id, n: n(f[1]), k: kp(f[1]) }; msg = null; }
    else if (t.dataset.a && edit) {
      var a = t.dataset.a;
      if (a === 'n-') edit.n = Math.max(0, edit.n - 1); if (a === 'n+') edit.n++;
      if (a === 'k-') edit.k = edit.k == null || edit.k <= 0 ? null : edit.k - 1; if (a === 'k+') edit.k = (edit.k == null ? 0 : edit.k) + 1;
      if (a === 'x') edit = null;
      if (a === 's' && !busy) {
        var fv = find(edit.id), p = fv[0], v = fv[1], o = { op: 'save', vid: v.id, item: p.t, size: v.t }, e2 = edit;
        if (e2.n !== n(v)) o.n = e2.n; if (e2.k !== kp(v)) o.k = e2.k == null ? '' : e2.k;
        if (o.n === undefined && o.k === undefined) { edit = null; render(); return; }
        busy = true; render();
        post(o).then(function (j) {
          if (o.n !== undefined) pend[v.id] = { n: o.n, at: j.at };
          if (o.k !== undefined) { if (o.k === '') delete keep[v.id]; else keep[v.id] = o.k; }
          msg = { id: v.id, t: o.n !== undefined ? 'Saved. The Hi Pretty shop gets this count within the hour.' : 'Keep saved.' }; edit = null;
        }).catch(function (err) { msg = { id: v.id, bad: 1, t: 'Not saved: ' + err.message + '. Try again.' }; })
          .then(function () { busy = false; render(); });
        return;
      }
    }
    render();
  });
  document.addEventListener('pl:live', function () { if (root() && !root().getAttribute('data-done')) { root().setAttribute('data-done', '1'); load(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
  setInterval(function () { var r = root(); if (r && !r.getAttribute('data-done')) { r.setAttribute('data-done', '1'); load(); } }, 5000);
})();
