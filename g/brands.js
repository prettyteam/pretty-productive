/* Brand box in Pretty Life (Alexandra, Dec 28 2026: "when i think of a brand i can submit it easily on my pretty life at the
   top and then claude can send a request to the brand").
   The live card #brands (pretty-life-tools/brands/bake_brands.py) holds the brand list and an empty .bx-form box.
   This script draws the box. Adds go to the desk script (type 'brands', Brands.js). Claude's Pretty Life runs pick them up,
   and the brand then moves into the list below. window.PL_BRANDS = {a: desk script url, k: key} is set in briefing.html. */
(function () {
  var C = window.PL_BRANDS || {}, S = { brand: '', note: '', use: '', busy: false, msg: '', bad: false }, items = [], open = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function box() { return document.querySelector('#brands .bx-form'); }
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function post(o) {
    o.type = 'brands'; o.key = C.k;
    return fetch(C.a, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'Could not save'); return j; });
  }
  function onList(name) {
    var hit = null, k = norm(name); if (!k) return null;
    [].forEach.call(document.querySelectorAll('#brands [data-brand]'), function (e) { if (!hit && norm(e.dataset.brand) === k) hit = e; });
    return hit;
  }
  function chip(v, t) { return '<button type="button" class="bx-ch" data-use="' + v + '" aria-pressed="' + (S.use === v) + '">' + t + '</button>'; }
  function draw() {
    var b = box(); if (!b) return;
    b.innerHTML = '<label for="bx-name">Think of a brand? Type it here.</label>' +
      '<input id="bx-name" type="text" maxlength="80" autocomplete="off" placeholder="Brand name" value="' + esc(S.brand) + '">' +
      '<div class="bx-chs" role="group" aria-label="Do you use it?">' + chip('use', 'I Use It') + chip('try', 'I Want To Try It') + '</div>' +
      '<input id="bx-note" type="text" maxlength="400" autocomplete="off" aria-label="Website or note (optional)" placeholder="Website or note (optional)" value="' + esc(S.note) + '">' +
      '<button type="button" class="bx-go"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Saving…' : 'Add This Brand') + '</button>' +
      '<p class="bx-msg' + (S.bad ? ' bad' : '') + '" role="status">' + esc(S.msg) + '</p>' +
      (items.length ? '<div class="bx-new"><p class="bx-h">Just Added</p>' + items.map(function (i) {
        return '<div class="bx-i"><div><b>' + esc(i.brand) + '</b><span>' + (i.status === 'New' ? 'Saved. Claude works on it next.' : 'Claude is working on it.') + '</span></div>' +
          (i.status === 'New' ? '<button type="button" data-rm="' + esc(i.id) + '" aria-label="Take back ' + esc(i.brand) + '">Undo</button>' : '') + '</div>';
      }).join('') + '</div>' : '');
    b.setAttribute('data-done', '1');
  }
  function say(t, bad) { S.msg = t; S.bad = !!bad; }
  function add() {
    if (S.busy) return;
    S.brand = S.brand.trim();
    if (!S.brand) { say('Type a brand name first.', 1); draw(); return; }
    var hit = onList(S.brand);
    if (hit) { say(hit.dataset.brand + ' is already on your list, under ' + hit.dataset.group + '.', 1); draw(); return; }
    if (!S.use) { say('Tap one: I Use It, or I Want To Try It.', 1); draw(); return; }
    S.busy = true; say(''); draw();
    post({ op: 'add', brand: S.brand, use: S.use, note: S.note }).then(function (j) {
      if (!items.some(function (i) { return i.id === j.item.id; })) items.unshift(j.item);
      S.brand = S.note = S.use = ''; say(j.item.brand + ' is saved.');
    }).catch(function (e) { say(e instanceof TypeError ? 'That did not save. Check your internet and tap Add again.' : 'That did not save: ' + e.message, 1); })
      .then(function () { S.busy = false; draw(); });
  }
  function remember() { [].forEach.call(document.querySelectorAll('#brands details[data-d]'), function (d) { if (open[d.dataset.d]) d.open = true; }); }
  function load() {
    draw(); remember(); if (!C.a || !C.k) return;
    post({ op: 'list' }).then(function (j) { items = (j.items || []).sort(function (a, b) { return b.at - a.at; }); draw(); }).catch(function () {});
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'bx-name') S.brand = e.target.value; if (e.target.id === 'bx-note') S.note = e.target.value; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.target.id === 'bx-name' || e.target.id === 'bx-note')) { e.preventDefault(); add(); } });
  document.addEventListener('toggle', function (e) { var d = e.target; if (d.matches && d.matches('#brands details[data-d]')) { if (d.isConnected) open[d.dataset.d] = d.open; } }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#brands .bx-form button'); if (!t) return;
    if (t.dataset.use) { S.use = t.dataset.use; say(''); draw(); }
    else if (t.dataset.rm) {
      t.disabled = true;
      post({ op: 'remove', id: t.dataset.rm }).then(function () { items = items.filter(function (i) { return i.id !== t.dataset.rm; }); say('Taken back.'); })
        .catch(function (err) { say('Could not take it back: ' + err.message, 1); }).then(draw);
    } else add();
  });
  /* a newer copy of the card swaps in without a page reload: draw the box again and keep what she typed */
  document.addEventListener('pl:live', function () { var b = box(); if (b && !b.getAttribute('data-done')) load(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
