/* Extension Quote & Receipt PDF for the front desk (Alexandra, Dec 9 2026: "can you create something to show on a pdf
   in the front desk for the pdf we txt her ... basically the extension card").
   The desk types the guest's name, picks Quote or Receipt, fills the lines (hair, application, kit, or any special-order
   hair like BOHYME), and taps Text the PDF. Same half-letter Taffeta look as the aftercare PDFs, made on the iPad with
   jsPDF. Needs g/aftercare.js (acLib, acLogo, acScriptFont, acCopy, AC_PHONE, AC_SITE) and g/pdfview.js.
   Dec 10 2026 (Alexandra: "is there a way they can be built custom on the desk app?"): now a receipt or quote for ANY
   guest, not only extensions. Pick Salon & Spa or Extensions, pick the date, type a service or product and pick it from
   our price list (Prices tab menu + home care list, read live from g/prices.js and g/rx.js) to fill its price.
   Products add NJ sales tax (6.625%) unless the desk turns tax off. Text, email or print it from the share sheet. */
(function(){
const KEY='pp-extrx';
const KIT=['Home Maintenance Kit','Taffeta Shampoo + Extension Brush',''];
const blank=()=>({guest:'',kind:'receipt',type:'salon',date:'',tax:true,lines:[['','',''],['','',''],['','','']],dep:'',depFor:'',paid:'',how:'',note:''});
const isExt=r=>r.type!=='salon';   /* receipts saved before Dec 10 have no type: they were all extension receipts */
const TAX=0.06625;   /* NJ sales tax, on products only (services are not taxed) */
let R=null;
function load(){if(R)return R;try{R=Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){R=blank()}return R}
function save(){try{localStorage.setItem(KEY,JSON.stringify(R))}catch(e){}}
const n=v=>{const x=Number(String(v||'').replace(/[^0-9.\-]/g,''));return isNaN(x)?0:x};
const money=v=>'$'+n(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const gift=v=>/gift|free|comp/i.test(String(v||''));   /* "gift" or "gift 12": complimentary, shows its value but is never charged (Dec 9 2026) */
const cost=v=>gift(v)?0:n(v);
const used=r=>r.lines.filter(l=>(l[0]||'').trim()&&(n(l[2])>0||gift(l[2])));
const taxOf=r=>r.tax===false?0:Math.round(used(r).filter(l=>l[3]==='p').reduce((a,l)=>a+cost(l[2]),0)*TAX*100)/100;
const day=r=>{const d=r.date?new Date(r.date+'T12:00:00'):new Date();return (isNaN(d)?new Date():d).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})};
const word=r=>(isExt(r)?'Extension ':'')+(isRx(r)?'Receipt':'Quote');
const amt=v=>gift(v)?(n(v)>0?money(v)+' value, complimentary (not charged)':'Complimentary (not charged)'):money(v);
function sums(r){const sub=used(r).reduce((a,l)=>a+cost(l[2]),0), tax=taxOf(r), total=sub+tax, dep=n(r.dep), paid=n(r.paid);
  return {sub,tax,total,dep,paid,bal:Math.max(0,Math.round((total-dep-paid)*100)/100)}}
const first=r=>String(r.guest||'').trim().split(/\s+/)[0]||'';
const isRx=r=>r.kind==='receipt';

function text(r){
  const s=sums(r), f=first(r);
  return [(f?'Hi '+f+'! ':'Hi! ')+'Here is your Taffeta '+word(r).toLowerCase()+' for '+day(r)+':','',
    ...used(r).map(l=>l[0]+(l[1]?' ('+l[1]+')':'')+': '+amt(l[2])),'',s.tax?'NJ sales tax on products: '+money(s.tax):null,'Total: '+money(s.total),
    s.dep?'Deposit paid'+(r.depFor&&r.depFor.trim()?' on '+r.depFor.trim():'')+': −'+money(s.dep):null, s.paid?'Paid today'+(r.how?' ('+r.how+')':'')+': −'+money(s.paid):null,
    (s.dep||s.paid)?(s.bal>0?'Balance due: ':'Balance: ')+money(s.bal):null,
    r.note&&r.note.trim()?'\n'+r.note.trim():null,'',
    isRx(r)?'Thank you so much! 🤍':isExt(r)?'This is a suggested guideline. Your final price depends on the look you want. 💕':'This is a quote. Your final price can change with what you choose on the day. 💕'].filter(x=>x!=null).join('\n');
}

/* Half-letter page, cream ground, double frame, wreath logo, script title: same as the aftercare PDFs.
   Laid out twice: once to measure, then the spare room is shared evenly between the blocks (her even-spacing rule). */
async function pdf(r){
  const [lib,logo,script]=await Promise.all([acLib(),acLogo(),acScriptFont()]);
  const W=396,M=34,CW=W-M*2,ink=[18,18,18],soft=[95,91,85],line=[226,222,213];
  let H=612,SF='times',doc,y=0,pad=0,gaps=0;
  const mk=()=>{const d=new lib.jsPDF({unit:'pt',format:[W,H]});
    if(script){try{d.addFileToVFS('CormorantLightItalic.ttf',script);d.addFont('CormorantLightItalic.ttf','CormorantLI','italic');SF='CormorantLI'}catch(e){SF='times'}}return d};
  const s=sums(r), L=used(r), big=()=>SF==='times'?1:1.12;
  const bg=()=>{doc.setFillColor(248,246,240);doc.rect(0,0,W,H,'F');doc.setFillColor(255,255,255);doc.rect(12,12,W-24,H-24,'F');
    doc.setDrawColor(18,18,18);doc.setLineWidth(.7);doc.rect(12,12,W-24,H-24,'S');doc.setDrawColor(43,42,40);doc.setLineWidth(.3);doc.rect(17,17,W-34,H-34,'S');doc.setLineWidth(.2)};
  const foot=()=>{doc.setDrawColor(...line);doc.line(M,H-40,W-M,H-40);doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...soft);
    doc.text('Taffeta Salon & Spa  ·  219 Bellevue Ave, Hammonton NJ  ·  '+AC_PHONE+'  ·  '+AC_SITE,W/2,H-26,{align:'center'})};
  const label=t=>{gaps++;y+=pad;y+=4;doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...ink);doc.setCharSpace(1.6);
    const T=t.toUpperCase(),tw=doc.getTextWidth(T)+1.6*T.length;doc.text(T,W/2-tw/2,y+8);doc.setCharSpace(0);
    doc.setDrawColor(18,18,18);doc.setLineWidth(.4);doc.line(W/2-tw/2-30,y+5.5,W/2-tw/2-10,y+5.5);doc.line(W/2+tw/2+10,y+5.5,W/2+tw/2+30,y+5.5);doc.setLineWidth(.2);y+=22};
  const row=(a,b,amt,bold,g)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(bold?11:9.5);doc.setTextColor(...ink);
    const ls=doc.splitTextToSize(a,CW-90);ls.forEach((l,i)=>{doc.text(l,M,y+10+i*12.5)});
    if(g){const v=n(g);if(v>0){doc.setTextColor(...soft);const t=money(v),tw=doc.getTextWidth(t);doc.text(t,W-M,y+10,{align:'right'});
        doc.setDrawColor(...soft);doc.setLineWidth(.5);doc.line(W-M-tw-1,y+6.8,W-M+1,y+6.8);doc.setLineWidth(.2)}
      doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(...ink);doc.text('COMPLIMENTARY',W-M,y+(v>0?21:10),{align:'right'});
      doc.setFont('helvetica','normal');doc.setFontSize(9.5);if(v>0&&ls.length<2&&!b)y+=11}
    else doc.text(amt,W-M,y+10,{align:'right'});y+=ls.length*12.5;
    if(b){doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...soft);const bs=doc.splitTextToSize(b,CW-90);bs.forEach(l=>{doc.text(l,M,y+9);y+=11.5})}
    y+=7};
  const rule=(w)=>{doc.setDrawColor(...(w?ink:line));doc.setLineWidth(w?.6:.3);doc.line(M,y,W-M,y);doc.setLineWidth(.2);y+=8};
  const draw=()=>{
    bg(); if(logo) doc.addImage(logo,'PNG',W/2-34,24,68,68);
    y=104; doc.setFont(SF,'italic');doc.setFontSize(23*big());doc.setTextColor(...ink);
    doc.text('Your '+word(r),W/2,y+18,{align:'center'});y+=32;
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(...soft);
    const who=String(r.guest||'').trim();
    doc.text((who?'For '+who+'  ·  ':'')+day(r),W/2,y+8,{align:'center'});y+=16;
    label(isRx(r)?'What you got':isExt(r)?'Your look':'Your services');
    L.forEach((l,i)=>{if(i)rule();const g=gift(l[2]);row(l[0],g?[l[1],'Not charged'].filter(Boolean).join(' · '):l[1],money(l[2]),false,g?(n(l[2])||'0'):null)});
    if(s.tax){y+=2;rule();row('NJ sales tax on products','',money(s.tax))}
    y+=2;rule(true);row('Total','',money(s.total),true);
    if(s.dep||s.paid){
      if(s.dep) row('Deposit paid'+(r.depFor&&r.depFor.trim()?' on '+r.depFor.trim():''),'','- '+money(s.dep));
      if(s.paid) row('Paid today'+(r.how?' · '+r.how:''),'','- '+money(s.paid));
      rule();row(s.bal>0?'Balance due':'Balance','',money(s.bal),true)}
    if(r.note&&r.note.trim()){label('A note for you');doc.setFont(SF,'italic');doc.setFontSize(11*big());doc.setTextColor(...ink);
      doc.splitTextToSize(r.note.trim(),CW).forEach(l=>{doc.text(l,W/2,y+11,{align:'center'});y+=14.5});}
    gaps++;y+=12+pad;
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...soft);
    const fine=isRx(r)?(isExt(r)?'Questions about your hair or aftercare? Call or text us at '+AC_PHONE+'.':'Questions? Call or text us at '+AC_PHONE+'. We can’t wait to see you again.')
      :isExt(r)?'This is a suggested guideline. Your final price depends on the look you want. New hair orders take a $100 deposit.'
      :'This is a quote. Your final price can change with what you choose on the day. Call or text us at '+AC_PHONE+'.';
    doc.splitTextToSize(fine,CW).forEach(l=>{doc.text(l,W/2,y+9,{align:'center'});y+=12.5});
    y+=14;doc.setFont(SF,'italic');doc.setFontSize(13*big());doc.setTextColor(...ink);doc.text(isExt(r)?'Pretty Hair by Taffeta xo':'With Love, Taffeta xo',W/2,y+12,{align:'center'});y+=22;
    foot()};
  doc=mk();draw();
  /* even spacing (Dec 4 rule): the spare room is split into equal gaps below the date, above the fine print and under the sign-off */
  if(gaps){const room=Math.max(0,H-52-y);pad=room/(gaps+1);doc=mk();gaps=0;draw()}
  if(y>H-52){pad=0;H=Math.ceil(y+70);doc=mk();gaps=0;draw()}
  return doc.output('blob');
}
/* saved custom receipts open from Saved Cards and the desk Home Care list (Alexandra, Dec 9 2026) */
window.exrPdf=r=>pdf(r); window.exrFile=r=>file(r);
const file=r=>'Taffeta '+word(r)+(r.guest&&r.guest.trim()?' - '+r.guest.trim():'')+'.pdf';

/* Our price list, read live from the Prices tab menu (g/prices.js) and the home care list (g/rx.js), so it never goes stale.
   Services keep their starting price ($65+ fills 65). Products are marked 'p' so they get sales tax. */
let LIST=null, listP=null;
function grab(src,start,end){const i=src.indexOf(start);if(i<0)return null;const j=src.indexOf(end,i);if(j<0)return null;
  try{return Function('"use strict";return '+src.slice(i+start.length-1,j+end.length-1))()}catch(e){return null}}
function priceList(){
  if(LIST) return Promise.resolve(LIST); if(listP) return listP;
  const base=(window.RG_BASE||'../')+'g/';
  listP=Promise.all([fetch(base+'prices.js',{cache:'no-cache'}).then(x=>x.text()).catch(()=>''),fetch(base+'rx.js',{cache:'no-cache'}).then(x=>x.text()).catch(()=>'')]).then(([pj,rj])=>{
    const out=[], menu=grab(pj,'const PR_MENU=[','];\n')||[], ret=grab(rj,'const RX_PRICES={','};\n')||{};
    menu.forEach(g=>(g[1]||[]).forEach(([nm,pr])=>{const m=String(pr).match(/\$\s*([0-9][0-9,.]*)/);if(m&&!/^\+/.test(pr))out.push({n:nm.split(' · ')[0],d:'',p:m[1].replace(/,/g,''),t:''})}));
    ['hair','skin'].forEach(k=>(ret[k]||[]).forEach(([nm,pr])=>out.push({n:nm,d:'',p:String(pr),t:'p'})));
    LIST=out; return out});
  return listP;
}
async function send(r,how,st){
  st.textContent='Making the PDF…';
  try{const blob=await pdf(r), f=new File([blob],file(r),{type:'application/pdf'});
    if(how==='share'&&navigator.canShare&&navigator.canShare({files:[f]})){
      try{await navigator.share({files:[f],title:file(r).replace(/\.pdf$/,'')});st.textContent='Sent.'}catch(e){st.textContent=e&&e.name==='AbortError'?'':'Couldn’t open the share sheet. Try Preview.'}return}
    st.textContent='';window.pdfOverlay(blob,file(r));
  }catch(e){st.textContent='Couldn’t make the PDF. Check the Wi-Fi and try again.'}
}

const CSS=`.exr .exrseg{display:flex;gap:8px}.exr .exrseg button{all:unset;cursor:pointer;flex:1;text-align:center;border:1px solid var(--ink,#121212);border-radius:6px;padding:10px;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;background:#fff}
.exr .exrseg button[aria-pressed=true]{background:var(--ink,#121212);color:#fff}
.exr .exrl{display:grid;grid-template-columns:1fr 96px;gap:6px;padding-bottom:12px;border-bottom:1px solid var(--line,#e2ded5)}.exr .exrl .d{grid-column:1/2}
.exr .exr2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.exr textarea{font:inherit;font-size:16px;border:1px solid var(--line,#e2ded5);border-radius:6px;padding:8px 10px;background:#fbfaf7}
.exr .exrtot{display:flex;justify-content:space-between;font-size:16px;font-weight:600;border-top:2px solid var(--ink,#121212);padding-top:10px}
.exr label{display:flex;flex-direction:column;gap:4px}.exr .exr2 input{width:100%;box-sizing:border-box}.exr small{font-size:12.5px;color:var(--soft,#5f5b55)}.exr .exrp{grid-column:1/3}.exr .exrck{flex-direction:row;align-items:center;gap:8px;font-size:14px}.exr .linkb{all:unset;cursor:pointer;font-size:13px;text-decoration:underline;color:var(--soft,#5f5b55)}`;
function mount(el){
  if(!el) return;
  if(!document.getElementById('acCss')&&typeof AC_CSS!=='undefined'){const c=document.createElement('style');c.id='acCss';c.textContent=AC_CSS;document.head.appendChild(c)}
  if(!document.getElementById('exrCss')){const c=document.createElement('style');c.id='exrCss';c.textContent=CSS;document.head.appendChild(c)}
  const e=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  el.classList.add('acw','exr');
  const draw=()=>{const r=load(),s=sums(r);
    el.innerHTML=`<p style="margin:0;font-size:13.5px;color:var(--soft)">Type her name, pick <b>Receipt</b> or <b>Quote</b>, and fill in what she is getting. Start typing a service or product and tap it to fill the price. Then tap <b>Send or print the PDF</b> and pick Messages, Mail or Print.</p>
    <div class="exrseg"><button type="button" data-k="receipt" aria-pressed="${isRx(r)}">Receipt</button><button type="button" data-k="quote" aria-pressed="${!isRx(r)}">Quote</button></div>
    <div class="exrseg"><button type="button" data-t="salon" aria-pressed="${!isExt(r)}">Salon &amp; Spa</button><button type="button" data-t="ext" aria-pressed="${isExt(r)}">Extensions</button></div>
    <input data-f="guest" type="text" placeholder="Guest’s first and last name" autocomplete="off" autocapitalize="words" value="${e(r.guest)}">
    <label><small>Date</small><input data-f="date" type="date" value="${e(r.date||new Date().toLocaleDateString('en-CA'))}"></label>
    <p class="acg">What she is getting</p>
    <datalist id="exrDl"></datalist>
    ${r.lines.map((l,i)=>`<div class="exrl"><input data-l="${i}" data-c="0" list="exrDl" placeholder="${isExt(r)?'Item (e.g. BOHYME Hand-Tied Weft 22&quot;)':'Service or product (start typing)'}" value="${e(l[0])}"><input data-l="${i}" data-c="2" inputmode="decimal" placeholder="$0, or gift 12" value="${e(l[2])}">
      <input class="d" data-l="${i}" data-c="1" placeholder="Details — optional" value="${e(l[1])}">${l[3]==='p'?'<small class="exrp">Product · taxed</small>':''}</div>`).join('')}
    <button type="button" class="linkb" data-add>+ Add a line</button>${isExt(r)&&!r.lines.some(l=>l[0]===KIT[0])?' <button type="button" class="linkb" data-kit>+ Add the Home Maintenance Kit</button>':''}
    <label class="exrck"><input type="checkbox" data-tax ${r.tax===false?'':'checked'}> Add NJ sales tax on products (6.625%)</label>
    <div class="exrtot"><span>Total</span><span class="exrT">${money(s.total)}</span></div>
    <div class="exr2"><label><small>Deposit she already paid</small><input data-f="dep" inputmode="decimal" placeholder="$0" value="${e(r.dep)}"></label>
      <label><small>${isRx(r)?'Paid today':'Paid now (optional)'}</small><input data-f="paid" inputmode="decimal" placeholder="$0" value="${e(r.paid)}"></label></div>
    <input data-f="depFor" type="text" placeholder="Deposit was for (e.g. the hair extensions) — optional" value="${e(r.depFor)}">
    <input data-f="how" type="text" placeholder="Paid with (e.g. Visa, cash) — optional" value="${e(r.how)}">
    <textarea data-f="note" rows="2" placeholder="Note for her (optional)">${e(r.note)}</textarea>
    <div class="acb"><button class="acc" data-w="share">Send or print the PDF</button><button data-w="view">Preview PDF</button><button data-w="copy">Copy text</button></div>
    <p class="acst" style="min-height:1.2em;margin:0"></p>
    <button type="button" class="linkb" data-new>Start a new one</button>`;
  };
  const fill=()=>priceList().then(L=>{const dl=el.querySelector('#exrDl');if(dl&&!dl.childElementCount)dl.innerHTML=L.map(x=>`<option value="${e(x.n)}">$${e(x.p)}${x.t?' · product':''}</option>`).join('')});
  const redraw=()=>{draw();fill()};
  redraw();
  el.addEventListener('input',ev=>{const t=ev.target,r=load();
    if(t.dataset.tax!=null){r.tax=t.checked}
    else if(t.dataset.f){r[t.dataset.f]=t.value}
    else if(t.dataset.l!=null){const L=r.lines[+t.dataset.l];L[+t.dataset.c]=t.value;
      if(+t.dataset.c===0){const hit=(LIST||[]).find(x=>x.n===t.value);   /* picked from the price list: fill the price */
        if(hit){L[2]=hit.p;L[3]=hit.t;save();redraw();const nx=el.querySelector(`[data-l="${t.dataset.l}"][data-c="1"]`);if(nx)nx.focus();return}
        if(L[3]&&!(LIST||[]).some(x=>x.n===t.value&&x.t)) L[3]=''}}
    else return;
    save();const T=el.querySelector('.exrT');if(T)T.textContent=money(sums(r).total)});
  el.addEventListener('click',ev=>{const r=load(),b=ev.target.closest('button');if(!b)return;
    if(b.dataset.k){r.kind=b.dataset.k;save();redraw();return}
    if(b.dataset.t){r.type=b.dataset.t;save();redraw();return}
    if(b.hasAttribute('data-add')){r.lines.push(['','','']);save();redraw();return}
    if(b.hasAttribute('data-kit')){const i=r.lines.findIndex(l=>!(l[0]||'').trim());if(i>=0)r.lines[i]=KIT.slice();else r.lines.push(KIT.slice());save();redraw();return}
    if(b.hasAttribute('data-new')){if(!confirm('Start a new one? This clears what is on screen.'))return;R=blank();save();redraw();return}
    const st=el.querySelector('.acst');
    if(b.dataset.w==='copy') return acCopy(text(r),b,st);
    if(b.dataset.w){if(!used(r).length){st.textContent='Add at least one line with a price first.';return}send(r,b.dataset.w,st)}
  });
}
window.extReceiptMount=mount; window.extReceiptPdf=pdf;
})();
