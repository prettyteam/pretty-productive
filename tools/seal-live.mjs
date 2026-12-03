// Pretty Life live cards (Alexandra, Dec 3 2026). One small file per card, so one change shows everywhere in about a minute.
// Cards live as <dir>/<id>.html (the whole element, with id="<id>" on its outer tag) plus an optional <id>.meta.json
// {at, after, source, by, gone}. This seals every card into briefing/<keys.id>.live.json, which g/live-cards.js reads.
// Usage: node tools/seal-live.mjs --dir <live dir> --keys briefing.keys.json [--splice briefing.html]
//   --splice also writes each card into the full page file, so the next full seal carries it too.
import { webcrypto as crypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ITER = 150000;
const enc = new TextEncoder();
const b64 = (u) => Buffer.from(u).toString('base64');

export function readCards(dir) {
  const cards = {};
  if (!dir || !fs.existsSync(dir)) return cards;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^([A-Za-z][\w-]*)\.html$/); if (!m) continue;
    const id = m[1], file = path.join(dir, f);
    let meta = {}; const mf = path.join(dir, id + '.meta.json');
    if (fs.existsSync(mf)) { try { meta = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch (e) { meta = {}; } }
    const html = fs.readFileSync(file, 'utf8').trim();
    if (!meta.gone && !new RegExp('^<[a-zA-Z][^>]*\\sid="' + id + '"').test(html)) {
      console.error('skip ' + id + ': the first tag must carry id="' + id + '"'); continue;
    }
    cards[id] = { html: meta.gone ? '' : html, at: meta.at || Math.round(fs.statSync(file).mtimeMs), after: meta.after || '', gone: !!meta.gone };
  }
  return cards;
}

// Find the whole element whose start tag has id="<id>" (counts nested tags of the same name).
export function findElement(html, id) {
  const re = new RegExp('<([a-zA-Z][\\w-]*)\\b[^>]*\\sid="' + id + '"[^>]*>', 'g');
  const m = re.exec(html); if (!m) return null;
  const tag = m[1].toLowerCase(), start = m.index;
  const tagRe = new RegExp('<(/?)' + tag + '\\b[^>]*>', 'gi');
  tagRe.lastIndex = start + m[0].length; let depth = 1, t;
  if (/^(br|hr|img|input|meta|link)$/.test(tag) || m[0].endsWith('/>')) return { start, end: start + m[0].length };
  while ((t = tagRe.exec(html))) { depth += t[1] ? -1 : 1; if (depth === 0) return { start, end: tagRe.lastIndex }; }
  return null;
}

export function spliceCards(html, cards) {
  const done = [];
  for (const [id, c] of Object.entries(cards)) {
    const at = findElement(html, id);
    if (c.gone) { if (at) { html = html.slice(0, at.start) + html.slice(at.end); done.push('-' + id); } continue; }
    if (at) { html = html.slice(0, at.start) + c.html + html.slice(at.end); done.push(id); }
    else if (c.after) { const a = findElement(html, c.after); if (a) { html = html.slice(0, a.end) + '\n' + c.html + html.slice(a.end); done.push('+' + id); } }
  }
  return { html, done };
}

export async function sealLive(cards, keys, root) {
  const payload = { cards, sealedAt: new Date().toISOString() };
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(keys.secret + ':' + keys.pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(payload))));
  const out = path.join(root, 'briefing', keys.id + '.live.json');
  fs.writeFileSync(out, JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
  return out;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const a = Object.fromEntries(process.argv.slice(2).reduce((r, x, i, v) => (x.startsWith('--') ? [...r, [x.slice(2), v[i + 1]]] : r), []));
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const keys = JSON.parse(fs.readFileSync(a.keys, 'utf8'));
  const cards = readCards(a.dir);
  if (a.splice) {
    const r = spliceCards(fs.readFileSync(a.splice, 'utf8'), cards);
    fs.writeFileSync(a.splice, r.html);
    console.log('spliced into page: ' + (r.done.join(', ') || 'nothing'));
  }
  console.log('sealed ' + path.relative(root, await sealLive(cards, keys, root)) + ' (' + Object.keys(cards).length + ' cards)');
}
