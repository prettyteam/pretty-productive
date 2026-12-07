/**
 * Bride photo link -> her wedding in the app (Alexandra, Dec 7 2026).
 * The girls said they couldn't see inspo pics. Pics a bride sends on prettyteam.taffetadesign.com/bride-photos/
 * only went to Drive ("Taffeta Bride Photos"), never into the app. Now every hour (with the sheet sync) this looks at the
 * "Bride photos" tab, finds her wedding by name, and copies her pics onto it as "Inspiration from the bride".
 * If she isn't booked yet, it keeps trying until her wedding shows up in the app (up to 6 months).
 * Each pic is tagged with what it is (Hair, Skin, Loves, Doesn't love), so the girls know.
 * Copies, not moves: removing one in the app never touches the bride's own folder.
 *
 * It runs from syncFromWeddingsSheet's hourly trigger (SheetSync.gs). installBridePhotoLink() would add its own
 * 15-minute trigger instead; linkBridePhotos() can be run by hand any time.
 */
const BPL_DONE_COL = 6;   // column F on "Bride photos": "In app"
const BPL_TAGS = { 'Hair': 'Bride · Hair', 'Skin': 'Bride · Skin', 'Looks she loves': 'Bride · Loves', 'Looks she does not love': "Bride · Doesn't love" };

function installBridePhotoLink() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'linkBridePhotos').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('linkBridePhotos').timeBased().everyMinutes(15).create();
  return linkBridePhotos();
}

function linkBridePhotos() {
  const sh = sheet_(BRIDE_PHOTO_TAB);
  if (!sh || sh.getLastRow() < 2) return 'No bride photos yet.';
  if (!sh.getRange(1, BPL_DONE_COL).getValue()) sh.getRange(1, BPL_DONE_COL).setValue('In app').setFontWeight('bold');
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, BPL_DONE_COL).getValues();
  const todo = rows.map((r, i) => ({ r: r, row: i + 2 })).filter(x => !x.r[BPL_DONE_COL - 1] && x.r[1] && x.r[4]);
  if (!todo.length) return 'Nothing new.';
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return 'Busy, will try again.';
  const log = [];
  try {
    const all = weddings_();
    todo.forEach(x => {
      const sent = x.r[0] instanceof Date ? x.r[0] : new Date(String(x.r[0]).replace(' ', 'T'));
      const w = bplFind_(all, x.r[1]);
      if (!w) {
        if (!isNaN(sent) && Date.now() - sent.getTime() > 183 * 864e5) sh.getRange(x.row, BPL_DONE_COL).setValue('No wedding found');
        log.push(x.r[1] + ': no wedding yet');
        return;
      }
      const n = bplCopy_(w, String(x.r[4]));
      sh.getRange(x.row, BPL_DONE_COL).setValue(n < 0 ? 'Folder missing' : 'Yes · ' + n + ' on ' + (w.d.bride || '') + (w.d.date ? ' (' + w.d.date + ')' : ''));
      log.push(x.r[1] + ': ' + n + ' added');
    });
  } finally { lock.releaseLock(); }
  console.log(log.join('\n'));
  return log.join('\n');
}

/** Her wedding: same first and last name. If more than one, the soonest upcoming one, else the newest. */
function bplFind_(all, name) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z ]+/g, '').replace(/\s+/g, ' ').trim();
  const n = norm(name).split(' ');
  if (n.length < 2) return null;
  const first = n[0], last = n[n.length - 1];
  const hits = all.filter(w => { const b = norm(w.d.bride).split(' '); return b.length > 1 && b[0] === first && b[b.length - 1] === last; });
  if (!hits.length) return null;
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const up = hits.filter(w => (w.d.date || '') >= today).sort((a, b) => a.d.date.localeCompare(b.d.date));
  return up[0] || hits.filter(w => w.d.date).sort((a, b) => b.d.date.localeCompare(a.d.date))[0] || hits[0];
}

/** Copies every pic in her folder (and its Hair / Skin / Loves / Doesn't love folders) onto the wedding. */
function bplCopy_(w, url) {
  const m = url.match(/folders\/([-\w]{20,})/);
  let src = null;
  try { src = m && DriveApp.getFolderById(m[1]); } catch (_) {}
  if (!src) return -1;
  const files = [];
  const take = (folder, label) => { const it = folder.getFiles(); while (it.hasNext()) { const f = it.next(); if (/^image\//.test(f.getMimeType())) files.push({ f: f, label: label }); } };
  take(src, 'Bride');
  const subs = src.getFolders();
  while (subs.hasNext()) { const s = subs.next(); take(s, BPL_TAGS[s.getName()] || 'Bride'); }
  const have = wedPhotoRows_(w.d.id);
  const room = Math.max(0, 60 - have.length);
  if (!files.length || !room) return 0;
  const dest = bplFolder_(w, have);
  const sheet = wedPhotoSheet_();
  let n = 0;
  files.slice(0, room).forEach(x => {
    const name = 'Inspo - ' + x.label + ' - ' + x.f.getName();
    const copy = x.f.makeCopy(name, dest);
    let small = copy;
    try { const t = x.f.getThumbnail(); if (t && t.getBytes().length > 500) small = dest.createFile(t.setName(name.replace(/\.\w+$/, '') + ' (small).png')); } catch (_) {}
    sheet.appendRow([w.d.id, clean_(w.d.bride, 120), w.d.date || '', 'inspo', clean_(x.label, 80), new Date(), copy.getId(), small.getId(), dest.getId()]);
    n++;
  });
  return n;
}

/** The wedding's own photo folder: the one its earlier photos went in, or a new one (same as adding inspo in the app). */
function bplFolder_(w, rows) {
  const fid = (rows.find(r => r.folder) || {}).folder || CacheService.getScriptCache().get('wedFolder:' + w.d.id);
  if (fid) { try { return DriveApp.getFolderById(fid); } catch (_) {} }
  return photoFolder_().createFolder('Wedding ' + (w.d.date || '') + ' ' + String(w.d.bride || 'Bride').replace(/[\/\\]/g, '-'));
}
