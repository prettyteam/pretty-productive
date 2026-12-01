/* Weekly Inventory report (Alexandra, Oct 29 2026): the same Paired Plus Retail Inventory Report as Pretty Life's
   Inventory page, for the Front Desk app and Rose's app. The data comes from the desk script (apps-script/Inventory.gs),
   which reads the newest report in Drive, so this page updates itself each week. Staff copy: counts only, no costs
   or sales dollars. Inventory.html(D) returns the page as HTML; D is the script's reply, or null while it loads.
   D.onOrder (Oct 29 2026) = items already ordered, read each morning from the vendor order emails in info@:
   [date, store, order #, item, qty, status]. Anything on it shows "On order" instead of "Order" in the lists. */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const css='<style>.ivr{display:grid;gap:14px;max-width:640px}.ivr h1{margin:0}.ivr .ivsub{margin:-8px 0 0;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:600;color:var(--green,#2f5d46)}'
    +'.ivr p{margin:0;font-size:13.5px;color:var(--soft,#5f5b55)}.ivr details{border:1px solid var(--line,#e2ded5);border-radius:4px;background:var(--card,#fff);padding:0 14px}'
    +'.ivr summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:14px 0;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:600}.ivr summary::-webkit-details-marker{display:none}'
    +'.ivr summary .c{font-size:12px;letter-spacing:0;background:var(--bg,#f6f3ee);border-radius:10px;padding:2px 9px;font-weight:500}.ivr summary:after{content:"+";margin-left:auto;font-size:18px;font-weight:400}.ivr details[open]>summary:after{content:"–"}'
    +'.ivr .in{display:grid;gap:0;padding:0 0 12px}.ivr .in>p{padding:0 0 10px}'
    +'.ivr .ir{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.ivr .ir>span{min-width:0}.ivr .ir>.pl{flex-shrink:0}.ivr .ir small{display:block;color:var(--soft,#5f5b55);font-size:12.5px}'
    +'.ivr .pl{white-space:nowrap;font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:600;border-radius:12px;padding:4px 10px;background:#fbefdc;color:#8a5a12}.ivr .pl.b{background:#e9edf5;color:#3e4f6e}.ivr .pl.r{background:#f7e3e1;color:#8a2a22}.ivr .pl.g{background:#e3efe6;color:#2f5d46}'
    +'.ivr h3{margin:12px 0 2px;font-size:13px;font-weight:600}'
    +'.ivr details.isub{border:0;border-top:1px solid var(--line,#e2ded5);border-radius:0;padding:0;background:none}.ivr details.isub>summary{padding:12px 0;font-size:12px}.ivr details.isub .in{padding:0 0 8px}</style>';
  const n=x=>Number(x)||0, plural=(k,w)=>k+' '+w+(k===1?'':'s');
  /* "On order" matching: product names differ between the vendor email and Paired Plus, so compare the words that matter */
  const STOP=new Set(['the','and','for','with','oz','fl','ml','new','size']);
  /* Nov 28 2026 (on-the-way rule): join split brand words the same way on both sides ("Heat Bounce" = "HeatBounce") and
     ignore words like "(second size)", so the vendor's short names still match Paired Plus */
  const WJ=t=>String(t||'').toLowerCase().replace(/heat\s+bounce/g,'heatbounce').replace(/air\s+wash/g,'airwash').replace(/astro\s*lift/g,'astrolift').replace(/shmapoo/g,'shampoo').replace(/\([^)]*\)/g,' ');
  ['professional','biomimetic','hairscience','second','ltr'].forEach(w=>STOP.add(w));
  const words=t=>WJ(t).replace(/&[a-z]+;/g,' ').replace(/[\d.]+\s*(oz|ml|fl|ltr|l|g)\b/g,' ').replace(/[^a-z0-9]+/g,' ').split(' ').filter(w=>w.length>2&&!STOP.has(w));
  const size=t=>{const m=/(\d+(?:\.\d+)?)\s*(oz|fl|ml|ltr|l)\b/i.exec(String(t||''));if(!m)return 0;let v=+m[1];if(/ml/i.test(m[2]))v/=29.57;else if(/^l/i.test(m[2]))v*=33.8;return v};
  const sizeOk=(a,b)=>{const x=size(a),y=size(b);return !x||!y||Math.abs(x-y)/Math.max(x,y)<0.3};
  const day=d=>{const x=new Date(String(d)+'T12:00:00');return isNaN(x)?String(d):x.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
  function onOrder(name,list){
    const a=new Set(words(name));if(a.size<2)return null;
    /* every word of the shorter name has to be in the longer one, so "Acai Smoothing Serum" is not "Daily Smoothing Serum" */
    return (list||[]).find(o=>{if(/not listed/i.test(o[3]))return false;const b=new Set(words(o[3]));if(b.size<2)return false;const [x,y]=a.size<=b.size?[a,b]:[b,a];return [...x].every(w=>y.has(w))&&sizeOk(name,o[3])})||null;
  }
  const ooTxt=o=>'On order since '+day(o[0])+' from '+o[1]+(o[4]?' ('+o[4]+')':'');
  const row=(name,detail,pill,kind)=>'<div class="ir"><span><b>'+esc(name)+'</b>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>'+(pill?'<span class="pl'+(kind?' '+kind:'')+'">'+esc(pill)+'</span>':'')+'</div>';
  /* Dec 1 2026 (Alexandra: "nothing happens on the Needs A Look button"): every section opens and closes with our own tap handler
     (some iPad Safari versions ignore taps on a flex summary), and remembers open/closed when the page redraws every 30 seconds */
  const IVOPEN={};
  document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.ivr details>summary');if(!s)return;e.preventDefault();
    const d=s.parentElement;d.open=!d.open;if(d.dataset.ik)IVOPEN[d.dataset.ik]=d.open},true);
  const sec=(title,count,body,open)=>'<details data-ik="'+esc(title)+'"'+((title in IVOPEN?IVOPEN[title]:open)?' open':'')+'><summary>'+esc(title)+(count!=null?' <span class="c">'+count+'</span>':'')+'</summary><div class="in">'+body+'</div></details>';
  const sub=(key,title,count,body)=>'<details class="isub" data-ik="'+esc(key)+'"'+(IVOPEN[key]?' open':'')+'><summary>'+esc(title)+' <span class="c">'+esc(count)+'</span></summary><div class="in">'+body+'</div></details>';
  const left=(oh,w)=>oh<0?'Shows '+oh+', count the shelf first':oh+' on hand'+(w>0&&w<8?', about '+plural(Math.max(1,Math.round(w)),'week')+' left':'');
  function html(D,opts){
    /* Products we don't carry (Alexandra, Nov 28 2026: "remove the davines dry texture spray ... we dont carry that") */
    if(D){const NC=/davines.*dry textur/i,keep=r=>!NC.test(Array.isArray(r)?r.join(' '):String(r));D=Object.assign({},D);['reorder','outLow','negative','noCost','top','idle'].forEach(k=>{if(Array.isArray(D[k]))D[k]=D[k].filter(keep)})}
    opts=opts||{};
    /* Nov 30 2026: liters, 33 oz sizes and refills are backbar, not shelf retail, so they never ask for a Paired Plus count fix here */
    const WR=window.WhatToOrder&&WhatToOrder.WASH_RE, bk=it=>!!(WR&&WR.test(String(it||'')));
    if(D&&!D.error&&WR){D=Object.assign({},D);['reorder','outLow','negative','top','idle','noCost'].forEach(k=>{if(Array.isArray(D[k]))D[k]=D[k].filter(r=>!bk(r[1]))});
      if(Array.isArray(D.notes))D.notes=D.notes.filter(t=>!bk(t));
      if(D.glance){D.glance=Object.assign({},D.glance,{negative:(D.negative||[]).length,noCost:(D.noCost||[]).length})}}
    const head='<h1>Inventory</h1>';
    if(!D) return css+'<div class="ivr">'+head+'<p>'+(opts.err?'Couldn’t open the report right now. Check the Wi-Fi and try again.':'Opening the report…')+'</p></div>';
    if(D.error) return css+'<div class="ivr">'+head+'<p>'+(D.error==='none'?'No inventory report yet. It shows here as soon as this week’s report is saved.':'Couldn’t read the report right now. Try again in a few minutes.')+'</p></div>';
    const G=D.glance||{}, date=String(D.asOf||'').replace(/,\s*\d{4}$/,'');
    let h=css+'<div class="ivr">'+head+(opts.desk?'':'<p class="ivsub">'+n(G.reorder)+' To Reorder</p>')
      +'<p>From the Retail Inventory Report dated '+esc(date)+' (Paired Plus). '+(opts.desk?'To see what to order, use the What To Order square. ':'Reorders are suggestions only; nothing is ordered automatically. ')+'A new report comes in every week.</p>';
    /* Alexandra, Dec 1 2026: no At a Glance on the Front Desk (it only repeated the other sections) */
    if(!opts.desk) h+=sec('At a Glance',null,'<p>'+n(G.products)+' retail products and '+n(G.units)+' units on the shelf. '+n(G.out)+' items are out of stock and still selling, '+n(G.low)+' are low (under 4 weeks), and there are '+n(G.reorder)+' reorder suggestions. '
      +plural(n(G.negative),'item')+' show a negative count and '+plural(n(G.noCost),'product')+' are missing a cost in Paired Plus.</p>',true);
    /* Alexandra, Dec 1 2026: "change where it says ON ORDER to SHELF COUNT": on the Front Desk the Shelf Count list (by store,
       a count box on every row) takes the On Order spot; what's on the way is in What To Order > On The Way */
    if(opts.desk&&opts.shelf) h+=opts.shelf;
    const oo=D.onOrder||[];
    if(oo.length&&!opts.desk){const by={};oo.forEach(o=>(by[o[1]+'|'+o[2]+'|'+o[0]]||=[]).push(o));
      h+=sec('On Order',oo.length,'<p>Already ordered, from the order emails in info@. Each item drops off once it’s received, or three weeks after the order. When a box comes in, receive it in Paired Plus so the counts catch up.</p>'
        +Object.keys(by).map(k=>{const [st,num,d]=k.split('|'),its=by[k];return '<h3>'+esc(st)+' · '+esc(day(d))+(num?' · #'+esc(num):'')+(its[0][5]&&its[0][5]!=='Ordered'?' · '+esc(its[0][5]):'')+'</h3>'+its.map(o=>row(o[3],'',o[4]?'Qty '+o[4]:'','g')).join('')}).join(''),true);}
    /* Alexandra, Dec 1 2026: the Front Desk uses the What To Order square for all ordering, so no Reorder List there */
    if(!opts.desk) h+=sec('Reorder List',(D.reorder||[]).length,'<p>Biggest first. Enough for about 8 weeks at the current pace.</p>'+(D.reorder||[]).slice().sort((a,b)=>b[6]-a[6]).map(r=>{
      const [br,it,oh,ytd,d30,w,q,note]=r, cnt=oh<0||/count/i.test(note||''), oo=onOrder(br+' '+it,D.onOrder);
      return row(it,br+' · '+left(oh,w)+', '+ytd+' sold this year'+(d30?', '+d30+' in the last 30 days':'')+'.'+(oo?' '+ooTxt(oo)+'.':''),oo?'On order':cnt?'Count, then '+q:'Order '+q,oo?'g':cnt?'b':'')}).join(''));
    /* Alexandra, Dec 1 2026: "under out or low can all those things be on a drop down list per category": one closed drop-down per brand */
    {const ol=D.outLow||[], g={};ol.forEach(r=>(g[r[0]||'Other']||=[]).push(r));
     h+=sec('Out or Low',ol.length,'<p>Tap a brand to see what is out or running low.</p>'+Object.keys(g).sort((a,b)=>a.localeCompare(b)).map(b=>{const rs=g[b],out=rs.filter(r=>r[2]==='Out').length;
       return sub('Out or Low|'+b,b,rs.length+(rs.length===1?' item':' items')+(out?' · '+out+' out':''),rs.map(([br,it,st,oh,ytd,w])=>{const oo=onOrder(br+' '+it,D.onOrder);
         return row(it,(st==='Out'?'Out':left(oh,w))+', '+ytd+' sold this year.'+(oo?' '+ooTxt(oo)+'.':''),oo?'On order':st,oo?'g':st==='Out'?'r':'')}).join(''))}).join(''));}
    /* Alexandra, Dec 1 2026: on the Front Desk, Counts to Fix lives on the To Do list instead */
    if(!opts.desk) h+=sec('Counts to Fix',(D.negative||[]).length,'<p>These sold but were never received, so Paired Plus shows a negative count. Count the shelf, then fix it in Paired Plus (Inventory Adjustments).</p>'
      +(D.negative||[]).map(([br,it,oh])=>row(it,br,'Shows '+oh,'b')).join(''));
    const nc=D.noCost||[], by={};nc.forEach(r=>(by[r[0]]||=[]).push(r));
    h+=sec('Products Missing a Cost',nc.length,'<p>Their cost is blank in Paired Plus, so the inventory value reads low. Open each product in Paired Plus, type the cost from the vendor invoice or the vendor’s site, and save.'+(opts.desk?' They’re also on the To Do list so you can check them off.':'')+'</p>'
      +Object.keys(by).sort((a,b)=>a.toLowerCase()<b.toLowerCase()?-1:1).map(b=>'<h3>'+esc(b)+' ('+by[b].length+')</h3>'+by[b].map(([br,it,sku,oh,ytd])=>row(it,'SKU '+sku+' · '+oh+' on hand'+(ytd?' · '+ytd+' sold this year':''))).join('')).join(''));
    h+=sec('Best Sellers',(D.top||[]).length,'<p>By units sold this year.</p>'+(D.top||[]).map(([br,it,ytd,oh],i)=>row((i+1)+'. '+it,br+' · '+ytd+' sold · '+(oh>0?oh+' left':oh<0?'shows '+oh:'out'))).join(''));
    if((D.idle||[]).length) h+=sec('Not Selling',D.idle.length,'<p>The most stock with no sales this year. Good ones to suggest to guests or feature on the shelf.</p>'+D.idle.map(([br,it,oh])=>row(it,br+' · '+oh+' on the shelf, 0 sold this year')).join(''));
    /* Alexandra, Dec 1 2026: Needs a Look goes at the bottom */
    if((D.notes||[]).length) h+=sec('Needs a Look',D.notes.length,D.notes.map(t=>{const m=/^([^:]{3,40}):\s*(.+)$/.exec(t);const urgent=/recall/i.test(t);
      return row(m?m[1].replace(/\b\w/g,c=>c.toUpperCase()).replace(/\B\w+/g,w=>w.toLowerCase()):'',m?m[2]:t,urgent?'Urgent':/count/i.test(t)?'Count':'Ask',urgent?'r':'b')}).join(''));
    return h+'</div>';
  }
  window.Inventory={html,onOrder,ooTxt};
})();
