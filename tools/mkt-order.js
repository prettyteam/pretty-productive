/* Newest first (Alexandra, Dec 4 2026: "i always wanna see the latest things to check off on the top").
   Runs on the Instagram tab of Marketing Proofs, on both the live Pretty Life page and the claude.ai preview.
   1. When a month ends, its posts and Stories move into Archive by themselves (November first, on Dec 4 2026).
   2. In this month, posts still waiting for a check go first, then approved ones, and past dates fold into
      "Past dates" at the bottom of each group. Weeks that are all past drop to the bottom of their account.
   3. The Posting plan opens on this month and lists every month that has posts.
   It only moves things on the screen. Post ids, checkmarks, captions and photos are never changed or saved,
   so nothing posts or re-posts because of it. */
(function(){
if(window.__mkOrder)return;window.__mkOrder=1;
var MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function pad(n){return(n<10?'0':'')+n}
function todayStr(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function monthStart(){return todayStr().slice(0,8)+'01'}
function q(sel,root){return[].slice.call((root||document).querySelectorAll(sel))}
function dates(root){return q('.post[data-date]',root).map(function(p){return p.dataset.date}).sort()}
function css(){if(document.getElementById('mk-order-css'))return;var st=document.createElement('style');st.id='mk-order-css';
 st.textContent='.mk-oldmonth{display:flex;flex-direction:column;gap:56px}'+
 '.mk-oldmonth>h2.mk-oldh{margin:0}'+
 'details.mk-past{margin-top:10px;border-top:1px dashed rgba(0,0,0,.18)}'+
 'details.mk-past>summary{cursor:pointer;padding:10px 2px;font-size:14px;color:#555250;list-style:none}'+
 'details.mk-past>summary::-webkit-details-marker{display:none}'+
 'details.mk-past>summary::after{content:" +";font-size:1.2em}details.mk-past[open]>summary::after{content:" \\2212"}'+
 'details.mk-past .post{opacity:.75}'+
 '.mk-tocheck{font-weight:400;font-size:.8em;margin-left:8px;padding:2px 8px;border:1px solid #111;white-space:nowrap}'+
 '.mk-done{font-weight:400;font-size:.8em;margin-left:8px;color:#555250;white-space:nowrap}';
 document.head.appendChild(st)}

/* 1. Past months into Archive. Posts from an old month that are still coming up (the November plan runs to Dec 9)
   stay out front, in "Still coming from November" at the top of this month, so nothing waiting to post gets hidden. */
function archiveMonths(){
 var arch=document.getElementById('m-arch');if(!arch)return;var now=new Date(),curN=now.getFullYear()*12+now.getMonth(),today=todayStr(),moved=[];
 q('.mbtn').forEach(function(b){var m=b.dataset.m,mi=MON.indexOf(m);if(mi<0)return;var box=document.getElementById('m-'+m);if(!box)return;
  var d=dates(box);if(!d.length)return;
  var own=d.filter(function(x){return +x.slice(5,7)-1===mi}),y=+(own.length?own[own.length-1]:d[d.length-1]).slice(0,4);
  if(y*12+mi>=curN)return;   // this month or later: stays
  moved.push({b:b,box:box,y:y,mi:mi})});
 if(!moved.length)return;
 var wasOpen=moved.some(function(x){return !x.box.hidden});
 moved.sort(function(a,b){return(a.y*12+a.mi)-(b.y*12+b.mi)});   // newest past month ends up at the top of Archive
 var note=arch.querySelector(':scope > p.mnote');
 var curBox=document.getElementById('m-'+MON[now.getMonth()])||q('.month').filter(function(m){return m.id!=='m-arch'&&!moved.some(function(x){return x.box===m})})[0];
 moved.forEach(function(x){var box=x.box,name=new Date(x.y,x.mi,1).toLocaleString('en-US',{month:'long'});
  /* still coming up: carry to the top of this month */
  var soon=q('.post[data-date]',box).filter(function(p){return p.dataset.date>=today});
  if(soon.length&&curBox){
   var sec=document.createElement('section');sec.className='acct mk-carry';sec.id='mk-carry-'+MON[x.mi];
   var h=document.createElement('h2');h.textContent='Still coming from '+name;sec.appendChild(h);
   var n=document.createElement('p');n.className='note';n.textContent='These were planned in '+name+' but post on the dates shown, so they stay up here until their day passes.';sec.appendChild(n);
   [['Posts',soon.filter(function(p){return !p.classList.contains('story')}),'posts'],['Stories',soon.filter(function(p){return p.classList.contains('story')}),'stories']].forEach(function(r){
    if(!r[1].length)return;var h3=document.createElement('h3');h3.textContent=r[0];var g=document.createElement('div');g.className=r[2];
    r[1].sort(function(a,b){return a.dataset.date<b.dataset.date?-1:a.dataset.date>b.dataset.date?1:0}).forEach(function(p){g.appendChild(p)});sec.appendChild(h3);sec.appendChild(g)});
   var first=curBox.querySelector(':scope > section.acct');curBox.insertBefore(sec,first||null)}
  box.classList.remove('month');box.classList.add('mk-oldmonth');box.hidden=false;box.removeAttribute('hidden');
  var hh=document.createElement('h2');hh.className='mk-oldh';hh.textContent=name+' '+x.y;
  var p=document.createElement('p');p.className='note mnote';p.textContent=name+' moved here on its own when the month ended. Every checkmark, photo and caption edit is kept.';
  box.insertBefore(p,box.firstChild);box.insertBefore(hh,box.firstChild);
  var nav=box.querySelector(':scope > nav');if(nav)nav.remove();
  if(note&&note.nextSibling)arch.insertBefore(box,note.nextSibling);else arch.insertBefore(box,arch.firstChild);
  x.b.remove()});
 if(note)note.textContent='Older posts and Stories, newest month first. Approvals and edits are saved as they were.';
 var ab=document.querySelector('.mbtn[data-m="arch"]');
 if(wasOpen||!q('.month').some(function(m){return !m.hidden})){
  var cur=document.querySelector('.mbtn[data-m="'+MON[now.getMonth()]+'"]')||q('.mbtn').filter(function(b){return b.dataset.m!=='arch'})[0]||ab;
  if(cur)cur.click()}
}

/* 2. Waiting first, past dates folded at the bottom */
function okOf(p){var c=p.querySelector('.okb');return !!(c&&c.checked)}
function sortBox(box,today){
 var past=box.nextElementSibling&&box.nextElementSibling.classList.contains('mk-past')?box.nextElementSibling:null;
 var items=q(':scope > .post',box).concat(past?q('.mk-pastgrid > .post',past):[]);
 if(!items.some(function(p){return p.dataset.date}))return null;
 var rank=function(p){var d=p.dataset.date;if(d&&d<today)return 2;return okOf(p)?1:0};
 var withIdx=items.map(function(p,i){if(p.dataset.mkI==null)p.dataset.mkI=i;return{p:p,r:rank(p),i:+p.dataset.mkI}});
 withIdx.sort(function(a,b){return a.r-b.r||a.i-b.i});
 var old=withIdx.filter(function(x){return x.r===2});
 withIdx.filter(function(x){return x.r<2}).forEach(function(x){box.appendChild(x.p)});
 if(old.length){
  if(!past){past=document.createElement('details');past.className='mk-past';past.appendChild(document.createElement('summary'));
   var g=document.createElement('div');g.className=box.className+' mk-pastgrid';past.appendChild(g);box.parentNode.insertBefore(past,box.nextSibling)}
  var grid=past.querySelector('.mk-pastgrid');old.forEach(function(x){grid.appendChild(x.p)});
  past.querySelector('summary').textContent='Past dates ('+old.length+')';
 }else if(past)past.remove();
 box.hidden=!withIdx.some(function(x){return x.r<2});
 return{wait:withIdx.filter(function(x){return x.r===0&&x.p.dataset.date}).length,live:withIdx.filter(function(x){return x.r<2}).length}
}
/* a week is its folded block (live page) or its heading plus what follows it (preview) */
function groups(sec){var out=[],cur=null;
 q(':scope > *',sec).forEach(function(el){
  if(el.tagName==='DETAILS'&&el.classList.contains('wk')){cur=null;out.push({head:el,els:[el],fold:el});return}
  if(el.tagName==='H3'){cur={head:el,els:[el]};out.push(cur);return}
  if(el.tagName==='H2'){cur=null;return}
  if(cur)cur.els.push(el)});
 return out}
var firstRun=true;
function order(){
 var panel=document.getElementById('p-social');if(!panel)return;var today=todayStr();
 q('.month',panel).forEach(function(mo){if(mo.id==='m-arch')return;
  q('section.acct',mo).forEach(function(sec){
   var gs=groups(sec),moveDown=[];
   gs.forEach(function(g){var wait=0,live=0,any=false;
    g.els.forEach(function(el){q('.posts,.stories',el).concat(el.matches&&el.matches('.posts,.stories')?[el]:[]).forEach(function(b){
     if(b.classList.contains('mk-pastgrid'))return;var r=sortBox(b,today);if(r){any=true;wait+=r.wait;live+=r.live}})});
    if(!any)return;
    var sum=g.fold?g.fold.querySelector('summary'):g.head;
    q('.mk-tocheck,.mk-done',sum).forEach(function(x){x.remove()});
    var t=document.createElement('span');
    if(wait){t.className='mk-tocheck';t.textContent=wait+' to check'}else if(!live){t.className='mk-done';t.textContent='past'}
    if(t.className)sum.appendChild(t);
    g.wait=wait;if(!live)moveDown.push(g)});
   moveDown.forEach(function(g){g.els.forEach(function(el){sec.appendChild(el)})});   // all-past weeks go to the bottom
   if(firstRun){var top=gs.filter(function(g){return g.fold&&g.wait})[0];if(top)top.fold.open=true}
  })});
 firstRun=false;
}

/* 3. Posting plan: this month first */
function planMonths(){
 var sel=document.getElementById('planm');if(!sel||sel.dataset.mk)return;sel.dataset.mk=1;
 var cur=todayStr().slice(0,7),seen={};
 q('.post[data-date]').forEach(function(p){var m=p.dataset.date.slice(0,7);if(m>='2026-11')seen[m]=1});
 seen[cur]=1;
 var ms=Object.keys(seen),up=ms.filter(function(m){return m>=cur}).sort(),past=ms.filter(function(m){return m<cur}).sort().reverse();
 var arch=q('option',sel).filter(function(o){return o.value==='arch'})[0];
 q('option',sel).forEach(function(o){if(o.value!=='arch')o.remove()});
 var label=function(m){return new Date(+m.slice(0,4),+m.slice(5,7)-1,1).toLocaleString('en-US',{month:'long',year:'numeric'})};
 up.concat(past).forEach(function(m){var o=document.createElement('option');o.value=m;o.textContent=label(m)+(m<cur?' (past)':'');sel.insertBefore(o,arch||null)});
 if(arch)arch.textContent='Archive (Oct 2026)';
 sel.value=cur;sel.dispatchEvent(new Event('change'));
}

var t=0;function run(){clearTimeout(t);t=setTimeout(function(){try{css();archiveMonths();order();planMonths()}catch(e){console.warn('mk-order',e)}},80)}
window.mkOrder=run;
/* sort again when the saved checkmarks arrive (not on each tap, so nothing jumps while you check things off) */
if(window.MK&&MK.onState)MK.onState(run);
else if(typeof apply==='function'){var _a=apply;apply=function(){_a.apply(this,arguments);run()}}
run();
})();
