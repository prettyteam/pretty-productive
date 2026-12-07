/**
 * Wedding times follow the app (Alexandra, Dec 7 2026: "anytime a timeline is edited ... it needs to update across all
 * platforms"). When the office changes a wedding's start, end or arrival in the app, the wedding's own event on the
 * "Weddings at Taffeta" calendar moves to match, and the Arrival / Start / End words in its notes are rewritten.
 * Only times change: never the title, guests, place or anything else in the notes. Nothing is emailed to anyone.
 * Called from saveWedding_ with the wedding as it was saved before and as it is now.
 */
function weddingCalMove_(old, w) {
  try {
    if (!old || !w || w.mode === 'tbd' || typeof w.startMin !== 'number' || typeof w.endMin !== 'number') return;
    if (!w.date || old.date !== w.date) return;
    const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    if (w.date < today) return;
    const oArr = Number(old.arrival) || 0, nArr = Number(w.arrival) || 0;
    const oldTimed = old.mode !== 'tbd' && typeof old.startMin === 'number' && typeof old.endMin === 'number';
    if (oldTimed && old.startMin === w.startMin && old.endMin === w.endMin && oArr === nArr) return;
    const cal = CalendarApp.getCalendarById(WEDDING_CAL_ID) || CalendarApp.getCalendarsByName(WEDDING_CAL_NAME)[0];
    if (!cal) return;
    const evs = cal.getEventsForDay(Utilities.parseDate(w.date, TZ, 'yyyy-MM-dd'))
      .filter(ev => !/preview|trial/i.test(ev.getTitle() || '') && String(ev.getDescription() || '').indexOf('Made by the Taffeta Weddings app.') < 0)
      .map(ev => ({ ev: ev, title: String(ev.getTitle() || '').toLowerCase() }));
    const words = String(w.bride || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(x => x.length >= 3);
    if (!words.length || !evs.length) return;
    const last = words[words.length - 1];
    const hit = (last && evs.find(e => e.title.indexOf(last) >= 0)) || evs.find(e => words.some(x => e.title.indexOf(x) >= 0)) || calNear_(evs, words, last);
    if (!hit) return;
    const ev = hit.ev;
    if (!ev.isAllDayEvent()) {
      const mins = d => Number(Utilities.formatDate(d, TZ, 'H')) * 60 + Number(Utilities.formatDate(d, TZ, 'm'));
      const es = mins(ev.getStartTime()), ee = mins(ev.getEndTime());
      let ns, ne;
      if (!oldTimed) { ns = w.startMin - nArr; ne = w.endMin; }
      else {
        // the event starts at arrival or at the start time (whichever it used before), else it shifts by the same amount
        ns = es === old.startMin - oArr ? w.startMin - nArr : es === old.startMin ? w.startMin : es + (w.startMin - old.startMin);
        ne = ee === old.endMin ? w.endMin : ee + (w.endMin - old.endMin);
      }
      if (ne <= ns) ne = ns + 15;
      if (ns !== es || ne !== ee) ev.setTime(when_(w.date, ns), when_(w.date, ne));
    }
    const desc = String(ev.getDescription() || '');
    if (desc) {
      const t = m => { m = ((m % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const mi = m % 60, ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (mi ? ':' + ('0' + mi).slice(-2) : '') + ' ' + ap; };
      const arrive = w.startMin - nArr;
      const put = (re, val) => s => s.replace(re, (all, a, b, c) => a + val + c);
      let nd = desc;
      nd = put(/(\bArrival\s*:\s*)([^\n<\/]*?)(\s*(?=\/|\n|<|$))/gi, nArr >= 15 ? t(arrive) + ' - ' + t(arrive + 15) : t(arrive))(nd);
      nd = put(/((?:^|[\s>\/])(?:Services\s+)?Start(?:\s+time)?\s*:\s*)([^\n<\/]*?)(\s*(?=\/|\n|<|$))/gim, t(w.startMin))(nd);
      nd = put(/(\b(?:Services\s+end|End\s+time|End|Must\s+be\s+finished\s+by|Finish(?:ed)?\s+by)\s*:\s*)([^\n<\/]*?)(\s*(?=\/|\n|<|$))/gi, t(w.endMin))(nd);
      if (nd !== desc) ev.setDescription(nd);
    }
    CacheService.getScriptCache().remove('calInfo');
  } catch (e) { console.warn('weddingCalMove_ ' + e); }
}
