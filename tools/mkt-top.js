/* Tidy top (Alexandra, Dec 8 2026: "the main thing we focus on is the titles ... across top",
   "plus and minus signs so it isn't big on page").
   Runs on the Instagram tab of both the live Pretty Life page and the claude.ai Marketing Proofs preview.
   1. The notes above the months (how posts work, Reels rule, growth plan, Instagram numbers, Missed box)
      go into folded + / - rows. All start folded.
   2. "Still coming from November" goes inside the "Missed & what's coming" row.
   3. Each account (Salon & Spa, Spa, Weddings, Hi Pretty, Pretty Obsessed) folds to its title with + / -.
      Tapping a title, or an account link at the top, opens it. Open/closed is remembered on this device.
   It only moves things on the screen. Checkmarks, captions and photos are never changed or saved. */
(function(){
if(window.__mkTop)return;window.__mkTop=1;
function q(s,r){return[].slice.call((r||document).querySelectorAll(s))}
var KEY='mkTopOpen';
function mem(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}}
function remember(id,open){try{var m=mem();m[id]=open?1:0;localStorage.setItem(KEY,JSON.stringify(m))}catch(e){}}
function css(){if(document.getElementById('mk-top-css'))return;var st=document.createElement('style');st.id='mk-top-css';
 st.textContent=
 '#mk-top{display:flex;flex-direction:column;gap:8px;margin:0 0 18px}'+
 'details.mk-tf{border:1px solid rgba(0,0,0,.18);background:#fffdf8}'+
 'details.mk-tf>summary{cursor:pointer;list-style:none;padding:12px 14px;font-size:15px;font-weight:600;display:flex;justify-content:space-between;align-items:center;gap:10px}'+
 'details.mk-tf>summary::-webkit-details-marker{display:none}'+
 'details.mk-tf>summary::after{content:"+";font-size:22px;line-height:1;font-weight:400}'+
 'details.mk-tf[open]>summary::after{content:"\\2212"}'+
 'details.mk-tf>.mk-in{padding:0 14px 14px}'+
 'details.mk-tf>.mk-in>.empty{border:0!important;padding:0;margin:0 0 10px;background:none!important}'+
 'details.mk-tf .mk-carry{margin-top:14px;border-top:1px dashed rgba(0,0,0,.2);padding-top:12px}'+
 'nav.mk-acnav{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px}'+
 'nav.mk-acnav a{border:1.5px solid #111;padding:10px 14px;font-weight:600;font-size:15px;text-decoration:none;color:#111;background:#fff}'+
 'section.acct>header.ah{cursor:pointer;position:relative;padding-right:40px}'+
 'section.acct>header.ah::after{content:"\\2212";position:absolute;right:6px;top:4px;font-size:28px;line-height:1}'+
 'section.acct.mk-shut>header.ah::after{content:"+"}'+
 'section.acct.mk-shut>header.ah .note,section.acct.mk-shut>header.ah .meta{display:none}'+
 'section.acct.mk-shut>:not(header.ah){display:none!important}'+
 'section.acct.mk-shut{padding-bottom:0}';
 document.head.appendChild(st)}

function fold(id,title,els){
 var d=document.getElementById(id);
 if(!d){d=document.createElement('details');d.className='mk-tf';d.id=id;
  var s=document.createElement('summary');s.textContent=title;d.appendChild(s);
  var inn=document.createElement('div');inn.className='mk-in';d.appendChild(inn)}
 var inn=d.querySelector('.mk-in');els.forEach(function(e){if(e&&e.parentNode!==inn)inn.appendChild(e)});
 return d}

function top(){
 var panel=document.getElementById('p-social');if(!panel)return;
 var months=panel.querySelector(':scope > .months');if(!months)return;
 var box=document.getElementById('mk-top');
 if(!box){box=document.createElement('div');box.id='mk-top';panel.insertBefore(box,months)}
 var lead=panel.querySelector(':scope > p.lead'),rule=panel.querySelector(':scope > p.needs'),
     plan=document.getElementById('growth-plan'),ins=document.getElementById('oct-insights'),miss=document.getElementById('missed-repost');
 var lbl=ins&&ins.querySelector('.lbl');
 var insTitle=lbl?lbl.textContent.replace(/^Newest\s+/i,''):'Instagram numbers';
 insTitle=insTitle.charAt(0).toUpperCase()+insTitle.slice(1);
 var a=fold('mk-f-plan','How posting works & the posting plan',[lead,rule,plan]),
     b=fold('mk-f-ins',insTitle,[ins]),
     c=fold('mk-f-miss','Missed & what’s coming',[miss]);
 q('section.mk-carry').forEach(function(s){c.querySelector('.mk-in').appendChild(s)});
 [a,b,c].forEach(function(d){if(d.parentNode!==box)box.appendChild(d)});
 b.querySelector('summary').textContent=insTitle;
 /* long month notes fold to "About this month" (live Pretty Life already does this; same look here) */
 q('#p-social .month p.mnote').forEach(function(nt){if(nt.closest('details'))return;
  var det=document.createElement('details');det.className='mk-tf';var sm=document.createElement('summary');sm.textContent='About this month';
  var inn=document.createElement('div');inn.className='mk-in';nt.replaceWith(det);det.appendChild(sm);det.appendChild(inn);inn.appendChild(nt)});
}

function accounts(){
 var m=mem();
 q('#p-social section.acct').forEach(function(sec){
  if(!sec.id||sec.dataset.mkTop||sec.classList.contains('mk-carry'))return;
  var h=sec.querySelector(':scope > header.ah');
  if(!h){/* "More for December" has no title bar: give it one and put it after the accounts */
   var link=document.querySelector('#p-social nav a[href="#'+sec.id+'"]');if(!link)return;
   h=document.createElement('header');h.className='ah';var dv=document.createElement('div'),h2=document.createElement('h2');h2.textContent=link.textContent;dv.appendChild(h2);h.appendChild(dv);
   sec.insertBefore(h,sec.firstChild);
   var last=q(':scope > section.acct',sec.parentNode).pop();if(last&&last!==sec)sec.parentNode.insertBefore(sec,last.nextSibling)}
  sec.dataset.mkTop=1;
  if(m[sec.id]!==1)sec.classList.add('mk-shut');
  h.addEventListener('click',function(e){if(e.target.closest('a,button,input,label,textarea'))return;
   var open=sec.classList.toggle('mk-shut')===false;remember(sec.id,open)})});
 q('#p-social nav[aria-label^="Accounts"]').forEach(function(n){n.classList.add('mk-acnav')});
}
function openFor(el){if(!el)return;var sec=el.closest&&el.closest('section.acct');if(sec&&sec.classList.contains('mk-shut')){sec.classList.remove('mk-shut');remember(sec.id,true)}
 var f=el.closest&&el.closest('details.mk-tf');if(f)f.open=true}
/* account links at the top, and "See the full card" links, open what they point to */
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
 var id=a.getAttribute('href').slice(1);if(!id)return;var t=document.getElementById(id);if(!t)return;
 if(t.matches('section.acct')){t.classList.remove('mk-shut');remember(t.id,true)}else openFor(t)},true);

var t=0;function run(){clearTimeout(t);t=setTimeout(function(){try{css();top();accounts()}catch(e){console.warn('mk-top',e)}},120)}
window.mkTop=run;
var p=document.getElementById('p-social');
if(p&&window.MutationObserver)new MutationObserver(function(ms){
 if(ms.some(function(m){return[].some.call(m.addedNodes,function(n){return n.nodeType===1&&(n.matches('section.acct')||n.querySelector&&n.querySelector('section.acct'))})}))run()
}).observe(p,{childList:true,subtree:true});
run();
})();
