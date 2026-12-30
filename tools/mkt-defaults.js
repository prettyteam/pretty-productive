/* Starts-approved + tidy top (Alexandra, Dec 30 2026).
   1. "i thought there was a new rule set up where everything is auto marked as good to go that way nothing gets missed"
      and "if i dont like it i will uncheck or edit it": every Approve box on the Email and Texts tabs starts out ticked.
      Unticking one is saved as text 'nook:<id>' = '1', so it stays unticked; ticking it again clears that.
   2. "the link i just clicked for the marketing still showed old posts from november - it needs to archive all that":
      notes above the months whose newest date is more than 10 days ago (growth plan, Missed box, old Instagram
      numbers) move into Archive, in a folded "Old notes" row. Nothing is deleted.
   Runs on BOTH the live Pretty Life page (/mkt/, loaded from this file) and the claude.ai Marketing Proofs copy (inlined). */
(function(){
if(window.__mkDefaults)return;window.__mkDefaults=1;
var LIVE=!!(window.MK&&window.MK.api);
function q(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function boxes(){return q('#p-social .okb[data-p],#p-email .okb[data-p],#p-texts .okb[data-p]')}   /* Instagram too (Dec 30 2026: "already schedule it and everything for me"); Zapier posts unless nook:<id> is '1' */
function txt(){return LIVE?((MK._state&&MK._state.edits&&MK._state.edits.text)||{}):((typeof E!=='undefined'&&E&&E.text)||{})}
function isDirty(){try{return typeof dirty!=='undefined'&&dirty}catch(e){return false}}
function defaults(){if(typeof E==='undefined'||!E)return;E.ok=E.ok||{};var t=txt();
 boxes().forEach(function(c){var id=c.dataset.p;if(E.ok[id]||t['nook:'+id])return;
  E.ok[id]=true;if(LIVE){try{baseOk[id]=true}catch(e){}}
  c.checked=true;if(typeof markOk==='function')markOk(c)})}
function hook(){boxes().forEach(function(c){if(c.dataset.mkDef)return;c.dataset.mkDef=1;
 c.addEventListener('change',function(){var id=c.dataset.p,k='nook:'+id,v=c.checked?'':'1';
  if(LIVE){MK.api('save',{text:{[k]:v},ok:{}}).then(function(s){if(MK._state&&MK._state.edits)MK._state.edits.text[k]=v}).catch(function(){})}
  else{E.text=E.text||{};if(v)E.text[k]=v;else delete E.text[k];if(typeof setDirty==='function')setDirty(true)}})})}

var MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function newest(el){var l=el.querySelector('.lbl'),s=(l?l.textContent:el.textContent.slice(0,300)),best=null,now=new Date();
 (s.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}\b/g)||[]).forEach(function(m){
  var p=m.split(/\s+/),mi=MON[p[0].slice(0,3).toLowerCase()],y=now.getFullYear();if(mi>now.getMonth()+1)y--;
  var d=new Date(y,mi,+p[p.length-1]);if(!best||d>best)best=d});
 return best}
function tidy(){var arch=document.getElementById('m-arch');if(!arch)return;var cut=new Date(Date.now()-10*864e5);
 var ids=['growth-plan','missed-repost'];if(!LIVE)ids.push('oct-insights');   /* live page: the numbers box updates itself every morning */
 var old=ids.map(function(i){return document.getElementById(i)}).filter(function(el){var d=el&&newest(el);return d&&d<cut});
 if(!old.length)return;
 var f=document.getElementById('mk-oldnotes');
 if(!f){f=document.createElement('details');f.className='mk-tf';f.id='mk-oldnotes';var s=document.createElement('summary');s.textContent='Old notes (moved here when they ended)';
  var inn=document.createElement('div');inn.className='mk-in';f.appendChild(s);f.appendChild(inn);arch.insertBefore(f,arch.firstChild)}
 var inn=f.querySelector('.mk-in');
 old.forEach(function(el){el.id=el.id+'-old';inn.appendChild(el)});   /* new id: the top rows no longer pull it back */
 q('#mk-top details.mk-tf').forEach(function(d){var i=d.querySelector('.mk-in');d.hidden=!(i&&i.children.length)})}

/* "Paste this in Chrome" box (Alexandra, Dec 30 2026: "you can put the prompt for me to paste in my pretty life", "once a mth").
   The month's Flodesk/Textedly prompt is encrypted in mkt/c/prompt.bin (tools/mkt-prompt-build.py) and shown at the top
   of the Email and Texts tabs with a big Copy button. No file yet = no box. */
async function promptBox(){if(!LIVE||typeof dec!=='function'||!MK._key||document.querySelector('.mk-pbox'))return;
 var r=await fetch('c/prompt.bin?t='+Date.now(),{cache:'no-store'}).catch(function(){return null});if(!r||!r.ok)return;
 var P;try{P=JSON.parse(new TextDecoder().decode(await dec(await r.arrayBuffer())))}catch(e){return}
 if(!P||!P.text)return;
 /* X clears it for everyone (Alexandra, Dec 30 2026: "make a rule to clear it from pretty life after i x it out"); next month's file shows again */
 var dk='pdone:'+(P.file||P.month||'prompt');if(txt()[dk]==='1')return;
 if(!document.getElementById('mk-pbox-css')){var st=document.createElement('style');st.id='mk-pbox-css';st.textContent=
  '.mk-pbox{position:relative;background:#fffdf8;border:1px solid #111;padding:16px 18px;margin:0 0 22px;color:#111}'
  +'.mk-pbox .mk-px{position:absolute;top:8px;right:8px;width:40px;min-height:40px;padding:0;font-size:22px;line-height:1;border:1px solid #111;border-radius:999px;display:flex;align-items:center;justify-content:center}'
  +'.mk-pbox h3{font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:22px;margin:0 0 4px}'
  +'.mk-pbox p{margin:0 0 12px;font-size:15px;line-height:1.45}'
  +'.mk-pbox button{display:block;width:100%;min-height:52px;font-size:18px;background:#fffdf8;color:#111;border:1px solid #111;cursor:pointer}'
  +'.mk-pbox button:focus-visible{outline:2px solid #111;outline-offset:2px}'
  +'.mk-pbox details{margin-top:10px;font-size:14px}.mk-pbox pre{white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,monospace;margin:8px 0 0;max-height:260px;overflow:auto}';
  document.head.appendChild(st)}
 ['p-email','p-texts'].forEach(function(id){var pan=document.getElementById(id);if(!pan)return;
  var b=document.createElement('section');b.className='mk-pbox';
  var h=document.createElement('h3');h.textContent='Paste this in Chrome';
  var p=document.createElement('p');p.textContent=(P.month?'For '+P.month+'. ':'')+'Tap Copy. Open Chrome, open the Claude tab, paste, and press Enter. It schedules the whole month.';
  var bt=document.createElement('button');bt.type='button';bt.textContent='Copy';
  bt.addEventListener('click',function(){var done=function(){bt.textContent='Copied';setTimeout(function(){bt.textContent='Copy'},2500)};
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(P.text).then(done,function(){fallback()});else fallback();
   function fallback(){var t=document.createElement('textarea');t.value=P.text;document.body.appendChild(t);t.select();try{document.execCommand('copy');done()}catch(e){}t.remove()}});
  var d=document.createElement('details');var sm=document.createElement('summary');sm.textContent='See the prompt';var pre=document.createElement('pre');pre.textContent=P.text;d.append(sm,pre);
  var x=document.createElement('button');x.type='button';x.className='mk-px';x.setAttribute('aria-label','Done, remove this box');x.textContent='\u00d7';
  x.addEventListener('click',function(){q('.mk-pbox').forEach(function(e){e.remove()});
   MK.api('save',{text:{[dk]:'1'},ok:{}}).then(function(){if(MK._state&&MK._state.edits)MK._state.edits.text[dk]='1'}).catch(function(){})});
  b.append(x,h,p,bt,d);pan.insertBefore(b,pan.firstChild)})}

function run(){try{hook();defaults()}catch(e){console.warn('mk-defaults',e)}}
function later(){try{tidy()}catch(e){console.warn('mk-defaults tidy',e)}}
if(LIVE)MK.onState(function(){if(!isDirty())run()});
else if(typeof apply==='function'){var _a=apply;apply=function(){_a.apply(this,arguments);run()}}
run();setTimeout(run,1500);promptBox().catch(function(e){console.warn('mk-prompt',e)});setTimeout(later,3200);setTimeout(later,7000);
})();
