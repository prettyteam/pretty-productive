#!/usr/bin/env python3
"""Daily retail list sync (bug fix, Dec 2 2026).

The owner Inventory tab's Retail list, the Hi Pretty Merch list and the estheticians' Skincare Stock tab all read the
"retail" rows of the sealed inventory doc. Those rows were built once and never re-read, so names and counts went stale
(about 140 old names and 40 wrong counts by Dec 2). This script rebuilds them from the newest daily
"Retail Inventory Report" (FULL STOCK LIST section) every refresh, so every app shows what Paired Plus shows.

  python3 tools/retail-sync.py --inv inv.json --csv retail.csv [--prices prices.csv] [--remove sku,sku]
    inv.json    the decrypted inventory doc (tools/inv-open.mjs); rewritten in place
    retail.csv  the newest "Retail Inventory Report – <date>" Google Sheet exported as CSV
    prices.csv  optional Paired Plus retail price list (sku,brand,product,retail_price); saved into the doc as
                doc.prices {sku: price} so later runs don't need it
    --remove    SKUs the owner took off our lists; saved as doc.removed and skipped on every later run

Row format kept: [brand, item, store, cost, source, retail, onHand, ytdUnits, sku]. For a product already on the list
the store, retail price and receipt costs are kept; name, brand, on hand, YTD and the Paired Plus cost come from the
report. Products no longer in the report drop off. The doc's "merged" duplicate pairs (by SKU) stay one row with both
counts added. Prints a JSON summary.
"""
import argparse, csv, json, re
from collections import Counter

a = argparse.ArgumentParser()
a.add_argument('--inv', required=True); a.add_argument('--csv', required=True); a.add_argument('--prices')
a.add_argument('--remove', help='comma list of SKUs taken off every app list for good (saved in doc.removed)')
A = a.parse_args()

doc = json.load(open(A.inv))
old = doc.get('retail') or []


def num(s, f=float):
    s = str(s or '').replace('$', '').replace(',', '').strip()
    if not s:
        return None
    try:
        return f(float(s))
    except ValueError:
        return None


def norm(s):
    s = re.sub(r',\s*1 EACH\s*$', '', str(s or ''), flags=re.I)
    return re.sub(r'[^a-z0-9]', '', s.lower())


# ---- report: FULL STOCK LIST rows
rows = list(csv.reader(open(A.csv, encoding='utf-8-sig')))
start = next((i for i, r in enumerate(rows) if r and r[0].startswith('FULL STOCK LIST')), None)
if start is None:
    raise SystemExit('no FULL STOCK LIST section in ' + A.csv)
head = [c.strip() for c in rows[start + 1]]
col = {n: head.index(n) for n in ('Brand', 'Product', 'SKU', 'On Hand', 'Cost Each', 'YTD Units')}
rep = []
for r in rows[start + 2:]:
    if len(r) <= col['SKU'] or not r[col['SKU']].strip().isdigit():
        if r and r[0].strip() and not any(c.strip() for c in r[1:]):
            break   # next section title
        continue
    rep.append(dict(br=r[col['Brand']].strip(), item=r[col['Product']].strip(), sku=r[col['SKU']].strip(),
                    oh=num(r[col['On Hand']], int), cost=num(r[col['Cost Each']]), ytd=num(r[col['YTD Units']], int) or 0))
# ---- SKUs the owner took off our lists (kept in the doc so daily runs keep them off)
removed = set(str(x) for x in (doc.get('removed') or []))
# Alexandra Dec 14 2026: never tracked or counted. 49200 = Blowout Box (the clip set guests keep with the
# Bouncy Blowout Box & Style service; not shelf retail).
removed |= {'49200'}
if A.remove:
    removed |= set(x.strip() for x in A.remove.split(',') if x.strip())
doc['removed'] = sorted(removed)
rep = [x for x in rep if x['sku'] not in removed]
if len(rep) < 100:
    raise SystemExit('only %d stock rows found; not changing the list' % len(rep))
bysku = {x['sku']: x for x in rep}
byname = {}
for x in rep:
    byname.setdefault(norm(x['item']), x)

# ---- retail prices
prices = {str(k): v for k, v in (doc.get('prices') or {}).items()}
pname = {}
if A.prices:
    for r in csv.DictReader(open(A.prices, encoding='utf-8-sig')):
        sku = (r.get('sku') or '').strip()
        p = num(r.get('retail_price'))
        if sku and p:
            prices[sku] = p
        if sku:
            pname.setdefault(norm(r.get('product')), sku)
doc['prices'] = prices

# ---- match old rows to report SKUs
oldBy = {}
dropped = []
for r in old:
    r = list(r) + [None] * (9 - len(r))
    sku = r[8] if r[8] in bysku else None
    if not sku:
        x = byname.get(norm(r[1]))
        sku = x['sku'] if x else (pname.get(norm(r[1])) if pname.get(norm(r[1])) in bysku else None)
    if sku and sku not in oldBy:
        oldBy[sku] = r
    elif not sku:
        dropped.append(r[0] + ' | ' + r[1])

storeOf = {}
for br, cnt in Counter((r[0], r[2]) for r in old if r[2]).items():
    if br[0] not in storeOf or cnt > storeOf[br[0]][1]:
        storeOf[br[0]] = (br[1], cnt)

# ---- merged duplicate pairs (keep SKU k, fold SKU d into it)
fold = {}
for m in doc.get('merged') or []:
    if len(m) >= 5 and str(m[2]) in bysku and str(m[4]) in bysku:
        fold[str(m[4])] = str(m[2])

out, added, renamed, counts = [], [], 0, 0
for x in rep:
    if x['sku'] in fold:
        continue
    oh, ytd = x['oh'], x['ytd']
    for d, k in fold.items():
        if k == x['sku']:
            y = bysku[d]
            oh = (oh or 0) + (y['oh'] or 0) if (oh is not None or y['oh'] is not None) else None
            ytd += y['ytd']
    o = oldBy.get(x['sku'])
    if o:
        store, cost, src, retail = o[2], o[3], o[4], o[5]
        if o[1] != x['item'] or o[0] != x['br']:
            renamed += 1
        if o[6] != oh:
            counts += 1
    else:
        store, cost, src, retail = (storeOf.get(x['br']) or ('',))[0], None, 'not found', None
        added.append(x['br'] + ' | ' + x['item'])
    if x['cost'] and x['cost'] > 0 and not str(src or '').startswith('receipt'):
        cost, src = x['cost'], 'Paired Plus'
    if x['sku'] in prices:
        retail = prices[x['sku']]
    out.append([x['br'], x['item'], store, cost, src, retail, oh, ytd, x['sku']])

out.sort(key=lambda r: (r[0].lower(), r[1].lower()))
doc['retail'] = out
doc['retailSynced'] = rows[1][0].replace('Stock as of:', '').strip() if len(rows) > 1 and rows[1] else ''
json.dump(doc, open(A.inv, 'w'), ensure_ascii=False)
print(json.dumps({'rows': len(out), 'was': len(old), 'renamed': renamed, 'countsChanged': counts, 'added': len(added),
                  'dropped': len(dropped), 'addedList': added[:40], 'droppedList': dropped[:40], 'stockAsOf': doc['retailSynced']}))
