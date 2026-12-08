// Front Desk color list (d/desk-color.dat) straight from a refreshed inv.json.
// publish.mjs writes this file on a full run. A color refresh that re-seals docs/inv-*.enc "in place" (without publish.mjs)
// must run this too, or the Front Desk What To Order color list stays on the old day (Dec 8 2026: it was stuck on Dec 7).
//   node tools/desk-color.mjs --inv inv.json --guide <desk guide key, base64url>   (key comes from the desk link #g=..., never commit it)
// Same shape as publish.mjs: order list, fastest shades and on-hand estimates only. No prices, costs or sales.
import fs from 'node:fs';
import path from 'node:path';
import { webcrypto as crypto } from 'node:crypto';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
if (!args.inv || !args.guide) { console.error('usage: node tools/desk-color.mjs --inv inv.json --guide <key>'); process.exit(1); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const R = JSON.parse(fs.readFileSync(args.inv, 'utf8')).report || {};
const color = { updated: new Date().toISOString().slice(0, 10), refreshed: R.refreshed || '', week: R.week || '', order: R.order || [], fastest: R.fastest || [], onHand: R.onHand || [], countNew: R.countNew || [], countedSince: R.countedSince || [] };
const key = await crypto.subtle.importKey('raw', Buffer.from(args.guide, 'base64url'), 'AES-GCM', false, ['encrypt', 'decrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12));
const bytes = new TextEncoder().encode(JSON.stringify(color));
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
const back = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
if (Buffer.compare(Buffer.from(back), Buffer.from(bytes)) !== 0) throw new Error('round-trip mismatch');
const out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12);
fs.writeFileSync(path.join(root, 'd', 'desk-color.dat'), out);
console.log(`Desk color list: ${color.order.length} store lines, refreshed ${color.refreshed} (d/desk-color.dat).`);
