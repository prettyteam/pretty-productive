// Pretty Productive site publisher.
// Encrypts today's data into d/<id>.json, one file per stylist plus one for The Pretty Report.
// Each file opens only with that person's private link secret + PIN. No secrets are written to the repo.
//
// Usage:
//   node tools/publish.mjs --data data.json --keys keys.json --base https://prettyteam.taffetadesign.com/ [--access access.json]
//   access.json (kept OUTSIDE the repo): {desk, form, logins:[{label,user,pw}]}. It is sealed into The Pretty Report only.
//
// data.json: { daily: {...}, pages: [ {slug,name,...}, ... ], week: {...} }   (same shapes as The Pretty Report's database)
// keys.json: { leadership: {id, secret, pin}, stylists: { <slug>: {id, secret, pin} } }   (kept OUTSIDE the repo)
// Stylists missing from keys.json get new keys; keys.json is rewritten and the new links are printed.
import { webcrypto as crypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createHmac } from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'd');
const base = (args.base || 'https://prettyteam.taffetadesign.com/').replace(/\/?$/, '/');
const ITER = 150000;
const enc = new TextEncoder();
const b64 = (u) => Buffer.from(u).toString('base64');
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const b64url = (u) => Buffer.from(u).toString('base64url');
const pinOf = (len) => { let s = ''; const r = rand(len * 2); for (let i = 0; i < len; i++) s += String(r[i] % 10); return s; };

async function seal(obj, secret, pin) {
  const salt = rand(16), iv = rand(12);
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(secret + ':' + pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
  // verify round-trip before writing
  const back = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)));
  if (JSON.stringify(back) !== JSON.stringify(obj)) throw new Error('round-trip mismatch');
  return { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
async function unseal(o, secret, pin) {
  const bk = await crypto.subtle.importKey('raw', enc.encode(secret + ':' + pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: Buffer.from(o.salt, 'base64'), iterations: o.iter, hash: 'SHA-256' }, bk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(o.iv, 'base64') }, key, Buffer.from(o.ct, 'base64'))));
}
const newKey = (pinLen) => ({ id: b64url(rand(9)), secret: b64url(rand(18)), pin: pinOf(pinLen) });
const linkFor = (kind, k) => `${base}#${kind}.${k.id}.${k.secret}`;


// Encrypted documents (handbook, desk guide). PDFs are encrypted once with a per-set key; the key travels only inside
// the sealed page data of people who may read it. Source PDFs live outside the repo (--docs <dir>).
import { createHash } from 'node:crypto';
async function sealBytes(bytes, keyB64) {
  const iv = rand(12);
  const key = await crypto.subtle.importKey('raw', Buffer.from(keyB64, 'base64'), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const back = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
  if (Buffer.compare(Buffer.from(back), Buffer.from(bytes)) !== 0) throw new Error('doc round-trip mismatch');
  const out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return out;
}

const data = JSON.parse(fs.readFileSync(args.data, 'utf8'));
const keys = fs.existsSync(args.keys) ? JSON.parse(fs.readFileSync(args.keys, 'utf8')) : {};
keys.stylists ||= {};
const created = [];
// Team Hub (time clock): each person's app link carries a signed token the Apps Script checks.
keys.team ||= { secret: b64url(rand(24)), admin: b64url(rand(18)) };
const teamSign = (slug) => createHmac('sha256', keys.team.secret).update(String(slug)).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 22);
keys.docs ||= {};
if (args.docs) {
  // <dir>/docs.json: { hb:{name, files:["hb"]}, fg:{name, tabs:[[file,label],...]} }; PDFs are <dir>/<file>.pdf
  const cfg = JSON.parse(fs.readFileSync(path.join(args.docs, 'docs.json'), 'utf8'));
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  for (const [set, c] of Object.entries(cfg)) {
    keys.docs[set] ||= { key: Buffer.from(rand(32)).toString('base64'), sha: {} };
    keys.docs[set].name = c.name; keys.docs[set].tabs = c.tabs || null;
    const files = c.tabs ? c.tabs.map((t) => t[0]) : c.files;
    for (const f of files) {
      const bytes = fs.readFileSync(path.join(args.docs, f + '.pdf'));
      const sha = createHash('sha256').update(bytes).digest('hex');
      const out = path.join(root, 'docs', f + '.enc');
      if (keys.docs[set].sha[f] !== sha || !fs.existsSync(out)) { fs.writeFileSync(out, await sealBytes(bytes, keys.docs[set].key)); keys.docs[set].sha[f] = sha; }
    }
  }
}
const docsFor = (slug, leader) => {
  const o = {};
  if (keys.docs.hb) o.hb = { k: keys.docs.hb.key, name: keys.docs.hb.name, files: ['hb'] };
  if (keys.docs.fg && (leader || guideSet.has(slug))) o.fg = { k: keys.docs.fg.key, name: keys.docs.fg.name, tabs: keys.docs.fg.tabs };
  return Object.keys(o).length ? o : null;
};
// My Binder (Oct 22 2026): the printed associate binder pages from Canva. --binder <dir> holds <id>.pdf for each team.json binder.pages id.
// Each page is encrypted with its own key (keys.binder[id]), and a person's sealed page data carries only the keys of the pages she may see.
// A run without --binder keeps the last files.
keys.binder ||= {};
const binderCfg = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'tools', 'team.json'), 'utf8')).binder || null; } catch (e) { return null; } })();
if (args.binder && binderCfg) {
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  for (const pg of binderCfg.pages || []) {
    const src = path.join(args.binder, pg.id + '.pdf'); if (!fs.existsSync(src)) continue;
    const bytes = fs.readFileSync(src), sha = createHash('sha256').update(bytes).digest('hex');
    const b = (keys.binder[pg.id] ||= { key: Buffer.from(rand(32)).toString('base64') });
    if (b.sha !== sha || !b.file || !fs.existsSync(path.join(root, 'docs', b.file + '.enc'))) {
      if (b.file) { try { fs.unlinkSync(path.join(root, 'docs', b.file + '.enc')); } catch (e) {} }
      b.file = 'bd-' + createHash('sha256').update(b.key + sha).digest('hex').slice(0, 16);
      fs.writeFileSync(path.join(root, 'docs', b.file + '.enc'), await sealBytes(bytes, b.key)); b.sha = sha;
    }
  }
}
// 'also' (Nov 16 2026) = people outside the page's set who still get it (the Extension guide goes to every stylist who does extensions).
const binderFor = (slug) => {
  if (!binderCfg) return null;
  const sets = Object.entries(binderCfg.sets || {}).filter(([, who]) => (who || []).includes(slug)).map(([s]) => s);
  const list = (binderCfg.pages || []).filter((pg) => (pg.only ? pg.only.includes(slug) : sets.includes(pg.set) || (pg.also || []).includes(slug)) && keys.binder[pg.id] && keys.binder[pg.id].file)
    .map((pg) => ({ id: pg.id, title: pg.title, sec: pg.sec, desc: pg.desc || '', pages: pg.pages || null, file: keys.binder[pg.id].file, k: keys.binder[pg.id].key }));
  return list.length ? list : null;
};
// Weekly commission reports (Weekly CR tab). --cr <dir> holds meta.json {weeks:[{week,label,people:{slug:{service,retail,comm}}}]}
// and <dir>/<week>/<slug>.pdf. Each person's PDFs are encrypted with their OWN key, which travels only inside their sealed page data.
// History (newest 12 weeks) is remembered in keys.cr[slug].weeks, so a run without --cr keeps the tab.
keys.cr ||= {};
if (args.cr) {
  const meta = JSON.parse(fs.readFileSync(path.join(args.cr, 'meta.json'), 'utf8'));
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  for (const w of meta.weeks || []) {
    for (const [slug, tot] of Object.entries(w.people || {})) {
      const src = path.join(args.cr, w.week, slug + '.pdf');
      if (!fs.existsSync(src)) continue;
      const c = (keys.cr[slug] ||= { key: Buffer.from(rand(32)).toString('base64'), weeks: [] });
      const file = 'cr-' + createHash('sha256').update(c.key + w.week).digest('hex').slice(0, 16);
      const bytes = fs.readFileSync(src);
      const sha = createHash('sha256').update(bytes).digest('hex');
      const out = path.join(root, 'docs', file + '.enc');
      const prev = c.weeks.find((x) => x.week === w.week);
      if (!prev || prev.sha !== sha || !fs.existsSync(out)) fs.writeFileSync(out, await sealBytes(bytes, c.key));
      c.weeks = c.weeks.filter((x) => x.week !== w.week).concat([{ week: w.week, label: w.label, file, sha, service: tot.service, retail: tot.retail, comm: tot.comm }]);
      c.weeks.sort((a, b) => b.week.localeCompare(a.week));
      for (const old of c.weeks.slice(12)) { try { fs.unlinkSync(path.join(root, 'docs', old.file + '.enc')); } catch (e) {} }
      c.weeks = c.weeks.slice(0, 12);
    }
  }
}
// Owner-only Inventory tab. --inv <file.json> (kept OUTSIDE the repo) holds the latest color report + backbar/retail lists.
// It is encrypted once into docs/inv-*.enc with its own key; the key travels only inside the sealed pages of team.json "invOwners".
// A run without --inv keeps the last one (remembered in keys.inv).
if (args.inv) {
  const bytes = fs.readFileSync(args.inv);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const c = (keys.inv ||= { key: Buffer.from(rand(32)).toString('base64') });
  if (c.sha !== sha || !c.file || !fs.existsSync(path.join(root, 'docs', c.file + '.enc'))) {
    if (c.file) { try { fs.unlinkSync(path.join(root, 'docs', c.file + '.enc')); } catch (e) {} }
    c.file = 'inv-' + createHash('sha256').update(c.key + sha).digest('hex').slice(0, 16);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', c.file + '.enc'), await sealBytes(bytes, c.key));
    c.sha = sha; c.updated = new Date().toISOString().slice(0, 10);
  }
}
// Spa room supplies and backbar cost per spa service. --spa <file.json> (kept OUTSIDE the repo) is sealed into docs/spa-*.enc
// with keys.spa.key and goes only to team.json "spaCost" (costs included). Estheticians get a copy with item names only
// (keys.spa.list) for their Skincare stock tab, where Carolyn types the counts. A run without --spa keeps the last one.
if (args.spa) {
  const bytes = fs.readFileSync(args.spa);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const c = (keys.spa ||= { key: Buffer.from(rand(32)).toString('base64') });
  if (c.sha !== sha || !c.file || !fs.existsSync(path.join(root, 'docs', c.file + '.enc'))) {
    if (c.file) { try { fs.unlinkSync(path.join(root, 'docs', c.file + '.enc')); } catch (e) {} }
    c.file = 'spa-' + createHash('sha256').update(c.key + sha).digest('hex').slice(0, 16);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', c.file + '.enc'), await sealBytes(bytes, c.key));
    c.sha = sha; c.updated = new Date().toISOString().slice(0, 10);
  }
}
// Thank-you card list (new guests from Paired Plus). --cards <file.json> (kept OUTSIDE the repo): {month, guests:[{name, address, visit, saw}]}.
// Sealed into docs/cards-*.enc with keys.cards.key; only team.json "cards" people get the key. A run without --cards keeps the last list.
if (args.cards) {
  const bytes = fs.readFileSync(args.cards);
  const sha = createHash('sha256').update(bytes).digest('hex');
  const c = (keys.cards ||= { key: Buffer.from(rand(32)).toString('base64') });
  if (c.sha !== sha || !c.file || !fs.existsSync(path.join(root, 'docs', c.file + '.enc'))) {
    if (c.file) { try { fs.unlinkSync(path.join(root, 'docs', c.file + '.enc')); } catch (e) {} }
    c.file = 'cards-' + createHash('sha256').update(c.key + sha).digest('hex').slice(0, 16);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', c.file + '.enc'), await sealBytes(bytes, c.key));
    c.sha = sha; c.updated = new Date().toISOString().slice(0, 10);
  }
}
const spaFor = {};
if (keys.spa && keys.spa.file && fs.existsSync(path.join(root, 'docs', keys.spa.file + '.enc'))) {
  const raw = fs.readFileSync(path.join(root, 'docs', keys.spa.file + '.enc'));
  const k0 = await crypto.subtle.importKey('raw', Buffer.from(keys.spa.key, 'base64'), 'AES-GCM', false, ['decrypt']);
  const full = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, k0, raw.subarray(12))));
  const lb = Buffer.from(JSON.stringify({ updated: keys.spa.updated, supplies: (full.supplies || []).map((x) => ({ cat: x.cat, item: x.item, unit: x.unit || null })) }));
  const lsha = createHash('sha256').update(lb).digest('hex');
  const lv = (keys.spa.list ||= { key: Buffer.from(rand(32)).toString('base64') });
  if (lv.sha !== lsha || !lv.file || !fs.existsSync(path.join(root, 'docs', lv.file + '.enc'))) {
    if (lv.file) { try { fs.unlinkSync(path.join(root, 'docs', lv.file + '.enc')); } catch (e) {} }
    lv.file = 'spa-' + createHash('sha256').update(lv.key + lsha).digest('hex').slice(0, 16);
    fs.writeFileSync(path.join(root, 'docs', lv.file + '.enc'), await sealBytes(lb, lv.key));
    lv.sha = lsha;
  }
  spaFor.full = { k: keys.spa.key, file: keys.spa.file, updated: keys.spa.updated };
  spaFor.list = { k: lv.key, file: lv.file, updated: keys.spa.updated };
}
// invHide (team.json) = fields left out of one person's copy of the Inventory tab, e.g. {"rose":["cpb"]} drops cost per bowl (cost per mix).
// That person gets their own copy, sealed with its own key, so the hidden numbers never reach their device.
const invHideMap = { ...(JSON.parse(fs.readFileSync(path.join(root, 'tools', 'team.json'), 'utf8')).invHide || {}), ...((data.team && data.team.invHide) || {}) };
const HIDE = { cpb: (d) => { delete d.report.tiles.cpb; delete d.report.tiles.avgMix; d.report.services = d.report.services.map((r) => { const x = r.slice(); x[2] = null; return x; }); } };
const invFor = {};
if (keys.inv && keys.inv.file && fs.existsSync(path.join(root, 'docs', keys.inv.file + '.enc'))) {
  const raw = fs.readFileSync(path.join(root, 'docs', keys.inv.file + '.enc'));
  const k0 = await crypto.subtle.importKey('raw', Buffer.from(keys.inv.key, 'base64'), 'AES-GCM', false, ['decrypt']);
  const full = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, k0, raw.subarray(12)));
  keys.inv.variants ||= {};
  for (const [slug, hide] of Object.entries(invHideMap)) {
    const id = [...hide].sort().join(',');
    if (!id) continue;
    const d = JSON.parse(full); for (const f of hide) if (HIDE[f]) HIDE[f](d);
    const bytes = Buffer.from(JSON.stringify(d));
    const sha = createHash('sha256').update(bytes).digest('hex');
    const v = (keys.inv.variants[id] ||= { key: Buffer.from(rand(32)).toString('base64') });
    if (v.sha !== sha || !v.file || !fs.existsSync(path.join(root, 'docs', v.file + '.enc'))) {
      if (v.file) { try { fs.unlinkSync(path.join(root, 'docs', v.file + '.enc')); } catch (e) {} }
      v.file = 'inv-' + createHash('sha256').update(v.key + sha).digest('hex').slice(0, 16);
      fs.writeFileSync(path.join(root, 'docs', v.file + '.enc'), await sealBytes(bytes, v.key));
      v.sha = sha;
    }
    invFor[slug] = { k: v.key, file: v.file, updated: keys.inv.updated };
  }
  // Estheticians' Skincare stock tab: Biologique Recherche names, retail prices and last counts only (no costs).
  const skin = { updated: keys.inv.updated, skin: (JSON.parse(full).retail || []).filter((r) => r[0] === 'Biologique Recherche').map((r) => [r[0], r[1], r[5] || null, r[6] == null ? null : r[6]]) };
  const sb = Buffer.from(JSON.stringify(skin)), ssha = createHash('sha256').update(sb).digest('hex');
  const sv = (keys.inv.skin ||= { key: Buffer.from(rand(32)).toString('base64') });
  if (sv.sha !== ssha || !sv.file || !fs.existsSync(path.join(root, 'docs', sv.file + '.enc'))) {
    if (sv.file) { try { fs.unlinkSync(path.join(root, 'docs', sv.file + '.enc')); } catch (e) {} }
    sv.file = 'inv-' + createHash('sha256').update(sv.key + ssha).digest('hex').slice(0, 16);
    fs.writeFileSync(path.join(root, 'docs', sv.file + '.enc'), await sealBytes(sb, sv.key));
    sv.sha = ssha;
  }
  invFor.skin = { k: sv.key, file: sv.file, updated: keys.inv.updated };
}
// Team app defaults live in tools/team.json, so a run that doesn't send 'team' keeps the time clock and extra pages.
const teamDefaults = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'team.json'), 'utf8'));
const fullGuideSet = new Set((data.team && data.team.fullGuide) || teamDefaults.fullGuide || []);
const advMap = { ...(teamDefaults.adv || {}), ...((data.team && data.team.adv) || {}) };
const growthMap = (data.team && data.team.growth) || {};
const guideUrl = keys.team && keys.team.guideUrl;
const guideSet = new Set((data.team && data.team.docsGuide) || teamDefaults.docsGuide || []);
const socialAll = (data.team && data.team.social) || teamDefaults.social || null;
const pkBase = (data.team && data.team.pk) || teamDefaults.pk || null;
/* New In The Salon (Alexandra, Dec 10 2026): the Product Line Watch adds new retail products and lines to tools/team.json
   "newItems" [{id, name, brand, price, side:'hair'|'skin', line, show:'YYYY-MM-DD', blurb, url}]. Only items whose show day
   has come (New York time) go out; embargoed, not-for-sale and gratis items are never added there. Each one becomes a Home
   update + a Home Care product (index.html via g/news.js) and a Learn card at the top of PK Knowledge (here), for 30 days. */
const nyToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const newItems = ((teamDefaults.newItems || []).filter((x) => x && x.name && /^\d{4}-\d\d-\d\d$/.test(x.show || '') && x.show <= nyToday && x.ok !== false))
  .map(({ id, name, brand, price, side, line, show, blurb, url }) => ({ id, name, brand, price, side, line: !!line, show, blurb, url }));
const newCards = newItems.filter((x) => x.url && (Date.parse(nyToday) - Date.parse(x.show)) < 30 * 864e5).sort((a, b) => (a.show < b.show ? 1 : -1))
  .map((x) => ({ name: x.brand || x.name, title: (x.line ? 'New Line: ' : 'New: ') + x.name, blurb: x.blurb || '', url: x.url, cta: 'Learn About It' }));
const pkAll = newCards.length
  ? { ...(pkBase || {}), groups: [{ name: 'New In The Salon', brands: newCards.map((c) => ({ ...c, week: (pkBase && pkBase.week) || '' })) }, ...((pkBase && pkBase.groups) || [])] }
  : pkBase;
const promoAll = (data.team && data.team.promo) || teamDefaults.promo || null;
const schedMap = (data.schedule && data.schedule.people) || {};
const cardsSet = new Set((data.team && data.team.cards) || teamDefaults.cards || []);
const spaCost = new Set((data.team && data.team.spaCost) || teamDefaults.spaCost || []);
const invOwners = new Set((data.team && data.team.invOwners) || teamDefaults.invOwners || []);
const clockSet = new Set((data.team && data.team.clock) || teamDefaults.clock || []);
data.pages ||= [];
for (const x of ((data.team && data.team.extra) || teamDefaults.extra || [])) if (!data.pages.some((p) => p && p.slug === x.slug)) data.pages.push({ ...x });
if (!keys.leadership) { keys.leadership = newKey(6); created.push(['The Pretty Report', linkFor('r', keys.leadership), keys.leadership.pin]); }
const pages = (data.pages || []).filter((p) => p && p.slug);
// The team never sees team sales: drop team service $ (and contractor sales) and the incentive's Sales part from their copy.
// Alexandra's board keeps the full daily. done is worked out on the full goal so the surprise still needs every goal.
const staffDaily = (() => {
  const d = data.daily; if (!d) return null;
  const out = { ...d };
  if (d.team) { const { service, contractor, ...t } = d.team; out.team = t; }
  if (d.incentive && Array.isArray(d.incentive.parts)) {
    const all = d.incentive.parts, parts = all.filter((x) => x.label !== 'Sales');
    out.incentive = { ...d.incentive, done: all.every((x) => x.actual != null && x.actual >= x.goal), parts, message: String(d.incentive.message || '').replace(/all three/, parts.length === 2 ? 'both' : 'all the') };
  }
  return out;
})();
for (const p of pages) {
  if (!keys.stylists[p.slug]) { keys.stylists[p.slug] = newKey(4); created.push([p.name, linkFor('s', keys.stylists[p.slug]), keys.stylists[p.slug].pin]); }
}
fs.mkdirSync(outDir, { recursive: true });
const strip = (p) => { const { link, ...rest } = p; return rest; };
let n = 0;
for (const p of pages) {
  const k = keys.stylists[p.slug];
  const mine = { ...strip(p), ...(!p.growth && growthMap[p.slug] ? { growth: growthMap[p.slug] } : {}), link: linkFor('s', k), staff: { slug: p.slug, t: teamSign(p.slug), clock: clockSet.has(p.slug) } };
  /* her own service commission rate, sealed in her page only: the RX card prices VIP family services from it (Oct 16 2026) */
  { const rt = ((data.team && data.team.commission) || {})[p.slug]; if (rt) mine.rate = Number(rt); }
  if (guideUrl && fullGuideSet.has(p.slug)) mine.fullGuide = guideUrl;
  if (advMap[p.slug]) mine.adv = advMap[p.slug];
  { const bd = binderFor(p.slug); if (bd) mine.binder = bd; }
  const dd = docsFor(p.slug, false); if (dd) { mine.docs = dd; if (dd.fg) delete mine.fullGuide; }
  if (keys.cr[p.slug] && keys.cr[p.slug].weeks.length) mine.cr = { k: keys.cr[p.slug].key, weeks: keys.cr[p.slug].weeks.map(({ week, label, file, service, retail, comm }) => ({ week, label, file, service, retail, comm })) };
  if (keys.inv && keys.inv.file && invOwners.has(p.slug)) mine.inv = invFor[p.slug] || { k: keys.inv.key, file: keys.inv.file, updated: keys.inv.updated };
  if (invFor.skin && p.role === 'esthetician') mine.skin = invFor.skin;
  if (spaFor.full && spaCost.has(p.slug)) mine.spa = spaFor.full;
  if (keys.cards && keys.cards.file && cardsSet.has(p.slug)) mine.cards = { k: keys.cards.key, file: keys.cards.file, updated: keys.cards.updated };
  if (spaFor.list && p.role === 'esthetician') mine.spaList = spaFor.list;
  if (schedMap[p.slug]) mine.schedule = { weeks: schedMap[p.slug], updated: (data.schedule && data.schedule.updated) || null };
  /* Ordering tab store logins (Oct 28 2026): keys.json "ordering" [{label,site,user,pw}], sealed only into the pages that get the full Ordering tab */
  /* Bridal App square (Nov 13 2026): keys.json "wedLinks" {slug: her Weddings App artist link}, sealed only into her own page */
  if (keys.wedLinks && keys.wedLinks[p.slug]) mine.wed = keys.wedLinks[p.slug];
  if (Array.isArray(keys.ordering) && keys.ordering.length && ['rose', 'alexandra'].includes(p.slug)) mine.ordering = keys.ordering;
  if (pkAll) mine.pk = pkAll; // PK Knowledge tab: same brand reads for everyone (Oct 17 2026)
  if (newItems.length) mine.newItems = newItems; // New In The Salon (Dec 10 2026)
  // Self Promotion page: her own 5 ideas from team.json promo (Oct 21 2026), else the hair or skin set.
  {
    const own = promoAll && promoAll.people && promoAll.people[p.slug];
    if (own) mine.social = { week: promoAll.week, posts: own, own: true };
    else if (socialAll) mine.social = { week: socialAll.week, posts: p.role === 'esthetician' ? socialAll.esti : socialAll.hair };
  }
  // This week: only this person's own row plus the team's retail and add-ons (never the team's service sales or anyone else's row).
  if (data.week && Array.isArray(data.week.rows)) {
    const r = data.week.rows.find((x) => x && x.slug === p.slug), t = data.week.team || {};
    mine.week = { weekLabel: data.week.weekLabel || '', me: r ? { service: r.service ?? null, retail: r.retail ?? null, addons: r.addons ?? null } : null, team: { retail: t.retail || null, addons: t.addons || null } };
  }
  // Yesterday (Oct 21 2026): when the date rolls over, the day on her last page becomes mine.prev for the ‹ Yesterday arrow.
  // Later updates the same day carry it forward. Only her own lineup, goals and wrap, nothing about the team.
  try {
    const old = await unseal(JSON.parse(fs.readFileSync(path.join(outDir, k.id + '.json'), 'utf8')), k.secret, k.pin);
    const od = old.daily && old.daily.date, nd = data.daily && data.daily.date, om = old.mine || {};
    if (od && nd && od !== nd) mine.prev = { date: od, dateLabel: old.daily.dateLabel || null, onBooks: om.onBooks !== false && !!om.goals, clients: om.clients || [], goals: om.goals || null, wrap: om.wrap || null };
    else if (od === nd && om.prev) mine.prev = om.prev;
  } catch (e) { /* first publish for this person, or the file was resealed with a new PIN */ }
  fs.writeFileSync(path.join(outDir, k.id + '.json'), JSON.stringify(await seal({ daily: staffDaily, mine }, k.secret, k.pin)));
  n++;
}
let access = args.access && fs.existsSync(args.access) ? JSON.parse(fs.readFileSync(args.access, 'utf8')) : null;
// The last published report, read back so things written by other tasks carry over (Access tab; Sunday Trends).
let prevBoard = null;
try {
  const o = JSON.parse(fs.readFileSync(path.join(outDir, keys.leadership.id + '.json'), 'utf8'));
  prevBoard = await unseal(o, keys.leadership.secret, keys.leadership.pin);
} catch (e) { prevBoard = null; }
// No --access file: carry the desk link, form link and logins over from the last published report so the Access tab never goes blank.
if (!access) {
  if (prevBoard && prevBoard.access) { const { stylists, ...rest } = prevBoard.access; access = rest; console.log('Access: kept from the last publish (no --access file given).'); }
  else console.warn('Access: no --access file and the last report could not be read, so the Access tab will be empty.');
}
// Sunday Trends (Nov 1 2026): data.trends (from board/trends) when given, otherwise kept from the last publish.
const trends = data.trends || (data.team && data.team.trends) || (prevBoard && prevBoard.trends) || null;
if (!data.trends && trends) console.log('Sunday Trends: kept from the last publish.');
// Set hours (Rick, Dec 2 2026): the team's scheduled days and times from Paired Plus (board/schedule), shown on the Payroll tab.
// data.schedule when a run passes it, otherwise kept from the last publish.
const schedule = data.schedule || (prevBoard && prevBoard.schedule) || null;
if (!data.schedule && schedule) console.log('Set hours: kept from the last publish.');
// Payroll tab (Nov 4 2026): a week the Weekly CR task finished but the Monday payroll report never stored in board/team.payroll
// used to show nothing for Rick. Fill it from the Weekly CR totals (real rates, model services and 40/80 ML mixes already $0),
// and fill a missing take-home on a stored row when that row's service and retail match the Weekly CR.
const payroll = (() => {
  const out = JSON.parse(JSON.stringify(data.payroll || []));
  const RATES = (data.team && data.team.commission) || {};
  const slugOf = (n) => String(n || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  const nameOf = (slug) => { const pg = pages.find((x) => x.slug === slug); return pg && pg.name ? pg.name : slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()); };
  const byWeek = {};
  for (const [slug, c] of Object.entries(keys.cr || {})) for (const w of c.weeks || []) (byWeek[w.week] ||= {})[slug] = w;
  const added = [];
  for (const [week, people] of Object.entries(byWeek)) {
    const have = out.find((w) => w.week === week);
    if (have) {
      for (const r of have.rows || []) {
        const cw = people[slugOf(r.name)];
        if (r.comm == null && cw && Number(cw.service) === Number(r.service) && Number(cw.retail || 0) === Number(r.retail || 0)) r.comm = cw.comm;
      }
      continue;
    }
    const rows = Object.entries(people).filter(([, w]) => w.service || w.retail || w.comm)
      .map(([slug, w]) => ({ name: nameOf(slug), service: w.service || 0, retail: w.retail || 0, rate: RATES[slug] != null ? Number(RATES[slug]) : undefined, comm: w.comm }))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (rows.length) { out.push({ week, label: Object.values(people)[0].label || undefined, rows, note: 'From the Weekly CR (Paired Plus Comm Sales Analysis with Taffeta rates).' }); added.push(week); }
  }
  out.sort((a, b) => String(a.week).localeCompare(String(b.week)));
  if (added.length) console.log('Payroll: filled from Weekly CR for ' + added.join(', ') + '.');
  return out.slice(-12);
})();
// Consult first (Alexandra, Oct 17 2026): new guests booked for color or a treatment must get a consultation and RX card.
// The list is sealed for the Front Desk with the desk guide key (the g= part of the desk link), into d/desk-consult.dat.
{
  const HAIR = /color|process|balayage|foil|highlight|glaze|gloss|toner|root|gr[ae]y|lighten|blond|keratin|brazilian|smooth|perm|extension|treatment/i;
  const SKIN = /facial|peel|dermaplan|microneedl|nano|hydrafacial|acne|lash lift|brow lam|treatment/i;
  const pick = (list, artist) => (list || []).filter((c) => c && c.isNew && (c.services || []).some((s) => HAIR.test(s.name) || SKIN.test(s.name)))
    .map((c) => ({ time: c.time || '', guest: String(c.client || '').trim(), artist, services: (c.services || []).map((s) => s.name) }));
  const today = [], tomorrow = []; let tDate = '';
  for (const p of pages) { today.push(...pick(p.clients, p.name)); if (p.tomorrow) { tomorrow.push(...pick(p.tomorrow.clients, p.name)); tDate = tDate || p.tomorrow.date || ''; } }
  const gk = ((access && access.desk) || '').match(/[#&]g=([\w-]+)/);
  if (gk) {
    const key = await crypto.subtle.importKey('raw', Buffer.from(gk[1], 'base64url'), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ updated: new Date().toISOString(), date: (data.daily && data.daily.date) || '', today, tomorrowDate: tDate, tomorrow }))));
    const out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12);
    fs.writeFileSync(path.join(outDir, 'desk-consult.dat'), out);   // in d/ so the daily commit (git add d tools) carries it
    console.log(`Consult first: ${today.length} today, ${tomorrow.length} tomorrow (d/desk-consult.dat).`);
  } else console.warn('Consult first: no desk link found, so the Front Desk list was not updated.');
}
// Color list for the Front Desk (Alexandra, Nov 2 2026: "you can let the desk see it"). What To Order > Color & Backbar on the desk
// reads d/desk-color.dat, sealed with the desk guide key. Staff-safe: the order list, fastest shades and on-hand estimates only,
// no prices, costs or sales.
{
  const gk = ((access && access.desk) || '').match(/[#&]g=([\w-]+)/);
  if (gk && keys.inv && keys.inv.file && fs.existsSync(path.join(root, 'docs', keys.inv.file + '.enc'))) {
    try {
      const raw = fs.readFileSync(path.join(root, 'docs', keys.inv.file + '.enc'));
      const k0 = await crypto.subtle.importKey('raw', Buffer.from(keys.inv.key, 'base64'), 'AES-GCM', false, ['decrypt']);
      const R = (JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, k0, raw.subarray(12)))).report) || {};
      const color = { updated: keys.inv.updated || '', refreshed: R.refreshed || '', week: R.week || '', order: R.order || [], fastest: R.fastest || [], onHand: R.onHand || [], countNew: R.countNew || [], countedSince: R.countedSince || [] };
      const key = await crypto.subtle.importKey('raw', Buffer.from(gk[1], 'base64url'), 'AES-GCM', false, ['encrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(color))));
      const out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12);
      fs.writeFileSync(path.join(outDir, 'desk-color.dat'), out);
      console.log(`Desk color list: ${color.order.length} to order, ${color.onHand.length} on hand (d/desk-color.dat).`);
    } catch (e) { console.warn('Desk color list: could not read the color report, so the Front Desk color list was not updated.'); }
  }
}
const board = { access: access ? { ...access, stylists: pages.map((p) => ({ name: p.name, link: linkFor('s', keys.stylists[p.slug]), pin: keys.stylists[p.slug].pin })).sort((a, b) => a.name.localeCompare(b.name)) } : null, daily: data.daily || null, week: data.week || null, payroll, hoursList: (data.team && data.team.hoursList) || [], rates: (data.team && data.team.commission) || {}, retailRate: (data.team && data.team.retailRate) || 10, month: data.month || null, trends, schedule, hub: { admin: keys.team.admin }, guideUrl: guideUrl || null, docs: docsFor('', true), inv: keys.inv && keys.inv.file ? { k: keys.inv.key, file: keys.inv.file, updated: keys.inv.updated } : null, pages: pages.map((p) => ({ ...strip(p), link: linkFor('s', keys.stylists[p.slug]) })) };
fs.writeFileSync(path.join(outDir, keys.leadership.id + '.json'), JSON.stringify(await seal(board, keys.leadership.secret, keys.leadership.pin)));
fs.writeFileSync(args.keys, JSON.stringify(keys, null, 1));
console.log(`Sealed ${n} stylist files + The Pretty Report into d/.`);
if (created.length) { console.log('NEW LINKS (send privately):'); for (const [name, url, pin] of created) console.log(`${name}\t${url}\tPIN ${pin}`); }
