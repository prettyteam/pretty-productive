/**
 * Guest request alerts on staff phones (Alexandra, Nov 13 2026).
 * Each person turns alerts on in her Employee Experience App (My Profile, or the card on Home).
 * When a guest sends the Concierge form:
 *   - the people in CONCIERGE_ALL get every request,
 *   - every other artist gets a ping only when the guest picked her in "Who is taking care of you today?".
 * Uses the same free Firebase project as the Front Desk alerts (DeskPush.gs, FCM_PROJECT).
 * Banners show only the guest's first name and what she asked for.
 */
const TEAM_PUSH_TAB = 'Team phone alerts';
const TEAM_PUSH_HEADERS = ['App ID', 'Name', 'Token', 'Device', 'Added', 'Last sent'];
/* Every request goes to these apps (by App ID, or first name when the App ID differs). */
const CONCIERGE_ALL = ['amanda', 'ashley-b', 'adriana', 'sara', 'alexandra', 'carolyn', 'isabella', 'kat', 'rose'];
/* Team tab groups that are not artists (left off the guest's pick list). */
const NOT_ARTIST = /desk|front|office|admin|manager|owner|assistant|concierge|nanny/i;

function teamPushAll_(slug, name) {
  const s = String(slug || '').toLowerCase(), f = String(name || '').trim().split(/\s+/)[0].toLowerCase();
  return CONCIERGE_ALL.indexOf(s) >= 0 || (f && CONCIERGE_ALL.indexOf(f) >= 0);
}

function teamPushSheet_() {
  const ss = tss_();
  let sh = ss.getSheetByName(TEAM_PUSH_TAB);
  if (!sh) {
    sh = ss.insertSheet(TEAM_PUSH_TAB);
    sh.getRange(1, 1, 1, TEAM_PUSH_HEADERS.length).setValues([TEAM_PUSH_HEADERS]).setFontWeight('bold').setBackground('#121212').setFontColor('#f8f6f0');
    sh.setFrozenRows(1);
    sh.getRange('A:F').setNumberFormat('@');
  }
  return sh;
}

function teamPushRows_() {
  const sh = teamPushSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, TEAM_PUSH_HEADERS.length).getValues()
    .map((r, i) => ({ row: i + 2, slug: String(r[0]), name: String(r[1]), token: String(r[2]) })).filter(t => t.token);
}

/** Team app: save this phone for the signed-in person, or remove it (Turn off). */
function teamPushSave_(d) {
  const me = member_(d.slug, d.t);
  if (!me) return json_({ ok: false, error: 'link' });
  const token = String(d.token || '').trim();
  if (!token || token.length > 600) return json_({ ok: false });
  const sh = teamPushSheet_(), cur = teamPushRows_().find(t => t.token === token);
  if (cur) sh.deleteRow(cur.row);
  if (!d.off) sh.appendRow([me.slug, me.name, token, clean_(d.device, 60), new Date().toISOString(), '']);
  return json_({ ok: true, on: !d.off, all: teamPushAll_(me.slug, me.name) });
}

/** Sends one alert to the phones in toks. Never throws. */
function teamPushSend_(toks, title, body, tab) {
  try {
    if (!toks.length) return 0;
    const url = 'https://fcm.googleapis.com/v1/projects/' + FCM_PROJECT + '/messages:send';
    const headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': FCM_PROJECT };
    const res = UrlFetchApp.fetchAll(toks.map(t => ({ url: url, method: 'post', contentType: 'application/json', headers: headers, muteHttpExceptions: true,
      payload: JSON.stringify({ message: { token: t.token,
        data: { title: String(title).slice(0, 100), body: String(body).slice(0, 180), tab: tab || 'home' },
        webpush: { headers: { Urgency: 'high', TTL: '3600' } } } }) })));
    const sh = teamPushSheet_(), now = new Date().toISOString(), gone = [];
    let sent = 0;
    res.forEach((r, i) => {
      const code = r.getResponseCode(), text = r.getContentText();
      if (code === 200) { sent++; sh.getRange(toks[i].row, 6).setValue(now); }
      else if (code === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(text)) gone.push(toks[i].row);
      else console.warn('Team push failed (' + code + '): ' + text.slice(0, 300));
    });
    gone.sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
    return sent;
  } catch (e) { console.warn(e); return 0; }
}

/** Active artists for the guest's pick list: [{a: App ID, n: first name}], first names made unique with a last initial. */
function conciergeArtistList_() {
  const vals = tvals_(TT.team).filter(r => r[1] && String(r[4]).toLowerCase() !== 'no' && !NOT_ARTIST.test(String(r[2])));
  const first = r => String(r[0]).trim().split(/\s+/)[0];
  const count = {};
  vals.forEach(r => { const f = first(r).toLowerCase(); count[f] = (count[f] || 0) + 1; });
  return vals.map(r => {
    const parts = String(r[0]).trim().split(/\s+/), f = parts[0];
    return { a: String(r[1]), n: count[f.toLowerCase()] > 1 && parts[1] ? f + ' ' + parts[1].charAt(0) + '.' : f };
  }).sort((x, y) => x.n.localeCompare(y.n));
}
function conciergeArtists_() {
  const c = CacheService.getScriptCache(), hit = c.get('concierge-artists');
  if (hit) return { ok: true, artists: JSON.parse(hit) };
  const list = conciergeArtistList_();
  c.put('concierge-artists', JSON.stringify(list), 600);
  return { ok: true, artists: list };
}

/** Concierge form came in: note the artist on the row, then ping the right phones. Never throws. */
function teamPushConcierge_(d, name, items) {
  try {
    const artist = clean_(d.artist, 60), list = artist ? conciergeArtistList_() : [];
    const pick = list.find(x => x.a === artist);
    const sh = tab_(TABS.concierge), col = TABS.concierge.headers.length + 1;
    if (sh.getRange(1, col).getValue() !== 'Artist') sh.getRange(1, col).setValue('Artist').setFontWeight('bold').setBackground('#423327').setFontColor('#f2f1ec');
    if (pick) sh.getRange(sh.getLastRow(), col).setValue(pick.n);
    const toks = teamPushRows_().filter(t => teamPushAll_(t.slug, t.name) || (pick && t.slug === pick.a));
    const title = pick ? 'Request from ' + pick.n + '’s guest' : 'New guest request';
    return teamPushSend_(toks, title, deskFirst_(name) + ' · ' + String(items).slice(0, 110));
  } catch (e) { console.warn(e); return 0; }
}

/** Editor check: who has alerts on right now. */
function listTeamPush() {
  teamPushRows_().forEach(t => Logger.log(t.name + ' (' + t.slug + ') · ' + (teamPushAll_(t.slug, t.name) ? 'every request' : 'her own guests')));
}

/** The Pretty Report / Pretty Life: who has guest alerts on. [{n: name, a: App ID, on: phones, all: true|false}] */
function teamPushStatus_() {
  try {
    const rows = teamPushRows_();
    return tvals_(TT.team).filter(r => r[1] && String(r[4]).toLowerCase() !== 'no')
      .map(r => ({ n: String(r[0]), a: String(r[1]), on: rows.filter(t => t.slug === String(r[1])).length, all: teamPushAll_(r[1], r[0]) }))
      .sort((x, y) => (y.all - x.all) || x.n.localeCompare(y.n));
  } catch (e) { console.warn(e); return []; }
}

/** Team app Home: today's guest requests (every request for CONCIERGE_ALL, her own guests for everyone else). Never throws. */
function teamPushReqs_(me) {
  try {
    const sh = tab_(TABS.concierge), n = sh.getLastRow(), col = TABS.concierge.headers.length + 1;
    if (n < 2) return [];
    const k = Math.min(n - 1, 150), vals = sh.getRange(n - k + 1, 1, k, col).getValues();
    const all = teamPushAll_(me.slug, me.name), mine = (conciergeArtistList_().find(x => x.a === me.slug) || {}).n;
    const today = day_(new Date());
    return vals.filter(r => r[0] instanceof Date && day_(r[0]) === today && (all || (mine && String(r[col - 1]) === mine)))
      .map(r => ({ at: r[0].getTime(), name: deskFirst_(r[1]), items: [r[2], r[3], r[4]].filter(String).join(', '), note: String(r[5] || ''),
        status: String(r[6] || 'New'), artist: String(r[col - 1] || '') })).reverse();
  } catch (e) { console.warn(e); return []; }
}

/* ---------------------------------------------------------------------------------------------
 * New product alerts (Alexandra, Nov 29 2026: "if I add new products the team gets updated").
 * Standing rule: every time new retail is added, the whole team gets a phone ping AND an email
 * pointing them to PK Knowledge. No preview, no OK needed.
 * Source: pk.newProducts in the public tools/team.json of the Employee Experience App:
 *   [{ id: 'bb-2026-11-29', brand: 'Brazilian Blowout', added: '2026-11-29', items: [{ n: 'Frizz Shield', p: '$45' }], note: '...' }]
 * Each id is announced once (Script Property PK_NEW_SENT). Only items added in the last 14 days are sent.
 * Runs every 30 minutes (trigger made by pkNewEnsure_), or right away from ?pknew=1. Never shows sales totals.
 * ------------------------------------------------------------------------------------------- */
const PK_NEW_URL = 'https://prettyteam.taffetadesign.com/tools/team.json';
const PK_NEW_APP = 'https://prettyteam.taffetadesign.com/';

function pkNewEnsure_() {
  try {
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('PK_NEW_ON')) return;
    if (!ScriptApp.getProjectTriggers().some(tr => tr.getHandlerFunction() === 'pkNewCheck'))
      ScriptApp.newTrigger('pkNewCheck').timeBased().everyMinutes(30).create();
    props.setProperty('PK_NEW_ON', String(Date.now()));
  } catch (e) { console.warn(e); }
}

/** Trigger + ?pknew=1: announce any new products not sent yet. Returns what it did. Never throws. */
function pkNewCheck() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    const res = UrlFetchApp.fetch(PK_NEW_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return { ok: false, error: 'fetch ' + res.getResponseCode() };
    const pk = (JSON.parse(res.getContentText()) || {}).pk || {};
    const props = PropertiesService.getScriptProperties();
    let sent = [];
    try { sent = JSON.parse(props.getProperty('PK_NEW_SENT') || '[]'); } catch (e) { sent = []; }
    const cutoff = Date.now() - 14 * 864e5;
    const fresh = (pk.newProducts || []).filter(x => x && x.id && (x.items || []).length && sent.indexOf(x.id) < 0 &&
      (!x.added || new Date(x.added + 'T12:00:00').getTime() >= cutoff));
    if (!fresh.length) return { ok: true, sent: 0 };
    sent = sent.concat(fresh.map(x => x.id)).slice(-300);
    props.setProperty('PK_NEW_SENT', JSON.stringify(sent));   // mark first, so a slow send is never sent twice
    const out = fresh.map(x => ({ id: x.id, phones: pkNewPing_(x), emails: pkNewEmail_(x), members: poNewDraft_(x) }));
    return { ok: true, sent: out.length, out: out };
  } catch (e) { console.warn(e); return { ok: false, error: String(e).slice(0, 200) }; }
  finally { lock.releaseLock(); }
}

function pkNewNames_(x) { return (x.items || []).map(i => String(i.n || '').trim()).filter(String); }

/** Phone ping to every team phone with alerts on. */
function pkNewPing_(x) {
  const names = pkNewNames_(x);
  const title = 'New products: ' + String(x.brand || 'Taffeta');
  const body = names.join(', ') + '. Open PK Knowledge in your app to learn them.';
  return teamPushSend_(teamPushRows_(), title, body, 'pk');
}

/** Each person's own app link, "id.secret" by App ID (Script Property PK_LINKS, set from The Pretty Report keys with
 *  ?admin=KEY&pklinks=<json>). Lets the email button open her own app on PK Knowledge, even from the Mail app. */
function pkLinks_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PK_LINKS') || '{}'); } catch (e) { return {}; } }
function pkLinksSet_(p) {
  let m = {};
  try { m = JSON.parse(p.pklinks); } catch (e) { return { ok: false, error: 'json' }; }
  const out = {};
  Object.keys(m).forEach(k => { const v = String(m[k] || ''); if (/^[a-z0-9-]{1,40}$/.test(k) && /^[A-Za-z0-9_-]{4,40}\.[A-Za-z0-9_-]{8,60}$/.test(v)) out[k] = v; });
  PropertiesService.getScriptProperties().setProperty('PK_LINKS', JSON.stringify(out));
  return { ok: true, saved: Object.keys(out).length };
}
function pkAppUrl_(slug) {
  const v = pkLinks_()[String(slug || '')];
  return PK_NEW_APP + '?tab=pk' + (v ? '#s.' + v : '');
}

/** Email to every active team member with an email on her My info page. One email each, so her button opens her own app.
 *  info@ gets Alexandra's copy (her own link). Never sales totals. */
function pkNewEmail_(x) {
  try {
    const team = {};
    tvals_(TT.team).filter(r => r[1] && String(r[4]).toLowerCase() !== 'no').forEach(r => { team[String(r[1])] = String(r[0]); });
    const seen = {}, list = [{ to: OWNER_EMAIL, slug: 'alexandra' }];
    seen[OWNER_EMAIL] = true;
    tvals_(TT.info).forEach(r => {
      const em = String(r[6] || '').trim().toLowerCase(), slug = String(r[1]);
      if (team[slug] && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) && !seen[em]) { seen[em] = true; list.push({ to: em, slug: slug }); }
    });
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const brand = String(x.brand || 'Taffeta'), items = x.items || [];
    let sent = 0;
    list.forEach(l => {
      const url = pkAppUrl_(l.slug);
      const text = 'Hi team!\n\nWe just added new ' + brand + ' products:\n' +
        items.map(i => '- ' + i.n + (i.p ? ' (' + i.p + ')' : '')).join('\n') +
        (x.note ? '\n\n' + x.note : '') +
        '\n\nOpen your Taffeta app and tap Salon & Spa > PK Knowledge to learn them, so you can tell your guests about them.\n\n' + url + '\n\nTaffeta';
      const html = '<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:24px;background:#f8f6f0;color:#121212">' +
        '<p style="letter-spacing:.16em;font-size:12px;text-transform:uppercase;color:#5f5b55;margin:0 0 8px">New products</p>' +
        '<h2 style="font-weight:400;margin:0 0 14px">New ' + esc(brand) + ' Products</h2>' +
        '<p style="margin:0 0 10px">Hi team! We just added these:</p><ul style="padding-left:20px;margin:0 0 14px">' +
        items.map(i => '<li style="margin:4px 0">' + esc(i.n) + (i.p ? ' <span style="color:#5f5b55">' + esc(i.p) + '</span>' : '') + '</li>').join('') + '</ul>' +
        (x.note ? '<p style="margin:0 0 14px">' + esc(x.note) + '</p>' : '') +
        '<p style="margin:0 0 18px">Tap the button to open <b>PK Knowledge</b> in your app and learn them, so you can tell your guests about them.</p>' +
        '<p style="margin:0"><a href="' + esc(url) + '" style="display:inline-block;background:#121212;color:#f8f6f0;text-decoration:none;padding:10px 18px;border-radius:999px">Open My App</a></p></div>';
      try { MailApp.sendEmail({ to: l.to, subject: 'New Products To Learn: ' + brand, body: text, htmlBody: html, name: 'Taffeta' }); sent++; } catch (e) { console.warn(e); }
    });
    return sent - 1;   // team emails (info@ copy not counted)
  } catch (e) { console.warn(e); return 0; }
}


/* -------------------------------------------------------------------------------------------
 * Pretty Obsessed "It's On Its Way" (Alexandra, Nov 30 2026): every time new products are added, members hear first
 * and get first dibs on free samples. Same source as the team alert above (pk.newProducts).
 * Nothing goes to members from here: Alexandra gets a ready-to-approve members-only email + text draft
 * (to OWNER_EMAIL and PO_DRAFT_TO), and it goes into Marketing Proofs / the week's member email only after her OK.
 * Rules: "Members Only" line, first name merge tag, one idea, one perk line, one button, "With love, Alexandra";
 * text starts "Pretty Obsessed:", no emojis, one link, under 160 characters, matching picture attached in Textedly.
 * ------------------------------------------------------------------------------------------- */
const PO_DRAFT_TO = 'alexandraleejenkins@gmail.com';
const PO_BOOK_URL = 'https://ppweb.prosoinc.com/?ac=16288';

function poNewCopy_(x) {
  const brand = String(x.brand || 'Taffeta'), names = pkNewNames_(x);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : (names[0] || 'new goodies');
  const subject = 'Members First: New ' + brand + ' Is On Its Way';
  const email = 'MEMBERS ONLY\n\nHi {first name},\n\nYou get to hear this first. New ' + brand + ' is on its way to the salon: ' + list + '.\n\n' +
    'We are saving free samples for our Pretty Obsessed members. Just ask for yours at your next visit. First come, first served.\n\n' +
    'Love it? Members get 15% off this new product for its first month with us. And you always get 10% off everything else.\n\n[Button: Book My Next Visit] ' + PO_BOOK_URL + '\n\nWith love,\nAlexandra';
  let text = 'Pretty Obsessed: New ' + brand + ' is on its way! Members get first free samples + 15% off it the first month: ' + PO_BOOK_URL;
  if (text.length > 160) text = 'Pretty Obsessed: New ' + brand + ' is coming! Members: free sample + 15% off: ' + PO_BOOK_URL;
  return { subject: subject, email: email, text: text };
}

/** Emails Alexandra the members-only draft for one batch of new products. Returns 1 when sent. Never throws. */
function poNewDraft_(x) {
  try {
    const c = poNewCopy_(x);
    const body = 'New products were just added, so here is your Pretty Obsessed "It\'s On Its Way" draft.\n' +
      'Nothing has been sent to members. Reply OK (or tell Claude in Pretty Life) and it goes into Marketing Proofs and this week\'s member email and text.\n\n' +
      '--- EMAIL ---\nSubject: ' + c.subject + '\n\n' + c.email + '\n\n--- TEXT (' + c.text.length + ' characters, add the product picture) ---\n' + c.text;
    MailApp.sendEmail({ to: OWNER_EMAIL + ',' + PO_DRAFT_TO, subject: 'For your OK: Pretty Obsessed "On Its Way" (' + String(x.brand || 'new products') + ')', body: body, name: 'Taffeta' });
    return 1;
  } catch (e) { console.warn(e); return 0; }
}


/* -------------------------------------------------------------------------------------------
 * Team announcement (Alexandra, Dec 1 2026): new service or price news for the whole team.
 * ?admin=KEY&annpush=1&title=...&msg=... adds the message to the Announcements tab (shows on every app's Home)
 * and sends one alert to every phone with alerts on. Only Alexandra's OK'd wording goes here.
 * ------------------------------------------------------------------------------------------- */
function annPush_(p) {
  const msg = clean_(p.msg, 400), title = clean_(p.title || 'Taffeta Team', 100);
  if (!msg) return { ok: false, error: 'msg' };
  ttab_(TT.ann).appendRow([new Date(), msg, clean_(p.from || 'Alexandra', 60)]);
  const phones = teamPushSend_(teamPushRows_(), title, msg, 'home');
  return { ok: true, phones: phones };
}
