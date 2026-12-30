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
function boxes(){return q('#p-email .okb[data-p],#p-texts .okb[data-p]')}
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

function run(){try{hook();defaults()}catch(e){console.warn('mk-defaults',e)}}
function later(){try{tidy()}catch(e){console.warn('mk-defaults tidy',e)}}
if(LIVE)MK.onState(function(){if(!isDirty())run()});
else if(typeof apply==='function'){var _a=apply;apply=function(){_a.apply(this,arguments);run()}}
run();setTimeout(run,1500);setTimeout(later,3200);setTimeout(later,7000);
})();
