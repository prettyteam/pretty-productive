/**
 * Taffeta Marketing Proofs on prettyteam.taffetadesign.com/mkt (Alexandra, Oct 17 2026).
 * Approvals, caption edits, albums and the photos the team adds from their phones live here, in info@'s Drive,
 * so the proofs page works anywhere without signing in to Claude. Every call needs the marketing passcode
 * (only its SHA-256 is kept here). Hooked into doPost with: if (d.action === 'mkt') return json_(mkt_(d));
 */
const MKT_CODE_SHA = '2b8630dbf5d56e63b0c846ff886289dfccf5049b29a395c76cd0287cc101859a';

function mktHex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s || ''), Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }

function mktFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('MKT_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('Taffeta Marketing Proofs (team photos)');
  props.setProperty('MKT_FOLDER', f.getId());
  return f;
}

function mktStateFile_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('MKT_STATE');
  if (id) { try { return DriveApp.getFileById(id); } catch (e) {} }
  const f = mktFolder_().createFile('marketing-state.json', JSON.stringify({ edits: { text: {}, ok: {} }, albums: [], photos: [], hidden: [], rev: 0 }), 'application/json');
  props.setProperty('MKT_STATE', f.getId());
  return f;
}
function mktRead_() { const s = JSON.parse(mktStateFile_().getBlob().getDataAsString() || '{}'); s.edits = s.edits || { text: {}, ok: {} }; s.edits.text = s.edits.text || {}; s.edits.ok = s.edits.ok || {}; s.albums = s.albums || []; s.photos = s.photos || []; s.hidden = s.hidden || []; return s; }
function mktWrite_(s) { s.rev = (s.rev || 0) + 1; s.updatedAt = new Date().toISOString(); mktStateFile_().setContent(JSON.stringify(s)); return s; }
function mktPublic_(s) { return { ok: true, edits: s.edits, albums: s.albums, photos: s.photos.map(p => ({ id: p.id, album: p.album, w: p.w, h: p.h, addedAt: p.addedAt, by: p.by || '', video: p.kind === 'video' || undefined, vf: p.kind === 'video' ? p.f : undefined, sz: p.sz || undefined, wid: p.wid || undefined })), hidden: s.hidden, rev: s.rev || 0, sort: !!mktSortKey_(), vid: true }; }

function mkt_(d) {
  if (mktHex_(String(d.code || '').replace(/\s+/g, '')) !== MKT_CODE_SHA) return { ok: false, error: 'signin' };
  if (d.op === 'vidSizes') return mktVidSizes_(d);            // Dec 8 2026: Remove Doubles on the Videos tab
  if (d.op === 'thumbs') return mktThumbs_(mktRead_(), d);   // read-only, so it doesn't queue behind uploads (Oct 23 2026)
  if (d.op === 'addPhoto') return mktAddPhoto_(d);            // saves to Drive first, takes the lock only to list it (Oct 24 2026)
  if (d.op === 'sort') return mktSort_(d);                    // asks Claude first, takes the lock only to save the moves
  if (d.op === 'retail') return mktRetail_(d);                // Dec 4 2026: retail bottles to Salon Retail / Spa Retail
  if (d.op === 'vidStart') return mktVidStart_(d);            // Videos tab (Nov 9 2026): opens a Drive upload for one video
  if (d.op === 'vidCheck') return mktVidCheck_(d);            // asks Drive how much of the video arrived
  if (d.op === 'vidChunk') return mktVidChunk_(d);            // the rest of the video, in pieces, if the straight send fell short
  if (d.op === 'sortKey') {                                    // one time: the Claude key for auto-sort, kept in Script Properties
    const k = String(d.key || '').trim();
    if (!/^sk-ant-[\w-]{20,}$/.test(k)) return { ok: false, error: 'key' };
    PropertiesService.getScriptProperties().setProperty('MKT_CLAUDE_KEY', k);
    return { ok: true, sort: true };
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const s = mktRead_();
    switch (d.op) {
      case 'state': mktModelsSync_(s); return mktPublic_(s);   // new associate model photos first (AssociateModels.gs)
      case 'save': {   // only what changed: {text:{id:'…'}, ok:{id:true|false}}, so two people saving don't undo each other
        Object.keys(d.text || {}).forEach(k => { s.edits.text[String(k).slice(0, 80)] = String(d.text[k] == null ? '' : d.text[k]).slice(0, 5000); });
        Object.keys(d.ok || {}).forEach(k => { if (d.ok[k]) s.edits.ok[String(k).slice(0, 80)] = true; else delete s.edits.ok[k]; });
        return mktPublic_(mktWrite_(s));
      }
      case 'seed': {   // one time: the approvals and edits carried over from the Claude version
        if ((s.rev || 0) > 0 && !d.force) return { ok: false, error: 'already' };
        s.edits = { text: (d.edits && d.edits.text) || {}, ok: (d.edits && d.edits.ok) || {} };
        return mktPublic_(mktWrite_(s));
      }
      case 'album': {
        const name = String(d.name || '').trim().slice(0, 60);
        if (!name) return { ok: false, error: 'name' };
        const a = { id: 'a' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), name: name, createdAt: Date.now() };
        if (d.parent) {   // Sub Album (Alexandra, Nov 3 2026): one level inside an album someone made (not a wedding or My Work album)
          const par = s.albums.find(x => x.id === String(d.parent));
          if (!par || par.parent || par.model || par.wid) return { ok: false, error: 'bad_request' };
          a.parent = par.id;
        }
        s.albums.push(a); mktWrite_(s);
        return Object.assign(mktPublic_(s), { id: a.id });
      }
      case 'move': {   // {id, album}: Undo after auto-sort, or moving one by hand
        const p = s.photos.find(x => x.id === d.id), to = String(d.album || '');
        if (!p || !mktSortAlbums_(s).some(a => a.id === to) && !s.albums.some(a => a.id === to)) return { ok: false, error: 'bad_request' };
        p.album = to; p.sorted = 1;
        return mktPublic_(mktWrite_(s));
      }
      case 'delPhoto': {   // Drive photos go to Drive's trash (kept 30 days); carried-over photos are just hidden
        const p = s.photos.find(x => x.id === d.id);
        if (p) { [p.f, p.t].forEach(fid => { try { DriveApp.getFileById(fid).setTrashed(true); } catch (e) {} }); s.photos = s.photos.filter(x => x.id !== d.id); }
        else if (d.id && s.hidden.indexOf(d.id) < 0) s.hidden.push(String(d.id).slice(0, 60));
        return mktPublic_(mktWrite_(s));
      }
    }
    return { ok: false, error: 'bad_request' };
  } finally { lock.releaseLock(); }
}

// Faster uploads (Alexandra, Oct 24 2026): the photo goes into Drive before the lock, so several can go up at once;
// the lock is held only for the moment it takes to add the photo to the list.
function mktAddPhoto_(d) {   // {album, data:<base64 jpeg>, thumb:<base64 jpeg>, w, h, type}
  if (!d.data || !d.album) return { ok: false, error: 'bad_request' };
  const folder = mktFolder_(), id = 'p' + Utilities.getUuid().replace(/-/g, '').slice(0, 14);
  const type = /^image\/(jpeg|png|webp|gif)$/.test(d.type || '') ? d.type : 'image/jpeg';
  const ext = type.split('/')[1].replace('jpeg', 'jpg');
  const full = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.data), type, id + '.' + ext));
  const thumb = d.thumb ? folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.thumb), 'image/jpeg', id + ' (small).jpg')) : full;
  const p = { id: id, album: String(d.album).slice(0, 40), w: Number(d.w) || 0, h: Number(d.h) || 0, addedAt: Date.now(), by: String(d.by || '').slice(0, 40), f: full.getId(), t: thumb.getId() };
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const s = mktRead_();
    if (s.photos.length >= 3000) { [full, thumb].forEach(f => { try { f.setTrashed(true); } catch (e) {} }); return { ok: false, error: 'too_many' }; }
    s.photos.unshift(p); mktWrite_(s);
  } finally { lock.releaseLock(); }
  return { ok: true, photo: { id: p.id, album: p.album, w: p.w, h: p.h, addedAt: p.addedAt } };
}

// {ids:[…]} -> {id: 'data:image/jpeg;base64,…'}; skips anything over 4 MB (a video with no small cover) so one big file can't stall the rest.
function mktThumbs_(s, d) {
  const out = {};
  (d.ids || []).slice(0, 40).forEach(id => { const p = s.photos.find(x => x.id === id); if (!p) return;
    try { const f = DriveApp.getFileById(d.full && p.kind !== 'video' ? p.f : p.t);
      // A video with no cover picture (iPhones don't always make one) gets Drive's own still instead (Oct 24 2026).
      const b = /^image\//.test(f.getMimeType()) && f.getSize() <= 4 * 1048576 ? f.getBlob() : d.full ? null : f.getThumbnail();
      if (b) out[id] = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) {} });
  return { ok: true, photos: out };
}

// Auto-sort (Alexandra, Oct 24 2026): after an upload Claude looks at each new photo's small copy and moves it to the
// album it fits best, so a photo added to the wrong album lands where it belongs. The page shows what moved, with Undo.
// Wedding Day Favorites albums (album.parent 'bridal') are never sorted into or out of: those are per wedding.
// Same for each person's My Work album (album.model), which shows inside Employee Content.
function mktSortKey_() { return PropertiesService.getScriptProperties().getProperty('MKT_CLAUDE_KEY') || ''; }
function mktSortAlbums_(s) {
  return [
    { id: 'branding', name: 'Hi Pretty Branding Shoot', about: 'the Hi Pretty brand photo shoot: styled model portraits, beauty and lifestyle shots, Hi Pretty products' },
    { id: 'bridal', name: 'Taffeta Bridal', about: 'weddings: brides, bridesmaids and bridal parties, wedding day hair and makeup, veils, getting-ready moments' },
    { id: 'salon', name: 'Taffeta Salon & Spa', about: 'the salon and spa: everyday hair color, cuts and styling, facials and skin care, the salon space, retail products, the team at work' }
  ].concat(s.albums.filter(a => !a.parent && !a.model).map(a => ({ id: a.id, name: a.name, about: mktRetailAbout_(a.name) })));
}
function mktRetailAbout_(name) {   // Dec 4 2026: helps auto-sort send retail bottles to the retail albums
  return name === 'Salon Retail' ? 'real photos of retail hair care products for sale: shampoo, conditioner and styling product bottles, jars and tubes (not drawings)'
    : name === 'Spa Retail' ? 'real photos of retail skin care products for sale: serums, creams, cleansers and masks in bottles and jars (not drawings)'
    : name === 'Hand-Drawn Art' ? 'hand-drawn illustrations and sketches, not photos: drawn products and bottles, people, gifts, drinks, bows, a cat' : '';
}
// Hand-Drawn Art album (Alexandra, Dec 4 2026): the drawings she can pick with Change photo. Nothing is ever sorted out of it,
// and the retail sort never moves a drawing of a bottle into Salon Retail or Spa Retail.
function mktArtAlbum_(s, id) { const a = s.albums.find(x => x.id === id); return !!(a && a.name === 'Hand-Drawn Art'); }
function mktSort_(d) {
  const key = mktSortKey_();
  if (!key) return { ok: false, error: 'nokey' };
  let s = mktRead_();
  const albums = mktSortAlbums_(s), ok = {};
  albums.forEach(a => { ok[a.id] = 1; });
  const list = (d.ids || []).slice(0, 12).map(id => s.photos.find(x => x.id === id))
    .filter(p => p && p.kind !== 'video' && !p.sorted && ok[p.album] && !mktArtAlbum_(s, p.album));
  const menu = albums.map(a => '- ' + a.id + ': ' + a.name + (a.about ? ' (' + a.about + ')' : '')).join('\n');
  const reqs = [], todo = [];
  list.forEach(p => {
    let b;
    try { const f = DriveApp.getFileById(p.t); if (f.getSize() > 4 * 1048576) return; b = f.getBlob(); } catch (e) { return; }
    todo.push(p);
    reqs.push({
      url: 'https://api.anthropic.com/v1/messages', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' },
      payload: JSON.stringify({
        model: 'claude-opus-5-5', max_tokens: 1024, fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema: {
          type: 'object', properties: { album: { type: 'string', enum: albums.map(a => a.id) }, sure: { type: 'boolean' } },
          required: ['album', 'sure'], additionalProperties: false } } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: b.getContentType() || 'image/jpeg', data: Utilities.base64Encode(b.getBytes()) } },
          { type: 'text', text: 'This photo is for Taffeta, a salon, spa and bridal hair and makeup business. Which album does it belong in?\n' + menu +
            '\n\nIt was added to "' + p.album + '". Set sure to true only if it clearly belongs in the album you pick.' }
        ] }]
      })
    });
  });
  const picks = {};
  if (reqs.length) UrlFetchApp.fetchAll(reqs).forEach((r, i) => {
    try {
      const j = JSON.parse(r.getContentText());
      if (r.getResponseCode() !== 200 || j.stop_reason === 'refusal') return;
      const t = (j.content || []).find(c => c.type === 'text');
      const a = t && JSON.parse(t.text);
      if (a && ok[a.album]) picks[todo[i].id] = a;
    } catch (e) {}
  });
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    s = mktRead_();
    const moves = [];
    todo.forEach(q => {
      const p = s.photos.find(x => x.id === q.id), a = picks[q.id];
      if (!p || !a || p.album !== q.album) return;   // someone moved or deleted it meanwhile
      p.sorted = 1;
      if (a.sure && a.album !== p.album) { moves.push({ id: p.id, from: p.album, to: a.album }); p.album = a.album; }
    });
    if (Object.keys(picks).length) mktWrite_(s);
    return Object.assign(mktPublic_(s), { moves: moves });
  } finally { lock.releaseLock(); }
}

// Retail albums (Alexandra, Dec 4 2026): "Salon Retail" (inside Salon) and "Spa Retail" (inside Spa). After the team adds
// photos or videos to a Salon or Spa album, the page sends their ids here. Claude looks at each one's small copy (a video's
// cover picture) and retail product bottles move to the right retail album. Each item is checked once (rsorted).
function mktRetailAlbums_(s) {
  const out = {};
  s.albums.forEach(a => { if (a.name === 'Salon Retail') out.salon = a.id; if (a.name === 'Spa Retail') out.spa = a.id; });
  return out;
}
function mktRetail_(d) {
  const key = mktSortKey_();
  if (!key) return { ok: false, error: 'nokey' };
  let s = mktRead_();
  const R = mktRetailAlbums_(s), targets = {};
  Object.keys(R).forEach(k => { targets[R[k]] = 1; });
  if (!Object.keys(targets).length) return Object.assign(mktPublic_(s), { moves: [] });
  const skip = id => { const a = s.albums.find(x => x.id === id); return id === 'bridal' || id === 'branding' || !!(a && (a.parent === 'bridal' || a.model || a.wid || a.name === 'Hand-Drawn Art')); };
  const list = (d.ids || []).slice(0, 12).map(id => s.photos.find(x => x.id === id))
    .filter(p => p && !p.rsorted && !targets[p.album] && !skip(p.album));
  const reqs = [], todo = [];
  list.forEach(p => {
    let b = null;
    try { const f = DriveApp.getFileById(p.t); b = /^image\//.test(f.getMimeType()) && f.getSize() <= 4 * 1048576 ? f.getBlob() : f.getThumbnail(); } catch (e) {}
    if (!b) return;
    todo.push(p);
    reqs.push({
      url: 'https://api.anthropic.com/v1/messages', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' },
      payload: JSON.stringify({
        model: 'claude-opus-5-5', max_tokens: 1024, fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema: {
          type: 'object', properties: { kind: { type: 'string', enum: ['salon', 'spa', 'none'] }, sure: { type: 'boolean' } },
          required: ['kind', 'sure'], additionalProperties: false } } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: b.getContentType() || 'image/jpeg', data: Utilities.base64Encode(b.getBytes()) } },
          { type: 'text', text: 'This ' + (p.kind === 'video' ? 'is the cover picture of a video' : 'photo is') + ' from Taffeta, a hair salon and skin care spa. ' +
            'Is its main subject a retail product that guests can buy, like a bottle, jar, tube or box of shampoo, conditioner, hair styling product or skin care, ' +
            'shown on its own, held in a hand, on a shelf, or on a product sign? Professional hair color bottles used behind the chair, nail polish, ' +
            'merch like sweatshirts, people getting services, and drawings, sketches or illustrations do NOT count.\nkind: "salon" for hair care retail, "spa" for skin or body care retail, "none" otherwise. ' +
            'Set sure to true only if it is clearly a retail product photo.' }
        ] }]
      })
    });
  });
  const picks = {};
  if (reqs.length) UrlFetchApp.fetchAll(reqs).forEach((r, i) => {
    try {
      const j = JSON.parse(r.getContentText());
      if (r.getResponseCode() !== 200 || j.stop_reason === 'refusal') return;
      const t = (j.content || []).find(c => c.type === 'text');
      const a = t && JSON.parse(t.text);
      if (a && a.kind) picks[todo[i].id] = a;
    } catch (e) {}
  });
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    s = mktRead_();
    const moves = [];
    todo.forEach(q => {
      const p = s.photos.find(x => x.id === q.id), a = picks[q.id];
      if (!p || !a || p.album !== q.album) return;   // someone moved or deleted it meanwhile
      p.rsorted = 1;
      const to = a.sure && R[a.kind];
      if (to && to !== p.album) { moves.push({ id: p.id, from: p.album, to: to }); p.album = to; }
    });
    if (Object.keys(picks).length) mktWrite_(s);
    return Object.assign(mktPublic_(s), { moves: moves });
  } finally { lock.releaseLock(); }
}

// Videos tab (Alexandra, Nov 9 2026): videos go into any Marketing Proofs album. The page sends the whole video straight to
// a Drive upload link (favUploadUrl_ in Favorites.gs); vidCheck asks Drive how much arrived and vidChunk sends the rest in pieces.
// The video is listed only once Drive has all of it. Pieces run outside the script lock.
function mktVidStart_(d) {
  const v = d.video || {}, album = String(d.album || '').slice(0, 40);
  if (!album || !(v.size > 0)) return { ok: false, error: 'bad_request' };
  if (v.size > 1024 * 1048576) return { ok: false, error: 'too_big', message: 'That video is over 1 GB. Trim it on your phone first.' };
  // Doubles (Dec 8 2026, Alexandra): the same video (same size, to the byte) already in this album is skipped.
  if (mktRead_().photos.some(p => p.kind === 'video' && p.album === album && mktVidSize_(p) === Number(v.size))) return { ok: false, error: 'dup', message: 'That video is already in this album.' };
  const folder = mktFolder_(), id = 'v' + Utilities.getUuid().replace(/-/g, '').slice(0, 14);
  const type = /^video\/[\w.+-]+$/.test(v.type || '') ? v.type : 'video/mp4';
  const ext = (String(v.name || '').match(/\.(\w{2,4})$/) || [, type === 'video/quicktime' ? 'mov' : 'mp4'])[1].toLowerCase();
  const url = favUploadUrl_({ name: id + '.' + ext, mimeType: type, parents: [folder.getId()] }, type, v.size);
  if (!url) return { ok: false, error: 'server', message: 'Drive did not take the video. Try again.' };
  const t = v.thumb ? folder.createFile(Utilities.newBlob(Utilities.base64Decode(v.thumb), 'image/jpeg', id + ' (cover).jpg')).getId() : '';
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('mktv:' + token, JSON.stringify({ url: url, size: v.size, type: type, id: id, album: album, t: t, nm: String(v.name || '').slice(0, 80), w: Number(v.w) || 0, h: Number(v.h) || 0, by: String(d.by || '').slice(0, 40) }), 21600);
  return { ok: true, token: token, url: url };
}
function mktVidCheck_(d) {
  const key = 'mktv:' + String(d.token || ''), raw = CacheService.getScriptCache().get(key);
  if (!raw) return { ok: false, error: 'expired', message: 'The upload timed out. Add the video again.' };
  const u = JSON.parse(raw);
  const r = UrlFetchApp.fetch(u.url, { method: 'put', muteHttpExceptions: true, headers: { 'Content-Range': 'bytes */' + u.size } });
  const code = r.getResponseCode();
  if (code === 308) { const m = String(r.getHeaders().Range || r.getHeaders().range || '').match(/-(\d+)$/); return { ok: true, next: m ? Number(m[1]) + 1 : 0 }; }
  if (code !== 200 && code !== 201) return { ok: false, error: 'server', message: 'Drive did not take the video. Try again.' };
  return mktVidSaved_(key, u, JSON.parse(r.getContentText()).id);
}
function mktVidChunk_(d) {
  const key = 'mktv:' + String(d.token || ''), raw = CacheService.getScriptCache().get(key);
  if (!raw) return { ok: false, error: 'expired', message: 'The upload timed out. Add the video again.' };
  const u = JSON.parse(raw);
  const bytes = Utilities.base64Decode(String(d.data || '')), start = Number(d.offset) || 0, end = start + bytes.length - 1;
  const r = UrlFetchApp.fetch(u.url, { method: 'put', contentType: u.type, payload: bytes, muteHttpExceptions: true, headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + u.size } });
  const code = r.getResponseCode();
  if (code === 308) { const m = String(r.getHeaders().Range || r.getHeaders().range || '').match(/-(\d+)$/); return { ok: true, next: m ? Number(m[1]) + 1 : end + 1 }; }
  if (code !== 200 && code !== 201) return { ok: false, error: 'server', message: 'A piece of the video did not go through. Try again.' };
  return mktVidSaved_(key, u, JSON.parse(r.getContentText()).id);
}
function mktVidSaved_(key, u, fileId) {
  CacheService.getScriptCache().remove(key);
  const p = { id: u.id, album: u.album, kind: 'video', w: u.w, h: u.h, addedAt: Date.now(), by: u.by, f: fileId, t: u.t || fileId, sorted: 1, sz: Number(u.size) || 0, nm: u.nm || '' };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(30000); const s = mktRead_(); s.photos.unshift(p); mktWrite_(s); } finally { lock.releaseLock(); }
  return { ok: true, done: true, photo: { id: p.id, album: p.album, w: p.w, h: p.h, addedAt: p.addedAt, video: true, vf: p.f } };
}

// Video size in bytes (Dec 8 2026): saved on new videos; older ones are read from Drive once and remembered for 6 hours.
function mktVidSize_(p) {
  if (p.sz) return p.sz;
  const c = CacheService.getScriptCache(), k = 'mktsz:' + p.f, hit = c.get(k);
  if (hit) return Number(hit);
  let n = 0; try { n = DriveApp.getFileById(p.f).getSize(); } catch (e) {}
  if (n) c.put(k, String(n), 21600);
  return n;
}
// {album}: every video in that album with its size, so the page can find doubles (same size = same video).
function mktVidSizes_(d) {
  const album = String(d.album || ''), out = {};
  mktRead_().photos.filter(p => p.kind === 'video' && p.album === album).forEach(p => { out[p.id] = mktVidSize_(p); });
  return { ok: true, sizes: out };
}
