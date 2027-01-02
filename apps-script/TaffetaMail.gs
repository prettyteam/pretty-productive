/**
 * Taffeta Email: the ONE look for every automated email (team alerts, Dom's Day, time clock,
 * consult reminders, preview emails, to-do emails, mix emails...). Only the title and the words change.
 * Built from the Taffeta Design System: ivory page, white card with a thin double frame,
 * the wreath on top, Playfair Display title in Title Case, Libertinus Sans body, black square button,
 * the bow and our links at the bottom. Every picture and button is a link.
 *
 * taffetaEmail_({
 *   title:   'New Products Just Landed',          // the only thing that changes in the look (Title Case)
 *   eyebrow: 'Team Update',                        // optional small caps line over the title (defaults to today's date)
 *   hello:   'Hi Team,',                           // optional greeting line
 *   intro:   'Short opening words.',               // optional paragraph (string or array of paragraphs)
 *   rows:    [['Date', 'Saturday, May 2'], ...],   // optional label / value list
 *   items:   [{ name, detail, note, img, link }],  // optional list of things (products, guests, tasks)
 *   button:  ['Open The App', 'https://...'],      // optional black button
 *   outro:   'Closing words.',                     // optional soft italic note
 *   signoff: 'xo, Taffeta'                         // optional; defaults to "xo, Taffeta"
 * }) -> HTML string for MailApp/GmailApp htmlBody.
 */
var TAFFETA_MAIL = {
  site: 'https://taffetadesign.com',
  app: 'https://prettyteam.taffetadesign.com',
  logo: 'https://prettyteam.taffetadesign.com/g/logo.png',
  bow: 'https://prettyteam.taffetadesign.com/g/bridal-skin/bow.png',
  phone: '(609) 383-5504',
  sms: 'sms:+16093835504',
  ig: 'https://www.instagram.com/taffetasalonandspa/',
  ivory: '#f2f1ec', white: '#ffffff', ink: '#121212', soft: '#555250', line: '#2b2a28', hair: '#dcd6cb',
  serif: "'Playfair Display',Georgia,'Times New Roman',serif",
  sans: "'Libertinus Sans','Work Sans','Helvetica Neue',Helvetica,Arial,sans-serif"
};

function taffetaEsc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

/** Keeps the last two words together so no word sits alone on its own line (her design rule). */
function taffetaKeep_(s) {
  return taffetaEsc_(s).replace(/\s+(\S+)\s*$/, '&nbsp;$1');
}

function taffetaEmail_(o) {
  var T = TAFFETA_MAIL, e = taffetaEsc_;
  o = o || {};
  var eyebrow = o.eyebrow || taffetaToday_();
  var paras = function (x, style) {
    return [].concat(x || []).filter(Boolean).map(function (p) { return '<p style="margin:0 0 16px;' + style + '">' + e(p) + '</p>'; }).join('');
  };
  var body = 'font-family:' + T.sans + ';font-size:16px;line-height:24px;color:' + T.ink + ';';
  var label = 'font-family:' + T.sans + ';font-size:12px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:' + T.ink + ';';

  var rows = (o.rows || []).length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:8px 0 24px">'
    + o.rows.map(function (r) {
      return '<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid ' + T.hair + ';vertical-align:top;width:44%;' + label + 'font-size:11px;letter-spacing:.1em">' + e(r[0]) + '</td>'
        + '<td style="padding:10px 0;border-bottom:1px solid ' + T.hair + ';vertical-align:top;' + body + '">' + e(r[1]) + '</td></tr>';
    }).join('') + '</table>' : '';

  var items = (o.items || []).length ? o.items.map(function (it) {
    var name = it.link ? '<a href="' + e(it.link) + '" style="color:' + T.ink + ';text-decoration:none">' + e(it.name) + '</a>' : e(it.name);
    var img = it.img ? '<td width="84" style="padding:0 16px 0 0;vertical-align:top">' + (it.link ? '<a href="' + e(it.link) + '">' : '')
      + '<img src="' + e(it.img) + '" width="84" height="84" alt="' + e(it.name) + '" style="display:block;width:84px;height:84px;object-fit:cover;border:0;background:' + T.ivory + '">' + (it.link ? '</a>' : '') + '</td>' : '';
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 12px;background:' + T.ivory + '"><tr><td style="padding:16px">'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + img + '<td style="vertical-align:top">'
      + '<div style="font-family:' + T.serif + ';font-size:19px;line-height:25px;color:' + T.ink + ';margin:0 0 4px">' + name + '</div>'
      + (it.detail ? '<div style="' + label + 'font-size:11px;margin:0 0 6px">' + e(it.detail) + '</div>' : '')
      + (it.note ? '<div style="' + body + 'font-size:15px;line-height:22px;color:' + T.soft + '">' + e(it.note) + '</div>' : '')
      + '</td></tr></table></td></tr></table>';
  }).join('') : '';

  // o.button: ['Label', url] or a list of them; a third item 'outline' gives a white button with a black line.
  var btns = o.button ? (Array.isArray(o.button[0]) ? o.button : [o.button]) : [];
  // Buttons stack one under the other, all the same width, so they never squish on a phone.
  var button = btns.length ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:28px auto 8px;width:100%;max-width:320px">'
    + btns.map(function (b) {
      var solid = b[2] !== 'outline';
      return '<tr><td style="padding:5px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border:1px solid ' + T.ink + ';background:' + (solid ? T.ink : T.white) + '">'
        + '<a href="' + e(b[1]) + '" style="display:block;padding:14px 18px;font-family:' + T.sans + ';font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:' + (solid ? '#ffffff' : T.ink) + ';text-decoration:none">' + e(taffetaTitle_(b[0])) + '</a>'
        + '</td></tr></table></td></tr>';
    }).join('') + '</table>' : '';

  var outro = o.outro ? '<p style="margin:24px 0 0;font-family:' + T.serif + ';font-style:italic;font-size:15px;line-height:23px;color:' + T.soft + ';text-align:center;text-wrap:balance">' + taffetaKeep_(o.outro) + '</p>' : '';

  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">'
    + '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Work+Sans:wght@400;500&display=swap" rel="stylesheet">'
    + '<style>@media (max-width:620px){.tf-pad{padding:32px 22px !important}.tf-title{font-size:27px !important;line-height:34px !important}}</style>'
    + '<title>' + e(taffetaTitle_(o.title)) + '</title></head>'
    + '<body style="margin:0;padding:0;background:' + T.ivory + '">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + T.ivory + '"><tr><td align="center" style="padding:32px 12px">'
    // card with the thin double frame (black outside, charcoal inside)
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:' + T.white + ';border:1px solid #000000"><tr><td style="padding:5px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ' + T.line + '"><tr><td class="tf-pad" style="padding:44px 48px 40px">'
    // wreath
    + '<div style="text-align:center;margin:0 0 22px"><a href="' + T.site + '"><img src="' + T.logo + '" width="112" height="112" alt="Taffeta Salon &amp; Spa" style="display:inline-block;width:112px;height:112px;border:0"></a></div>'
    // eyebrow with dashes, title, short line
    + '<div style="text-align:center;' + label + 'margin:0 0 14px">&mdash;&mdash;&nbsp;&nbsp;' + e(eyebrow) + '&nbsp;&nbsp;&mdash;&mdash;</div>'
    + '<h1 class="tf-title" style="margin:0;text-align:center;font-family:' + T.serif + ';font-weight:400;font-size:32px;line-height:40px;color:' + T.ink + ';text-wrap:balance">' + taffetaKeep_(taffetaTitle_(o.title)) + '</h1>'
    + '<div style="width:56px;height:1px;line-height:1px;font-size:1px;background:' + T.ink + ';margin:22px auto 30px">&nbsp;</div>'
    // words
    + (o.hello ? '<p style="margin:0 0 12px;' + body + '">' + e(o.hello) + '</p>' : '')
    + paras(o.intro, body)
    + rows + items + (o.html || '') + button + outro
    + (o.signoff === '' ? '' : '<p style="margin:30px 0 0;text-align:center;font-family:' + T.serif + ';font-style:italic;font-size:19px;color:' + T.ink + '">' + e(o.signoff || 'xo, Taffeta') + '</p>')
    + '</td></tr></table></td></tr></table>'
    // footer under the card
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px"><tr><td align="center" style="padding:26px 12px 8px">'
    + '<a href="' + T.site + '"><img src="' + T.bow + '" width="70" height="36" alt="Taffeta bow" style="display:inline-block;width:70px;height:36px;border:0"></a>'
    + '<div style="margin:12px 0 6px;' + label + 'font-size:11px">Taffeta Salon &amp; Spa &nbsp;&middot;&nbsp; Hammonton, NJ</div>'
    + '<div style="font-family:' + T.sans + ';font-size:13px;line-height:20px;color:' + T.soft + '">'
    + '<a href="' + T.site + '" style="color:' + T.soft + ';text-decoration:underline">taffetadesign.com</a> &nbsp;&middot;&nbsp; '
    + '<a href="' + T.sms + '" style="color:' + T.soft + ';text-decoration:underline">' + T.phone + '</a> &nbsp;&middot;&nbsp; '
    + '<a href="' + T.ig + '" style="color:' + T.soft + ';text-decoration:underline">Instagram</a></div>'
    + (o.footerNote ? '<div style="margin:10px 0 0;font-family:' + T.sans + ';font-size:12px;color:' + T.soft + '">' + e(o.footerNote) + '</div>' : '')
    + '</td></tr></table>'
    + '</td></tr></table></body></html>';
}

/** Her Title Case rule: every word starts with a capital, except "or". Links, emails and words with numbers are left alone. */
function taffetaTitle_(s) {
  return String(s == null ? '' : s).split(/(\s+)/).map(function (w, i) {
    if (/^\s*$/.test(w) || /[@\/\d]/.test(w)) return w;
    if (i > 0 && /^or$/i.test(w)) return 'or';
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join('');
}

/** Turns URLs in already-escaped text into links. */
function taffetaLinks_(html) {
  return html.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#121212;text-decoration:underline">$1</a>');
}

/**
 * The same look for emails that are written as plain text. How the text is read:
 * - a line in ALL CAPS becomes a small section label with a thin line;
 * - a line starting with "- " or two spaces becomes a list line;
 * - a short line right before list lines becomes a small serif heading;
 * - "Label: https://..." or a link on its own line becomes a black button;
 * - links anywhere else can be tapped.
 * extra: any taffetaEmail_ options (eyebrow, hello, outro, signoff, button...).
 */
function taffetaFromText_(title, text, extra) {
  var T = TAFFETA_MAIL, e = taffetaEsc_, o = {}, k;
  for (k in (extra || {})) o[k] = extra[k];
  o.title = title;
  var body = 'font-family:' + T.sans + ';font-size:16px;line-height:24px;color:' + T.ink + ';';
  var lines = String(text || '').replace(/\r/g, '').split('\n');
  // A closing "xo, ..." (or a last line that just says "Taffeta") becomes the italic sign-off, so it isn't there twice.
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  for (var j = Math.max(0, lines.length - 3); j < lines.length; j++) {
    if (/^xo\b/i.test(lines[j].trim())) { if (o.signoff == null) o.signoff = lines.slice(j).join(' ').trim(); lines = lines.slice(0, j); break; }
  }
  if (lines.length && /^taffeta( salon (&|and) spa)?$/i.test(lines[lines.length - 1].trim())) lines.pop();
  var isItem = function (l) { return /^(\s{2,}|\s*[-•]\s)/.test(l || ''); };
  var out = [], buttons = [], para = [];
  var flush = function () {
    if (para.length) out.push('<p style="margin:0 0 16px;' + body + '">' + para.map(function (x) { return taffetaLinks_(e(x)); }).join('<br>') + '</p>');
    para = [];
  };
  lines.forEach(function (l, i) {
    var t = l.trim(), m;
    if (!t) { flush(); return; }
    if ((m = t.match(/^([^:]{2,40}):\s*(https?:\/\/\S+)$/)) || (m = t.match(/^()(https?:\/\/\S+)$/))) {
      flush();
      var lab = (m[1] || 'Open It').replace(/[.:]+$/, '');
      if (lab.length > 24) { out.push('<p style="margin:0 0 8px;' + body + '">' + e(lab) + ':</p>'); lab = 'Open It'; }
      out.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:6px auto 22px"><tr><td style="border:1px solid ' + T.ink + ';background:' + T.ink + '">'
        + '<a href="' + e(m[2]) + '" style="display:inline-block;padding:13px 24px;font-family:' + T.sans + ';font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-decoration:none">' + e(taffetaTitle_(lab)) + '</a></td></tr></table>');
      return;
    }
    if (t.length <= 60 && !/https?:/.test(t) && (/^[A-Z][A-Z0-9 &'’\/-]{2,}(\s*\(.*\))?$/.test(t))) {
      flush();
      out.push('<div style="margin:26px 0 12px;padding:0 0 8px;border-bottom:1px solid ' + T.ink + ';font-family:' + T.sans + ';font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:' + T.ink + '">' + e(t) + '</div>');
      return;
    }
    if (isItem(l)) {
      flush();
      out.push('<div style="margin:0 0 6px;padding:0 0 0 14px;' + body + 'font-size:15px;line-height:22px;color:' + T.soft + '">&middot;&nbsp; ' + taffetaLinks_(e(t.replace(/^[-•]\s*/, ''))) + '</div>');
      if (!isItem(lines[i + 1])) out.push('<div style="height:10px;line-height:10px;font-size:1px">&nbsp;</div>');
      return;
    }
    if (isItem(lines[i + 1]) && t.length <= 70) {
      flush();
      out.push('<div style="margin:12px 0 8px;font-family:' + T.serif + ';font-size:18px;line-height:24px;color:' + T.ink + '">' + taffetaLinks_(e(taffetaTitle_(t))) + '</div>');
      return;
    }
    para.push(t);
  });
  flush();
  o.html = out.join('') + (o.html || '');
  return taffetaEmail_(o);
}

/** Sends one email in the Taffeta look. opts: MailApp options (to, subject, name, replyTo, cc...) plus
 *  text (the plain words) and/or any taffetaEmail_ options. The title is the subject unless opts.title is set. */
function taffetaSend_(opts) {
  var send = {}, look = {}, k, keys = { to: 1, cc: 1, bcc: 1, subject: 1, name: 1, replyTo: 1, attachments: 1, noReply: 1, inlineImages: 1 };
  for (k in opts) (keys[k] ? send : look)[k] = opts[k];
  var title = look.title || String(send.subject || '').replace(/^TEST\s*·\s*/, '');
  delete look.title;
  var text = look.text; delete look.text;
  send.htmlBody = text != null && !look.intro && !look.rows && !look.items && !look.html
    ? taffetaFromText_(title, text, look) : (function () { look.title = title; return taffetaEmail_(look); })();
  send.body = text != null ? text : taffetaEmailText_(look);
  return MailApp.sendEmail(send);
}

function taffetaToday_() {
  var d = new Date();
  if (typeof Utilities !== 'undefined') return Utilities.formatDate(d, 'America/New_York', 'EEEE, MMMM d');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });
}

/** Plain-text twin for the email "body" (some phones show this). */
function taffetaEmailText_(o) {
  o = o || {};
  return [taffetaTitle_(o.title), '', o.hello].concat([].concat(o.intro || []),
    (o.rows || []).map(function (r) { return r[0] + ': ' + r[1]; }),
    (o.items || []).map(function (it) { return '- ' + it.name + (it.detail ? ' (' + it.detail + ')' : '') + (it.note ? ': ' + it.note : ''); }),
    o.button ? ['', o.button[0] + ': ' + o.button[1]] : [], o.outro ? ['', o.outro] : [], ['', o.signoff || 'xo, Taffeta'])
    .filter(function (x) { return x != null; }).join('\n');
}

if (typeof module !== 'undefined') module.exports = { taffetaEmail_: taffetaEmail_, taffetaEmailText_: taffetaEmailText_, taffetaFromText_: taffetaFromText_, taffetaTitle_: taffetaTitle_ };
