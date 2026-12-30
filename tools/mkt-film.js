/* Filming Needed: Upload button + Music box (Dom via Alexandra, Dec 8 2026).
   "on the section that says filming needed - can there be an upload button directly on the proof of that post for dom
   to upload straight from her phone to the post not an album" and "note the music and then you add the song into it".
   Runs on BOTH the live Pretty Life page (/mkt/, loaded from this file) and the claude.ai Marketing Proofs copy (inlined).

   1. Every post that still says "Needed before it can post" gets a black Upload button right on the proof.
      Dom taps it, picks a video or photo on her phone, and it goes straight onto spot 1 of THAT post.
      (It is also kept in the account's album behind the scenes, so nothing is ever lost.)
      After it saves, the post shows "Filmed" instead of the needed line, and its OK box is ticked so it stays on
      the auto-poster list. Uploading again replaces it.
   2. Every Reel (and every Filming Needed post) gets a Music box. Dom types the song she wants and taps Save music.
      Saved as text 'music:<post id>'. The auto-poster can't pick songs from Instagram's music list, so Claude mixes
      free-to-use music that sounds like her pick into the video before it posts, and writes what it added as
      'musicdone:<post id>' (shown under the box). For the real song, the Reel gets posted by hand in the Instagram app.
   Live saves: MK.api('save') (Google Drive, same as captions). Upload: MK.swapFile (mkt/index.html, same path as
   Change photo > Use a photo or video from my phone, up to 1 GB). Proofs: edits.json (E) + window.pfUpload. */
(function(){
if(window.__mkFilm)return;window.__mkFilm=1;
var LIVE=!!(window.MK&&window.MK.api);
function q(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function pid(p){return p.id.slice(5)}
function txt(){return LIVE?((MK._state&&MK._state.edits&&MK._state.edits.text)||{}):((typeof E!=='undefined'&&E&&E.text)||{})}
function needs(p){return p.querySelector('p.needs')}   // may sit inside the folded 'More' part (div.rest)
function isFilm(p){return !!needs(p)}
function top(p){return p.querySelector('.strip')||p.querySelector('.reelv')||p.querySelector('h4')}   // always-visible part of the card
function isReel(p){return /reel/i.test(p.dataset.fmt||'')||!!p.querySelector('.chip.reel')}
function filled(p){var id=pid(p);
  if(LIVE){var t=txt();return Object.keys(t).some(function(k){return k.indexOf('img:'+id+':')===0&&t[k]})}
  var e=(typeof E!=='undefined'&&E)||{};return !!((e.text||{})['film:'+id]||Object.keys(e.img||{}).some(function(k){return k.indexOf(id+':')===0}))}

function css(){if(document.getElementById('mk-film-css'))return;var st=document.createElement('style');st.id='mk-film-css';st.textContent=
 '.mk-film{display:flex;flex-direction:column;gap:8px;margin:6px 0 2px;padding:12px;border:1px solid var(--ink,#111);background:var(--paper,#fffdf8)}'
 +'.mk-film .mk-fl{margin:0;font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}'
 +'.mk-up{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:600;font-size:16px;padding:12px 18px;min-height:48px;'
 +'background:var(--ink,#111);color:var(--paper,#fffdf8);cursor:pointer;position:relative;align-self:stretch;text-align:center;border:0}'
 +'.mk-up input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}'
 +'.mk-up:focus-within{outline:2px solid var(--gold,#8b6b4c);outline-offset:2px}.mk-up[aria-disabled=true]{opacity:.5;pointer-events:none}'
 +'.mk-pick{font:inherit;font-size:15px;font-weight:600;padding:10px 16px;min-height:44px;border:1px solid var(--ink,#111);background:none;color:var(--ink,#111);cursor:pointer;align-self:stretch}'
 +'.mk-upm{margin:0;font-size:14px;line-height:1.4}.mk-upm:empty{display:none}.mk-upm.err{color:#8b2f2f;font-weight:600}.mk-upm.ok{color:#2e6b3a;font-weight:600}'
 +'.post.mk-filmed p.needs{text-decoration:line-through;opacity:.55}.mk-film .mk-what{margin:0;font-size:14px;line-height:1.4}.post.mk-filmed .mk-film .mk-what{display:none}'
 +'.mk-fstrip img[src=""],.mk-fstrip img:not([src]){display:none}.mk-fstrip{display:block!important}.mk-fstrip img{width:100%;max-width:420px;display:block}'
 +'.mk-fdone{margin:0;font-size:14px;font-weight:600;color:#2e6b3a}'
 +'.mk-mus{display:flex;flex-direction:column;gap:6px;margin:6px 0 2px}'
 +'.mk-mus label{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;margin:0}'
 +'.mk-mus input{font:inherit;font-size:16px;width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line,#ccc);background:#fff;color:var(--ink,#111)}'
 +'.mk-mus .mk-mrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}'
 +'.mk-mus button{font:inherit;font-size:14px;padding:8px 14px;min-height:40px;border:1px solid var(--ink,#111);background:none;color:var(--ink,#111);cursor:pointer}'
 +'.mk-mus .mk-mst{font-size:13px}.mk-mus .mk-mtip{margin:0;font-size:13px;line-height:1.45;color:var(--soft,#5c5c5c)}'
 +'.mk-mus .mk-madd{margin:0;font-size:13px;font-weight:600}.mk-mus .mk-madd:empty{display:none}';
 document.head.appendChild(st)}

/* Upload */
function say(box,t,k){var m=box.querySelector('.mk-upm');m.className='mk-upm'+(k?' '+k:'');m.textContent=t}
function why(e){var c=e&&(e.why||e.code||e.message)||'';
  if(c==='offline')return'No connection. Check your Wi-Fi, then tap Upload again.';
  if(c==='not_ready')return'This page is still opening. Wait a few seconds, then tap Upload again.';
  if(c==='too_long'||c==='over')return'That video is too long for this page. Open Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/) and tap Upload there. It takes big videos.';
  if(c==='cant_read')return'That video would not open here. Try it from your iPhone, or upload it on Pretty Life Marketing.';
  if(c==='stalled')return'The video stopped while getting ready. Keep this page open and the screen on, then tap Upload again.';
  if(c==='not_writer'||c==='not_granted')return'This view can only look, not save. Open it from your own claude.ai sign-in.';
  /* Dec 11 2026 (Dom: "unsupported_type ... Check your Wi-Fi"): say the real reason, never blame Wi-Fi for a file problem. */
  if(c==='unsupported_type')return'This page can’t take that kind of video file. Upload it on Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/). It takes every iPhone video.';
  if(c==='no_shrink'||c==='no_play'||c==='shrink')return'This phone could not get that video ready here. Upload it on Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/). It takes every iPhone video.';
  if(c==='too_large')return'That file is too big for this page. Upload it on Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/). It takes big videos.';
  if(c==='quota_or_state')return'This page has no room for more videos right now. Upload it on Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/).';
  if(c==='rate_limited')return'Too many uploads at once. Wait one minute, then tap Upload again.';
  return'That did not upload'+(c?' (code: '+c+')':'')+'. Wait a minute and tap Upload again. If it still fails, upload it on Pretty Life Marketing (prettyteam.taffetadesign.com/mkt/).'}
function tick(p){var id=pid(p),c=p.querySelector('.okb');
  if(LIVE)return MK.api('save',{text:{},ok:{[id]:true}}).then(function(s){MK.applyState(s)}).catch(function(){return MK.api('save',{text:{},ok:{[id]:true}}).then(MK.applyState).catch(function(){})});
  if(typeof E!=='undefined'&&E){E.ok=E.ok||{};E.ok[id]=true;if(c){c.checked=true;if(typeof markOk==='function')markOk(c)}}
  return Promise.resolve()}
function proofsUpload(p,f,box){var id=pid(p),vid=/^video\//.test(f.type||'')||/\.(mov|mp4|m4v|webm)$/i.test(f.name||'');
  if(typeof window.pfUpload!=='function')return Promise.reject({code:'not_ready'});
  window.pfMsgHook=function(t){say(box,t)};
  say(box,vid?'Getting your video ready… keep this page open.':'Adding your photo…');
  var album=/wedding|bridal/i.test(p.dataset.acct||'')?'bridal':'salon';
  try{sessionStorage.setItem('mk-up',id)}catch(e){}   // if the page reloads in the middle, it can say so
  var done=function(){try{sessionStorage.removeItem('mk-up')}catch(e){}};
  return window.pfUpload(f,album,id).then(function(r){window.pfMsgHook=null;done();
    E.img=E.img||{};E.text=E.text||{};
    if(r.video){if(r.poster)E.img[id+':0']='/_blob/'+r.poster;E.text['film:'+id]='/_blob/'+r.asset}
    else{E.img[id+':0']='/_blob/'+r.asset;E.text['film:'+id]='photo'}
    E.ok=E.ok||{};E.ok[id]=true;var c=p.querySelector('.okb');if(c){c.checked=true;if(typeof markOk==='function')markOk(c)}
    if(typeof apply==='function')apply();setDirty(true);say(box,'Saving…');
    /* The upload is already kept with this post's id on its album item, so a failed page save can't lose it (Dec 30 2026). */
    return window.pfSave().catch(function(){}).then(function(){return r.video})},function(e){window.pfMsgHook=null;done();throw e})}
function picked(p,box,f){var lab=box.querySelector('.mk-up');lab.setAttribute('aria-disabled','true');
  var job=LIVE?MK.swapFile(p,f).then(function(ok){if(!ok)throw{code:'see_box'};return tick(p)}):proofsUpload(p,f,box);
  job.then(function(){say(box,'✓ Saved. It is ticked OK for the auto-poster.','ok');paint()},
    function(e){say(box,e&&e.code==='see_box'?'It did not save. The box that opened says why. Tap Upload to try again.':why(e),'err')})
   .then(function(){lab.removeAttribute('aria-disabled')})}
/* Posts that were only an idea have no picture yet: give them an empty picture spot, so the upload shows on the card
   (and Change photo / the auto-poster sync find it as spot 1). It stays hidden until something is uploaded. */
function addSpot(p){if(p.querySelector('.strip img'))return;var h=p.querySelector('h4');if(!h)return;
  var s=document.createElement('div');s.className='strip mk-fstrip';var im=document.createElement('img');im.alt='';im.setAttribute('src','');s.appendChild(im);h.after(s)}
function addUpload(p){if(p.querySelector('.mk-film'))return;addSpot(p);
  var box=document.createElement('div');box.className='mk-film';
  box.innerHTML='<p class="mk-fl">Filming Needed</p><p class="mk-what"></p><label class="mk-up"><span class="mk-upt">Upload video or photo</span><input type="file" accept="video/*,image/*"></label>'+(LIVE&&MK.swapOpen?'<button type="button" class="mk-pick">Pick from my albums</button>':'')+'<p class="mk-fdone" hidden></p><p class="mk-mtip mk-other" style="margin:0;font-size:13px;line-height:1.45;color:var(--soft,#5c5c5c)"></p><p class="mk-upm" role="status" aria-live="polite"></p>';
  var inp=box.querySelector('input'),lab=box.querySelector('.mk-up');
  lab.addEventListener('click',function(){try{if(window.pfPrime)window.pfPrime(1)}catch(e){}});   // iPhone: sound + player switched on during the tap
  inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];inp.value='';if(f)picked(p,box,f)});
  /* Dec 10 2026: a video already added to an album goes on the post from here (no second upload). */
  var pk=box.querySelector('.mk-pick');if(pk)pk.addEventListener('click',function(){say(box,'');MK.swapOpen(p,function(){tick(p).then(function(){say(box,'✓ Saved. It is ticked OK for the auto-poster.','ok');paint()})})});
  box.querySelector('.mk-what').textContent=needs(p).textContent.replace(/^\s*Needed before it can post:\s*/i,'');
  var at=top(p);if(at)at.after(box);else p.appendChild(box)}

/* Music */
function addMusic(p){if(p.querySelector('.mk-mus'))return;var id=pid(p);
  var box=document.createElement('div');box.className='mk-mus';
  box.innerHTML='<label for="mk-m-'+id+'">Music</label><input id="mk-m-'+id+'" type="text" maxlength="200" placeholder="Song you want, for example: Rich Girl, Hall &amp; Oates">'
   +'<div class="mk-mrow"><button type="button">Save music</button><span class="mk-mst" role="status" aria-live="polite"></span></div>'
   +'<p class="mk-madd"></p>'
   +'<p class="mk-mtip">Tip: the auto-poster can’t use Instagram’s song list. So Claude adds free music that sounds like your song into the video before it posts. Want the real song? Post this Reel by hand in the Instagram app and pick the song there.</p>';
  var inp=box.querySelector('input'),b=box.querySelector('button'),stl=box.querySelector('.mk-mst');
  inp.addEventListener('input',function(){inp.dataset.dirty='1';stl.textContent='Not saved yet'});
  b.addEventListener('click',function(){var v=inp.value.trim(),k='music:'+id;b.disabled=true;stl.textContent='Saving…';
    var job;if(LIVE)job=MK.api('save',{text:{[k]:v},ok:{}}).then(function(s){MK.applyState(s)});
    else{E.text=E.text||{};if(v)E.text[k]=v;else delete E.text[k];setDirty(true);job=window.pfSave()}
    job.then(function(){delete inp.dataset.dirty;stl.textContent=v?'✓ Saved':'✓ Cleared'},function(e){stl.textContent=e&&e.message==='offline'?'No connection. Try again in a moment.':e&&e.code==='conflict'?'Someone else saved first. When the page opens again, tap Save at the top.':'Could not save. Try again.'})
     .then(function(){b.disabled=false})});
  var at=p.querySelector('.mk-film')||top(p);if(at)at.after(box);else p.appendChild(box)}

function paint(){var t=txt();
  q('.post[id^="post-"]').forEach(function(p){var id=pid(p);
    var box=p.querySelector('.mk-film');if(box){var f=filled(p);p.classList.toggle('mk-filmed',f);
      box.querySelector('.mk-fl').textContent=f?'Filmed':'Filming Needed';
      box.querySelector('.mk-upt').textContent=f?'Upload a different one':'Upload video or photo';
      var d=box.querySelector('.mk-fdone');d.hidden=!f;var fv=t['film:'+id]||'';d.textContent=f?(/^\/_blob\//.test(fv)?'\u2713 Your video is on this post (the picture is its cover).':'\u2713 Your upload is on this post.'):''}
    if(box){box.querySelector('.mk-other').textContent=f?'':LIVE?'Added it on the claude.ai Marketing Proofs page? It is safe there, but it does not show here right away.':'Added it on Pretty Life Marketing? It is safe there, but it does not show here right away.';
      var w=p.querySelector('.who.app');if(w){if(!w.dataset.o)w.dataset.o=w.textContent;w.textContent=f?'Filmed. The auto-poster will post this one. Please do not post it by hand too.':w.dataset.o}}
    var m=p.querySelector('.mk-mus');if(m){var inp=m.querySelector('input');if(!inp.dataset.dirty&&document.activeElement!==inp)inp.value=t['music:'+id]||'';
      var a=t['musicdone:'+id];m.querySelector('.mk-madd').textContent=a?'♪ Added to the video: '+a:''}})}

function init(){css();
  q('article.post[id^="post-"]').forEach(function(p){if(isFilm(p))addUpload(p);if(isFilm(p)||isReel(p))addMusic(p)});
  paint();
  if(LIVE)MK.onState(paint);
  else if(typeof apply==='function'){var _a=apply;apply=function(){_a();paint()}}}
/* Proofs: only people who can save see the boxes (same as Change photo). Live: everyone signed in to the page. */
if(LIVE)init();
else(async function(){var a=null;try{a=await claude.use('artifact')}catch(e){}if(a)init()})();
})();
