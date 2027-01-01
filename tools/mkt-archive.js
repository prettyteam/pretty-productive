/* Past months go into Archive on every tab (Alexandra, Jan 1 2027: "archive all the stuff from december" on Marketing Proofs).
   The Instagram tab already moves a finished month into its Archive button (tools/mkt-top.js). This does the same job for
   Email, Texts, Blasts & Signs and the Posting plan, by date, so it also happens by itself when January ends:
   - everything dated before this month moves into a folded "Archive" row at the bottom of its own tab;
   - things with no date (welcome text, booked brides series, rules) stay where they are;
   - the Posting plan opens on this month.
   It only moves things on the screen. Checkmarks, words and photos are never changed, saved or deleted. */
(function(){
if(window.__mkArchive)return;window.__mkArchive=1;
var MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
var NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];
var now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),1),THIS=NAMES[now.getMonth()];
function q(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function mk(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
/* newest "Dec 3" style date in the words; the page leaves the year out, so take the year that lands closest to today */
function newest(s){var best=null;
 (String(s||'').match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}/g)||[]).forEach(function(m){
  var mi=MON[m.slice(0,3).toLowerCase()],dy=+m.match(/\d+$/)[0],d=null;
  [-1,0,1].forEach(function(k){var x=new Date(now.getFullYear()+k,mi,dy);if(!d||Math.abs(x-now)<Math.abs(d-now))d=x});
  if(!best||d>best)best=d});
 return best}
function past(s){var d=newest(s);return !!d&&d<start}
function day(p){var d=p.querySelector('.day');return d?d.textContent:''}

function css(){if(document.getElementById('mk-arch-css'))return;var st=mk('style');st.id='mk-arch-css';st.textContent=
 'details.mk-arch{margin:28px 0 0}#p-blasts>details.mk-arch{margin-top:28px}'
 +'details.mk-arch h3.mk-al{margin:20px 0 6px}details.mk-arch>.mk-in>:first-child{margin-top:0}'
 +'p.mk-none{margin:14px 0 0;color:var(--soft,#5c5c5c)}';document.head.appendChild(st)}
function box(host,id){var d=document.getElementById(id);if(d)return d.querySelector('.mk-in');
 d=mk('details','mk-tf mk-arch');d.id=id;d.appendChild(mk('summary','','Archive'));var i=mk('div','mk-in');d.appendChild(i);host.appendChild(d);return i}
/* one named part inside an Archive row, made the first time it is needed */
function part(inn,key,title){var s=q(':scope > [data-part]',inn).filter(function(x){return x.dataset.part===key})[0];if(s)return s;
 s=mk('div');s.dataset.part=key;if(title)s.appendChild(mk('h3','mk-al',title));inn.appendChild(s);return s}
function none(host,on,words,before){var p=host.querySelector(':scope > .mk-none');
 if(on&&!p)host.insertBefore(mk('p','mk-none',words),before||null);else if(!on&&p)p.remove()}
/* rows of a dated table (send calendar, text calendar) */
function rows(sec,inn,title){q('table',sec).forEach(function(t,i){
 var old=q('tbody tr',t).filter(function(r){var c=r.cells[0];return c&&/^\w{3} [A-Z][a-z]{2} \d/.test(c.textContent.trim())&&past(c.textContent)});
 if(!old.length)return;var pt=part(inn(),sec.id+i,title),tb=pt.querySelector('tbody');
 if(!tb){var w=mk('div','tw'),t2=mk('table');if(t.tHead)t2.appendChild(t.tHead.cloneNode(true));tb=mk('tbody');t2.appendChild(tb);w.appendChild(t2);pt.appendChild(w)}
 old.forEach(function(r){tb.appendChild(r)})})}

function email(){var pan=document.getElementById('p-email');if(!pan)return;var inn=function(){return box(pan,'mk-arch-email')};
 q(':scope > section.acct',pan).forEach(function(sec){var h=sec.querySelector('h2'),name=h?h.textContent:'';
  q(':scope > details.wk',sec).forEach(function(w){var ps=q('.post',w);
   if(ps.length&&ps.every(function(p){return past(day(p))})){w.open=false;part(inn(),sec.id,name).appendChild(w)}});
  if(/^em-(salon|hipretty|weddings)$/.test(sec.id))none(sec,!sec.querySelector('.post'),'No '+THIS+' emails here yet.')});
 var cal=document.getElementById('em-cal');if(cal)rows(cal,inn,'Send calendar, past dates');
 /* Email Proofs is drawn again when its list changes, so its old cards stay inside its own section */
 var fx=document.getElementById('mk-fdx');if(!fx)return;
 var g=fx.querySelector(':scope > .fdg'),old=g?q(':scope > .post',g).filter(function(p){var w=p.querySelector('.fdw');return w&&past(w.textContent)}):[];
 if(old.length){var fi=box(fx,'mk-arch-fdx');fi.parentNode.querySelector('summary').textContent='Archive, past email proofs';
  var fg=fi.querySelector('.fdg');if(!fg){fg=mk('div','fdg');fi.appendChild(fg)}old.forEach(function(p){fg.appendChild(p)})}}

function texts(){var pan=document.getElementById('p-texts');if(!pan)return;var inn=function(){return box(pan,'mk-arch-texts')};
 q('#tx-drafts .post',pan).forEach(function(p){if(past(day(p))){var pt=part(inn(),'drafts','Texts'),g=pt.querySelector('.posts');
  if(!g){g=mk('div','posts');pt.appendChild(g)}g.appendChild(p)}});
 var cal=document.getElementById('tx-cal');if(cal)rows(cal,inn,'Text calendar, past dates')}

function blasts(){var pan=document.getElementById('p-blasts');if(!pan)return;
 q(':scope > section.acct',pan).forEach(function(sec){var h=sec.querySelector('h2'),m=h&&h.textContent.trim().match(/^([A-Z][a-z]+) (\d{4})$/),mi=m?NAMES.indexOf(m[1]):-1;
  if(mi<0||new Date(+m[2],mi,1)>=start)return;
  q('details.wk',sec).forEach(function(w){w.open=false});
  box(pan,'mk-arch-blasts').appendChild(sec);
  q('nav a[href="#'+sec.id+'"]',pan).forEach(function(a){a.remove()})});
 var nav=pan.querySelector(':scope > nav');if(nav)nav.hidden=!nav.children.length;
 none(pan,!pan.querySelector(':scope > section.acct'),'Nothing for '+THIS+' here yet. Older blasts and signs are in Archive.',document.getElementById('mk-arch-blasts'))}

function plan(){var pan=document.getElementById('p-plan');if(!pan)return;
 q(':scope > [id^="growth-plan"]',pan).forEach(function(g){var l=g.querySelector('.lbl'),d=l&&newest(l.textContent.replace(/\(added.*$/,''));
  if(d&&d<start)box(pan,'mk-arch-plan').appendChild(g)});
 var sel=document.getElementById('planm');if(!sel||sel.dataset.mk)return;sel.dataset.mk=1;   /* same mark as tools/mkt-order.js, so the list is built once */
 var pad=function(n){return(n<10?'0':'')+n},cur=now.getFullYear()+'-'+pad(now.getMonth()+1),seen={};seen[cur]=1;
 q('.post[data-date]').forEach(function(p){var m=p.dataset.date.slice(0,7);if(m>='2026-11')seen[m]=1});
 var ms=Object.keys(seen).sort(),arch=q('option',sel).filter(function(o){return o.value==='arch'})[0];
 q('option',sel).forEach(function(o){if(o!==arch)o.remove()});
 ms.filter(function(m){return m>=cur}).concat(ms.filter(function(m){return m<cur}).reverse()).forEach(function(m){
  var o=mk('option','',NAMES[+m.slice(5)-1]+' '+m.slice(0,4)+(m<cur?' (Archive)':''));o.value=m;sel.insertBefore(o,arch||null)});
 if(arch)arch.textContent='October 2026 (Archive)';
 sel.value=cur;sel.dispatchEvent(new Event('change'))}

/* words on the page that still named the old months */
function words(){var e=document.querySelector('.top .eyebrow');if(e&&/·/.test(e.textContent))e.textContent=e.textContent.replace(/·.*$/,'· '+THIS+' '+now.getFullYear());
 var n=document.querySelector('#m-jan .mnote');if(n&&/are in the December tab/.test(n.textContent)&&now>=new Date(2027,0,1))
  n.textContent=n.textContent.replace('are in the December tab','that are still coming are at the top, in “Missed & what’s coming”')}

/* links to something that is now in Archive open the row first */
function reveal(){var id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}var el=id&&document.getElementById(id),f=el&&el.closest('details.mk-arch');
 if(!f)return;f.open=true;var w=el.closest('details.wk');if(w)w.open=true;el.scrollIntoView()}
addEventListener('hashchange',reveal);

function run(){[css,email,texts,blasts,plan,words].forEach(function(f){try{f()}catch(e){console.warn('mk-archive',e)}})}
if(window.MK&&MK.onState)MK.onState(function(){setTimeout(run,0)});
setTimeout(function(){run();reveal()},60);setTimeout(run,2000);
})();
