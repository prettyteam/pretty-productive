/* What To Order (Alexandra, Nov 2 2026): one straightforward page for Rose's Monday inventory and ordering, and the Front Desk.
   Three lists behind big buttons: Retail (the weekly Retail Inventory Report's reorder list), Color & Backbar (the color
   report's order list, only for people who have it) and On The Way (vendor orders from the info@ order emails, with the
   arrival date when a shipping email gives one). Each order list is grouped by the store we buy it from, with that store's
   button right there. Anything already ordered leaves the order lists and shows under On The Way.
   WhatToOrder.html({inv, report, mode, logins, countsHint}) returns the page as HTML.
   inv = the desk script's ?inv reply (g/inventory.js shape), or null while it loads; report = the color report (R), or null.
   The full store page (g/ordering.js: every store, logins, Amazon lists, Rossano Ferretti) folds in at the bottom. */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* where each retail brand is bought (Alexandra, Oct 28 2026; Hot Like Me from DePasquale, Nov 16). A brand not listed here shows under "Ask Alex Where To Order". */
  /* Alexandra, Nov 28 2026: DePasquale always costs less, so anything DePasquale carries is ordered there first; another store only if DePasquale is sold out. */
  const STORE_OF=[[/k18/i,'SalonCentric'],[/davines/i,'Ethos'],[/igk/i,'DePasquale'],[/hot like me|\bhlm\b/i,'DePasquale'],[/goldwell|alter ego/i,'DePasquale'],[/brazilian blowout/i,'Paramount'],
    [/blondor|wella/i,'CosmoProf'],[/rossano|ferretti/i,'Rossano Ferretti'],
    /* Alexandra, Nov 28 2026: BR items come from BR; Cool As A Cucumber from its own website; brow pencils from Jordane (NOC Cosmetics, the shop Alyssa set up in March) */
    [/biologique|recherche|biokiss/i,'Biologique Recherche'],[/cool (as a )?cucumber/i,'Cool As A Cucumber'],[/brow pencil|brown pencil/i,'Jordane'],[/^ehp\b|easihair/i,'Easihair Pro'],
    /* Alexandra, Nov 28 2026: Oribe from Salon Alliance (Dec 2 2026: the list says ORIBE so Rose isn't confused); Aluram and Jolie from DePasquale; Kenra from SalonCentric */
    [/oribe/i,'ORIBE'],[/aluram|jolie/i,'DePasquale'],[/kenra/i,'SalonCentric'],
    /* Alexandra, Nov 28 2026: T3 tools come from Image Beauty (Kyle Eisenberg, General Manager) */
    [/\bt3\b/i,'Image Beauty']];
  const STORE_NOTE={'Image Beauty':'Order through Kyle Eisenberg, General Manager: keisenberg@imagebeauty.com · 856-335-0412 x104. Pro account is on ForStylists.'};
  const URL={DePasquale:'https://cl.depasqualesalonsystems.com',SalonCentric:'https://www.saloncentric.com',Paramount:'https://www.paramountbeauty.com',
    Ethos:'https://www.ethosbeauty.com',CosmoProf:'https://www.cosmoprofbeauty.com/login','Biologique Recherche':'https://biologiquerechercheusa.b2bwave.com/',Jordane:'https://jordane.com','Image Beauty':'https://www.forstylists.com','Easihair Pro':'https://www.easihairpro.com'};
  /* not reordered (Alexandra, Nov 28 2026): Davines dry texture spray (not carried) and Skinny Dip lip gloss (discontinued, sell what is left) */
  /* Alexandra, Nov 28 2026: all makeup except brow pencils is discontinued, and so are the Taffeta shine brush and the hats.
     They are never on a list to reorder (Keep 0); what is left stays on the shelf list until it sells out. */
  const NO_REORDER=/davines.*dry textur|skinny ?dip|^makeup (?!.*brow pencil)|^taffeta .*(eyeshadow|lip lock|shine brush|\bhat\b)/i;
  /* Backbar Products (the Shampoo Sink list; index.html uses this too) */
  const SINK=[
    ['Rossano Ferretti',['Splendido Colour Protect Shampoo','Splendido Colour Protect Conditioner','Grandioso Extra Volume Shampoo','Grandioso Volumising Conditioner','Dolce Repair Nourish Shampoo','Dolce Nourishing Mask','Intenso Moist And Smoothing Mask (Tub)']],
    ['Oribe',['Supershine Shampoo','Supershine Conditioner','Gold Lust Shampoo','Gold Lust Conditioner','Beautiful Color Shampoo','Beautiful Color Conditioner',
      'Magnificent Volume Shampoo','Magnificent Volume Conditioner','Hair Alchemy Shampoo','Hair Alchemy Conditioner','Signature Shampoo','Signature Conditioner']],
    ['K18',['Purple Foam']],
    ['Aluram',['Moisture Shampoo','Moisture Conditioner','Daily Shampoo','Daily Conditioner','Curl Shampoo','Curl Conditioner']],
    ['Davines',['NouNou Shampoo','NouNou Conditioner']],
    ['Brazilian Blowout',['Smoothing Shampoo','Smoothing Conditioner','Step 1 Cleanse Shampoo',
      /* Alexandra, Nov 28 2026: Paramount order #408902 (Frizz Free Stylist Kit x4) = 3 of each on the retail shelf + 1 of each on backbar */
      'Frizz Shield','Flash Blowout','Conceal and Tame Wand','Glass Hair']]];
  const ASK='Ask Alex Where To Order';
  const WASH_RE=/^(?=.*(shampoo|shmapoo|cond(itioner|itione)?\b))(?=.*(33(\.8)? ?oz|^33|liter|litre|\b1 ?l\b|refill))/i;
  /* Alexandra for Rose, Nov 30 2026: "can our backbar styling products be where you have the BACKBAR shampoos/conditioners".
     Backbar = the Wash Station list (SINK) + every hair product we carry on the shelf, counted again for the back room
     (same products as retail, own counts 'k:Brand|Item', Keep 3). A shelf name that is a Wash Station product (Oribe Goldlust
     Repair And Restore Shampoo = Gold Lust Shampoo) counts under its Wash Station row, so nothing shows twice. */
  const HAIR_BR=/^(aluram|brazilian blowout|davines|hot like me|igk|k18|kenra|olaplex|oribe|rossano ferretti)/i;
  const BACK_SKIP=/travel|\bsets?\b|holiday|collection|\bduo\b|\bkit\b|parfum|perfume|hand (wash|nail|cr[eè]me|cream)|showerhead|filter|brush|dryer|\biron\b|straightener|curl id|\b(1\.6|1\.69|1\.7|0\.5)(?!\d)|\b2 ?(oz|fl)\b/i;
  const lw=t=>String(t).toLowerCase().replace(/\(tub\)/g,'').replace(/magnif\w*/g,'magnif');
  const sinkOf=(br,it)=>{if(/dry sh/i.test(it))return null;const L=(SINK.find(([b])=>b===br)||[0,[]])[1],t=lw(it);
    return L.find(x=>lw(x).split(/\s+/).filter(w=>w&&w!=='and').every(w=>t.includes(w)))||null};
  /* rows: [brand, item, on hand, sold this year]; C: saved counts. Returns [[brand,[items]]] for the Styling & More section. */
  const backExtra=(rows,C)=>{C=C||{};const g={},add=(b,i)=>{(g[b]||=[]);if(g[b].indexOf(i)<0)g[b].push(i)};
    (rows||[]).forEach(([br,it,oh,ytd])=>{br=String(br||'');it=String(it||'');if(!HAIR_BR.test(br)||WASH_RE.test(it)||BACK_SKIP.test(it)||NO_REORDER.test(br+' '+it)||sinkOf(br,it))return;
      if(!(+oh>0)&&!(+ytd>0)&&!C['k:'+br+'|'+it])return;add(br,it)});
    Object.keys(C).forEach(k=>{if(k.slice(0,2)!=='k:')return;const [br,it]=k.slice(2).split('|');if(!it||(SINK.find(([b])=>b===br)||[0,[]])[1].indexOf(it)>=0)return;add(br,it)});
    return Object.keys(g).sort((a,b)=>a.localeCompare(b)).map(b=>[b,g[b].sort((x,y)=>x.localeCompare(y,'en',{sensitivity:'base'}))])};
  /* New retail just added to Paired Plus (0 on hand, 0 sold yet) still shows so the desk can count it. Alexandra, Dec 2 2026: BR Serum Vivant .3oz + 1oz */
  /* Dec 2 2026 (Adriana's request): EHP Metal Tip Hair Extension Brush + EHP Wet/Dry Detangling Brush */
  const NEW_ON_SHELF=/^biologique recherche serum vivant|^ehp (metal tip|wet.?dry detangling)/i;
  /* Rose's 2 lists, Dec 28 2026 (Alexandra, Dec 29): no longer carried on the retail shelf, so they come off the retail count list for everyone */
  const OFF_SHELF=new Set(['Oil Control Treatment Mist','Oribe Mositure Control Masque','Moisture Control Masque','Oribe Power Drops Damage Boost','Oribe Swept Up Volume Powder Spray',
    'Oribe- Free Styler Working Hairspray','Root Touch Up Spray LB','Root Touch Up Spray- Dark Brow','Rough Luxury Soft','Styling Butter Curl Enhancing Creme',
    'Beautiful Color Travel Set','Bright Blonde Radiance And Rep','Gold Lust Masque','Holiday Hair Alchemy Set','Holiday Hair Alchemy Travel','Holiday Shine And Style Travel',
    'Holiday Signature Style Set','Holiday Signature Travel Set','Oil Control Dry Shampoo Powder','Oil Control Shampoo'].map(x=>'oribe|'+x.toLowerCase()));
  /* Spa Backbar Inventory (Alexandra, Dec 10 2026: "categorized by BR, Brow Code, Intensive, Cool As A Cucumber, Supplies" + "Wax as a title").
     What the spa room uses on guests, counted apart from retail. Items come from the info@ order emails (Biologique Recherche pro sizes,
     Brow Code, Universal, Cool As A Cucumber, Ethos). Counts save as 'sb:Title|Item' on the Stock Counts tab, like every other count.
     Collagene Originel II (BR gratis) stays off until its Jan 15 2027 launch. [title, [[item, note]]] */
  const SPA_BACK=[
    ['BR',[['Masque Biosensible 8.4 oz','Pro size'],['Eau Micellaire Biosensible 16.9 oz','Pro size'],['Fluide VIP O2 4.2 oz','Pro size'],
      ['Peeling Aux Acides De Fruits 4.2 oz','Pro size']]],
    ['Brow Code',[['Lamination Restructuring Bond Solution','Step 1'],['Lamination Neutralising Setting Solution','Step 2'],
      ['Lamination Leave In Restorative Mask','Step 3'],['Brow Lamination Kit',''],['Stain Hybrid Brow Dye',''],['Brow Lightening System','']]],
    ['Intensive',[['Lash & Brow Tint · Natural',''],['Lash & Brow Tint · Middle Blonde',''],['Lash & Brow Tint · Middle Brown',''],
      ['Lash & Brow Tint · Brown',''],['Lash & Brow Tint · Deep Black',''],['Cream Developer',''],['Tint Remover',''],['Under Eye Protective Pads','100 count']]],
    ['Cool As A Cucumber',[['Soothe Operator Silky Gel Cleanser','4 oz'],['Hydralixir Quenching Gel Serum','1.7 oz'],['Barriersmith Lipid Treatment Cream','1.7 oz']]],
    ['Supplies',[['Silken Esthetic Wipes 2x2','200 count'],['Silken Esthetic Wipes 4x4','200 count'],['Wood Applicators 3.5 Inch','100 count'],['Q-Tips',''],['Bamboo Wands','']]],
    ['Wax',[['Nufree Jar 16 oz','Double jar pack'],['Nufree Jar 8 oz','Double jar pack'],['Finipil Pro','After-wax, 2.5 oz'],['Wax Strips',''],
      ['Wax Applicators 6 Inch','100 count'],['Tongue Depressors Large','500 count']]]];
  const SHELF_KEEP=3, BACK_KEEP=3;   /* Alexandra, Nov 28 2026: "3 on retail shelf as desired amt to keep in stock and then we need 3 on backbar" */
  const storeOf=t=>{const m=STORE_OF.find(([re])=>re.test(t));return m?m[1]:ASK};
  const n=x=>Number(x)||0;
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const day=d=>{const x=new Date(String(d)+'T12:00:00');return isNaN(x)?String(d):MON[x.getMonth()]+' '+x.getDate()};
  /* arrival date: the daily order-email job writes it into Status, like "Shipped · arrives Nov 5" or "Delivered" */
  const arrives=s=>{const m=/arriv\w*\s+(?:on\s+|by\s+)?([A-Z][a-z]{2,8}\.?\s+\d{1,2})/i.exec(s||'');return m?m[1].replace('.',''):''};
  const css='<style>.wto{display:grid;gap:18px;max-width:640px;width:100%;min-width:0;overflow-wrap:anywhere}.wto *{box-sizing:border-box}.wto h1{margin:0}.wto p{margin:0;font-size:13.5px;color:var(--soft,#5f5b55)}'
    +'.wto .wpick{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}'
    +'.wto .wpick button{font:inherit;text-align:left;cursor:pointer;background:var(--card,#fff);color:var(--ink,#121212);border:1px solid var(--line,#e2ded5);border-radius:6px;padding:14px 12px;display:grid;gap:2px}'
    +'.wto .wpick b{font-family:var(--display,Georgia,serif);font-size:30px;font-weight:400;line-height:1}.wto .wpick span{font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600}'
    +'.wto .wpick small{color:var(--soft,#5f5b55);font-size:12.5px}.wto .wpick button[aria-pressed="true"]{background:var(--ink,#121212);color:#fff;border-color:var(--ink,#121212)}.wto .wpick button[aria-pressed="true"] small{color:#fff;opacity:.75}'
    +'.wto .wback{font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600;cursor:pointer;background:none;color:var(--ink,#121212);border:1px solid var(--ink,#121212);border-radius:6px;padding:12px;justify-self:start}'
    +'.wto .wgot{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}.wto .wgotb{font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600;cursor:pointer;background:var(--ink,#121212);color:#fff;border:1px solid var(--ink,#121212);border-radius:6px;padding:12px 18px;min-height:44px}.wto .wnotb{background:none;color:var(--ink,#121212)}.wto .wgotb:disabled{opacity:.6;cursor:default}.wto .wgotm{font-size:13px;color:var(--soft,#5f5b55)}.wupd{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--line,#e2ded5);border-radius:6px}.wupd b{display:block;font-size:15px}.wupd small{display:block;color:var(--soft,#5f5b55);font-size:13px;margin-top:2px}.wto .wst.wgone{opacity:.55}'
    +'.wto .wv{display:grid;gap:12px}.wto .wv[hidden]{display:none}.wto .wst{background:var(--card,#fff);border:1px solid var(--line,#e2ded5);border-radius:6px;padding:14px;display:grid;gap:4px}'
    +'.wto .wst .top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px}.wto h2{margin:0;font-family:var(--display,Georgia,serif);font-weight:500;font-size:19px;letter-spacing:0;text-transform:none}'
    +'.wto .wst a{text-decoration:none;font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:600;background:var(--ink,#121212);color:#fff;border-radius:4px;padding:8px 12px;white-space:nowrap}'
    +'.wto .wr{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.wto .wr>span:first-child{flex:1;min-width:0}.wto .wr .qty{flex:none;font-family:var(--display,Georgia,serif);font-size:20px;line-height:1.1;min-width:34px;text-align:right}.wto .wnote{font-size:13px;color:var(--soft,#5f5b55);padding:8px 0;border-top:1px solid var(--line,#e2ded5)}.wto .wr small{display:block;color:var(--soft,#5f5b55);font-size:12.5px}'
    +'.wto .q{flex:none;max-width:45%;text-align:center;white-space:normal;font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:600;border-radius:12px;padding:4px 10px;background:#fbefdc;color:#8a5a12}.wto .q.r{background:#f7e3e1;color:#8a2a22}.wto .q.g{background:#e3efe6;color:#2f5d46}.wto .q.b{background:#e9edf5;color:#3e4f6e}'
    +'.wto details.wmore{border:1px solid var(--line,#e2ded5);border-radius:6px;background:var(--card,#fff);padding:0 14px}.wto details.wmore>summary{list-style:none;cursor:pointer;display:flex;align-items:center;padding:14px 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}'
    +'.wto details.wmore>summary::-webkit-details-marker{display:none}.wto details.wmore>summary:after{content:"+";margin-left:auto;font-size:18px;font-weight:400}.wto details.wmore[open]>summary:after{content:"–"}.wto details.wmore>div{padding:0 0 14px}'
    +'.wto .wcbtn{cursor:pointer;border:0;font-family:inherit;min-height:36px}.wto .wcin{display:flex;gap:6px;flex:none}.wto .wcin[hidden],.wto .cdone[hidden]{display:none}'
    +'.wto .wcin input{width:72px;font:inherit;font-size:18px;padding:6px 8px;border:1px solid var(--ink,#121212);border-radius:6px}.wto .wcsave{font:inherit;font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:600;background:var(--ink,#121212);color:#fff;border:0;border-radius:6px;padding:0 12px;cursor:pointer}'
    +'.wto .cdone{color:#2f5d46!important;font-weight:600}.wto .wbr{margin:12px 0 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--green,#2f5d46)}.wto .wc.err .cdone{color:#8a2a22!important}'
    +'.wto .wfr{display:grid;grid-template-columns:1fr 64px 46px 64px;gap:6px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.wto .wfr>span:first-child{min-width:0}.wto .wfr small{display:block;color:var(--soft,#5f5b55);font-size:12px}.wto .wfr .wfv{text-align:center;font-family:var(--display,Georgia,serif);font-size:18px;line-height:1.1}.wto .wfr .wfv em{font-style:normal;font-family:inherit;font-size:13px;display:inline-block;min-width:30px;padding:3px 8px}.wto .wfhd{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--soft,#5f5b55);padding:6px 0;border-top:0}.wto .wfhd span:not(:first-child){text-align:center;white-space:nowrap}'+'.wto .wtot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:4px 0 8px;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.04);font-size:14px;font-weight:600}.wto .wtot small{display:block;font-weight:400;font-size:12px;color:var(--soft,#5f5b55)}.wto .wtot b{font-family:var(--display,Georgia,serif);font-size:24px;font-weight:400}'+'.wto .wfe{cursor:pointer}.wto .wfe:focus-visible{outline:2px solid currentColor;outline-offset:2px}.wto .wfe[aria-expanded=true]{background:rgba(0,0,0,.03)}.wto .wfed{padding:10px 0 14px;font-size:14px}.wto .wfed p{margin:0 0 10px}.wto .wfed label{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.wto .wfed input{width:120px;font:inherit;padding:8px 10px;border:1px solid var(--line,#e2ded5);border-radius:8px;background:#fff}.wto .wfk{display:flex;align-items:center;gap:12px;margin-bottom:12px}.wto .wfk span{flex:1}.wto .wfk b{font-family:var(--display,Georgia,serif);font-size:20px;min-width:28px;text-align:center}.wto .wfk button{width:40px;height:40px;border-radius:50%;border:1px solid var(--line,#e2ded5);background:#fff;font-size:20px;line-height:1;color:inherit}.wto .wfb{display:flex;gap:10px}.wto .wfb button{flex:1;padding:10px;border-radius:8px;font:inherit;font-weight:600;border:1px solid var(--ink,#2b2722)}.wto .wfs{background:var(--ink,#2b2722);color:#fff}.wto .wfx{background:transparent;color:inherit}.wto .wfmsg{display:block;margin-top:8px;color:var(--soft,#5f5b55)}.wto .wfnote{display:block;margin-top:8px;font-size:12.5px;color:var(--soft,#5f5b55)}.wto .wfed.err .wfmsg{color:#8a2a22}'+'.wto .wfam>summary{gap:10px}.wto .wfam .wfn{margin-left:auto;font-size:10.5px;padding:3px 9px}.wto .wfam .wfn+*{margin-left:0}.wto .wfam>summary:has(.wfn):after{margin-left:0}.wto .wfo b{color:#8a2a22}.wto .wfh{margin-top:8px}.wto .wfill{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.wto .wfc{flex:1 1 140px;font:inherit;font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:600;cursor:pointer;border-radius:6px;padding:12px;min-height:44px;background:var(--ink,#121212);color:#fff;border:1px solid var(--ink,#121212)}.wto .wfcc{background:none;color:var(--ink,#121212)}.wto .wfcm{flex-basis:100%;font-size:13px;color:var(--soft,#5f5b55)}.wto .wfr small.wfsv{color:var(--soft,#5f5b55);font-style:italic}.wto .wfr b.wpk{color:#a8486a}.wto .wfr b.wbk{color:#121212}.wto .wsec{margin:10px 0 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}'
    +'.wto .wpick button:focus-visible,.wto .wst a:focus-visible{outline:2px solid var(--gold,#4a3426);outline-offset:2px}</style>';
  /* not used at Taffeta, never on a list (Alexandra, Nov 2 2026) */
  const NOUSE=/color\s*renew|6n\s*@\s*gb/i;
  /* Rose, Nov 3 2026: no "used more than was counted Oct 12–14 ... so these were restocked" lines on the lists */
  const DROPNOTE=/used more|restocked|counted 0 or 1/i;
  /* Count These First, Rose, Nov 3 2026: each brand in its own section, shades in level order, one row per shade.
     "Shades EQ 06N Moroccan Sand" and "Shades EQ 6N" are the same shade (leading zero and the color's name don't count),
     and every Blondor item (Free Lites powder and so on) is one row, "Wella Blondor". */
  const BRANDS=[[/shades\s*eq/i,'Redken Shades EQ'],[/colorance/i,'Goldwell Colorance'],[/topchic/i,'Goldwell Topchic'],[/alter\s*ego/i,'Alter Ego'],
    [/blondor(?!plex)/i,'Wella Blondor'],[/developer|\bvol\b/i,'Developer']];
  /* brand found last-to-first, so "Topchic 20 vol developer" lands under Developer */
  /* Alexandra, Nov 3 2026: Shades EQ lightest to darkest (level 10 first); the other color lines darkest to lightest */
  const SHADE_DIR=b=>b==='Redken Shades EQ'?1:-1;
  const shadeOf=nm=>{const t=String(nm||'').trim(),b=BRANDS.slice().reverse().find(([re])=>re.test(t)),brand=b?b[1]:(t.split(/\s+/)[0]||'Other');
    if(brand==='Wella Blondor')return{brand,key:brand,lvl:0,code:'',name:'Wella Blondor'};
    const m=/(?:^|\s)0*(\d{1,2})(\/\d+|[A-Z@]*[A-Z])?(?=\s|$)/.exec(t.replace(/\b(redken|goldwell|wella)\b/ig,''));
    const code=m?(m[1]+(m[2]||'')).toUpperCase():'',lvl=m?+m[1]:0;
    /* developers are told apart by name, not by volume: Alter Ego 20 vol and Redken 20 vol are different bottles (Nov 12 2026) */
    return{brand,key:brand+'|'+(brand==='Developer'?t.toLowerCase():(code||t.toLowerCase())),lvl,code,name:t}};
  const row=(name,detail,pill,kind)=>'<div class="wr"><span><b>'+esc(name)+'</b>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>'+(pill?'<span class="q'+(kind?' '+kind:'')+'">'+esc(pill)+'</span>':'')+'</div>';
  /* The color report writes each store's order as one sentence, like "Topchic 6NN ×2, 7NN ×2; Colorance 7N ×1. Skip anything
     already on order." (Nov 2 2026: Alexandra asked for one line per item instead of a paragraph.) parseList splits it into
     items [{name, qty}] (a short name like "7NN" gets the brand from the item before it) and plain notes. */
  const parseList=t=>{const items=[],notes=[];
    String(t||'').split(/(?<=\.)\s+(?=[A-Z])/).forEach(sen=>{sen=sen.trim().replace(/\.$/,'');if(!sen)return;
      let intro='',body=sen;const c=sen.indexOf(':');if(c>0){intro=sen.slice(0,c);body=sen.slice(c+1)}
      const parts=body.split(/[;,]/).map(x=>x.trim()).filter(Boolean);
      /* Dec 23 2026: a plain sentence with a comma ("These look low, but their last count is old...") is a note, not a
         list; it was showing up as shades to count ("These look low"). A list has an intro before ':' or "×N" amounts. */
      const qtyRe=/[×x]\s*\d+\s*$/;
      const listy=(parts.length>1&&(intro||parts.some(p=>qtyRe.test(p))))||qtyRe.test(body.trim())||(!!intro&&/count them|recount/i.test(intro));
      if(!listy){notes.push(sen);return}
      if(intro)notes.push(intro);
      let brand='';body.split(';').forEach(seg=>{brand='';seg.split(',').map(x=>x.trim()).filter(Boolean).forEach(it=>{
        const m=/^(.*?)\s*[×x]\s*(\d+)$/.exec(it);let nm=m?m[1]:it;const q=m?m[2]:'';
        const w=nm.split(/\s+/);if(w.length===1&&brand)nm=brand+' '+nm;else if(w.length>1)brand=w.slice(0,-1).join(' ');
        items.push({name:nm,qty:q})})})});
    return{items,notes}};
  /* Alexandra Nov 27 2026: "we only order 20 vol goldwell in gallons" */
  const unitOf=n=>/^Topchic 20 Volume$/i.test(String(n).trim())?'Gallons only (System Cream Developer 20 vol Gallon)':'';
  const qrow=(name,qty,detail)=>'<div class="wr"><span><b>'+esc(name)+'</b>'+((detail||unitOf(name))?'<small>'+esc([detail,unitOf(name)].filter(Boolean).join(' · '))+'</small>':'')+'</span>'+(qty?'<span class="qty">×'+esc(qty)+'</span>':'')+'</div>';
  const note=t=>'<div class="wnote">'+esc(t)+'</div>';
  /* store total (Nov 28 2026): how many bottles, cans or boxes in all, to check against the cart */
  const totRow=t=>'<div class="wtot"><span>Total to order<small>'+t.k+(t.k===1?' item':' items')+' · check your cart says the same</small></span><b>'+t.n+'</b></div>';
  /* Fill My Cart (Alexandra, Nov 28 2026: "an open in website & fill cart button"). A web page can't put items in another store's
     cart, so: Open Store & Copy List copies "item x qty" and opens the store; Claude Fills My Cart copies the same list as a
     request and opens the project chat, and Claude fills that cart in Chrome on her Mac or the front desk PC, stopping before checkout. */
  const PROJ='https://claude.ai/code/project/chan_01RKzU12pvLbLFzH5MjJqTTo';
  const fillBar=st=>/^(Count First|Recount|Next Order)/i.test(st)?'':'<div class="wfill"><button type="button" class="wfc" data-st="'+esc(st)+'" data-url="'+esc(URL[st]||'')+'">'+(URL[st]?'Open Store & Copy List':'Copy List')+'</button><button type="button" class="wfc wfcc" data-st="'+esc(st)+'">Claude Fills My Cart</button><small class="wfcm" hidden></small></div>';
  const storeCard=(st,rows,note)=>'<div class="wst"><div class="top"><h2>'+esc(st)+'</h2>'+(URL[st]?'<a href="'+esc(URL[st])+'" target="_blank" rel="noopener">Open Store</a>':'')+'</div>'+(note?'<p>'+esc(note)+'</p>':'')+rows.join('')+(rows.some(r=>/class="(qty|q[^"]*)">(×\d|Order \d)/.test(r))?fillBar(st):'')+'</div>';
  const byStore=list=>{const g={};list.forEach(([st,r])=>(g[st]||=[]).push(r));
    const keys=Object.keys(g).sort((a,b)=>(a===ASK)-(b===ASK)||a.localeCompare(b));return keys.map(k=>[k,g[k]])};
  const left=(oh,w)=>oh<0?'Paired Plus shows '+oh+', count the shelf':(oh+' on hand'+(w>0&&w<8?' · about '+Math.max(1,Math.round(w))+' wk left':''));
  let view='retail';
  /* YTD units sold per retail count id ('r:Brand|Item'), from the newest report. Saved next to a shelf count as 'ry:' (Dec 8 2026). */
  let YTD={};
  const withBase=(save,cid,nm,n)=>Promise.resolve(save(cid,nm,n)).then(x=>{if(/^r:/.test(cid)&&YTD[cid]!=null)Promise.resolve(save('ry:'+cid.slice(2),'YTD sold when counted: '+nm,YTD[cid])).catch(()=>{});return x});
  /* Alexandra, Nov 30 2026: "can all the shampoos and conditioners be in a color pink and all the backbar retail products be listed in black?"
     Backbar lists: shampoo and conditioner names in pink (a deeper Hi Pretty rose so it reads, 4.9:1 on ivory); masks, foams and the rest in black. */
  const SINK_PINK=/^(?!.*dry sh)(?=.*(shampoo|conditioner))/i;
  /* Alexandra, Nov 30 2026 ("being in the wrong places and colors and why it was asking us to update in computer"):
     red names on the On Retail Shelf list looked like the pink backbar shampoo color, so retail shelf names are black now
     (the red To order number still shows what's low). Liters, 33 oz sizes and refills are backbar (WASH_RE): they stay off
     every retail list and off the Paired Plus "fix the count" notes in this app, the Inventory page and Rose's Retail tab. */
  /* Nov 30 2026 (Alexandra: "every time we edit the counts for the backbar shampoo list it takes us back to main menu"):
     the app redraws this page now and then (new data, coming back to the app), and every brand closed again, the edit box
     went away and the page jumped to the top. Open brands are remembered here (OPEN) and put back open on every redraw,
     and snap()/restore() let the app put back an open edit box with what was typed in it. */
  const OPEN=new Set();
  document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.wk){if(d.open)OPEN.add(d.dataset.wk);else OPEN.delete(d.dataset.wk)}},true);
  const rkey=r=>(r.dataset.cid||r.dataset.fid||'')+'|'+(r.dataset.nm||'');
  const findRow=r=>{if(r.isConnected)return r;const k=rkey(r);return [...document.querySelectorAll('.wfe')].find(e=>rkey(e)===k)||null};
  function snap(root){root=root||document;const a=document.activeElement,out=[];
    root.querySelectorAll('.wfed:not([hidden])').forEach(ed=>{const r=ed.previousElementSibling;if(!r||!r.classList.contains('wfe'))return;const i=ed.querySelector('input'),b=ed.querySelector('.wfk b'),m=ed.querySelector('.wfmsg');
      out.push({k:'e:'+rkey(r),v:i?i.value:'',keep:b?b.textContent:null,f:!!i&&a===i,msg:m&&!m.hidden?m.textContent:''})});
    root.querySelectorAll('.wc').forEach(r=>{const box=r.querySelector('.wcin');if(!box||box.hidden)return;const i=box.querySelector('input');
      out.push({k:'c:'+(r.dataset.cid||''),v:i?i.value:'',f:!!i&&a===i})});
    return out}
  function restore(root,list){root=root||document;(list||[]).forEach(x=>{
    if(x.k.startsWith('e:')){const r=[...root.querySelectorAll('.wfe')].find(e=>'e:'+rkey(e)===x.k);if(!r)return;const ed=r.nextElementSibling;if(!ed||!ed.classList.contains('wfed'))return;
      ed.hidden=false;r.setAttribute('aria-expanded','true');const i=ed.querySelector('input'),b=ed.querySelector('.wfk b'),m=ed.querySelector('.wfmsg');
      if(i)i.value=x.v;if(b&&x.keep!=null)b.textContent=x.keep;if(m&&x.msg){m.textContent=x.msg;m.hidden=false}if(x.f&&i)try{i.focus({preventScroll:true})}catch(_){}}
    else{const r=[...root.querySelectorAll('.wc')].find(e=>'c:'+(e.dataset.cid||'')===x.k);if(!r)return;const box=r.querySelector('.wcin'),btn=r.querySelector('.wcbtn'),i=box&&box.querySelector('input');
      if(!box)return;box.hidden=false;if(btn)btn.hidden=true;if(i)i.value=x.v;if(x.f&&i)try{i.focus({preventScroll:true})}catch(_){}}})}
  const WMON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
  const whenMs=t=>{const m=String(t||'').match(/([A-Z][a-z]{2}) (\d+), (\d{4}) (\d+):(\d+) ?([AP]M)/);if(!m)return 0;
    return new Date(+m[3],WMON[m[1]],+m[2],(+m[4]%12)+(m[6]==='PM'?12:0),+m[5]).getTime()};
  const askAt=()=>{try{const v=+localStorage.getItem('wtoAsk')||0;return Date.now()-v<3*3600000?v:0}catch(x){return 0}};
  const clock=ms=>new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  function html(o){
    o=o||{};
    let D=o.inv;const R=o.report, I=window.Inventory;
    /* Products we don't carry (Alexandra, Nov 28 2026: "remove the davines dry texture spray ... we dont carry that") */
    if(D&&Array.isArray(D.reorder))D=Object.assign({},D,{reorder:D.reorder.filter(r=>!NO_REORDER.test(r.slice(0,2).join(' '))&&!WASH_RE.test(String(r[1]||'')))});
    const oo=(D&&D.onOrder)||[];
    /* RULE (Alexandra, Nov 28 2026: "set a rule so all that auto adjusts when something is on the way"): anything On The Way
       comes off every To order number on its own: store lists, color, Full Color List, retail shelf and backbar.
       wayQty(name) = how many of that product are on the way (0 if none). Names differ between the order email and Paired Plus
       ("HeatBounce" vs "Heat Bounce", "AirWash" vs "AirWash Dry Shampoo 4oz"), so words are joined and split the same way on
       both sides, and when both names have a size the sizes must be close (AirWash 2 oz is not AirWash 4 oz).
       Color shades match by brand + shade code (Shades EQ 09NB = Redken Shades EQ Gloss 09NB). */
    const WJOIN=t=>String(t||'').toLowerCase().replace(/heat\s+bounce/g,'heatbounce').replace(/air\s+wash/g,'airwash').replace(/astro\s*lift/g,'astrolift').replace(/shmapoo/g,'shampoo').replace(/\bcond\b/g,'conditioner').replace(/\bshampooing\b/g,'shampoo');
    const WSTOP=new Set(['the','and','for','with','new','size','professional','biomimetic','hairscience','hair','second','redken','goldwell','wella','oz','fl','ml','ltr']);
    const wwords=t=>WJOIN(t).replace(/\([^)]*\)/g,' ').replace(/[\d.]+\s*(oz|ml|fl|ltr|l|g)\b/g,' ').replace(/[^a-z0-9]+/g,' ').split(' ').filter(w=>w.length>2&&!WSTOP.has(w));
    const wsize=t=>{const m=/(\d+(?:\.\d+)?)\s*(oz|fl|ml|ltr|l)\b/i.exec(String(t||''));if(!m)return 0;let v=+m[1];if(/ml/i.test(m[2]))v/=29.57;else if(/^l/i.test(m[2]))v*=33.8;return v};
    const sizeOk=(a,b)=>{const x=wsize(a),y=wsize(b);return !x||!y||Math.abs(x-y)/Math.max(x,y)<0.3};
    const ooUse=oo.filter(q=>!/not listed/i.test(q[3]));
    const wayRows=name=>{const a=new Set(wwords(name));if(!a.size)return [];
      return ooUse.filter(q=>{const b=new Set(wwords(q[3]));if(!b.size)return false;const [x,y]=a.size<=b.size?[a,b]:[b,a];
        if(x.size<2&&[...x][0].length<6)return false;return [...x].every(w=>y.has(w))&&sizeOk(name,q[3])})};
    const wayQty=name=>wayRows(name).reduce((t,q)=>t+(+q[4]||999),0);
    const isOn=t=>wayRows(t)[0]||null;
    const wayShade={};ooUse.forEach(q=>{const sh=shadeOf(q[3]);if(sh.code&&BRANDS.some(([re])=>re.test(q[3])))wayShade[sh.key]=(wayShade[sh.key]||0)+(+q[4]||999)});
    const colorWay=nm=>{const sh=shadeOf(nm);return sh.code&&BRANDS.some(([re])=>re.test(nm))?(wayShade[sh.key]||0):wayQty(nm)};
    /* Retail: the reorder list, minus anything on order; "count first" rows get their own card */
    const ret=[], cnt=[];
    ((D&&D.reorder)||[]).slice().sort((a,b)=>n(b[6])-n(a[6])).forEach(([br,it,oh,ytd,d30,w,q,note])=>{
      if(wayQty(br+' '+it)>=n(q)) return; if(wayQty(br+' '+it)) q=n(q)-wayQty(br+' '+it);
      const count=n(oh)<0||/count/i.test(note||'');
      const r=row(it,br+' · '+left(n(oh),n(w))+(ytd?' · '+ytd+' sold this year':''),count?'Count, then '+q:'Order '+q,count?'b':n(oh)<=0?'r':'');
      (count?cnt:ret).push([storeOf(br+' '+it),r]);});
    let retailCards=byStore(ret).map(([s,rs])=>storeCard(s,rs,s===ASK?'No store saved for these yet.':''))
      .concat(cnt.length?[storeCard('Count First',cnt.map(x=>x[1]),'Paired Plus shows a wrong count. Count the shelf, then order if it’s low.')]:[]);
    /* Color & Backbar: the color report's order list (store, what to order), minus stores already on order this week */
    const back=[];
    /* Alexandra, Nov 28 2026: "a total number of bottles ... so i can tell if the cart is accurate": each store card starts with its total */
    const backTot={};
    let backN=0;
    ((R&&R.order)||[]).forEach(([s,x])=>{const on=oo.filter(q=>String(q[1]).toLowerCase()===String(s).toLowerCase()),L=parseList(x);
      /* on-the-way rule: take what is already ordered off each item; an item fully on the way leaves the list */
      let gone=0;if(!/recount/i.test(s))L.items=L.items.filter(it=>{const w=colorWay(it.name);if(!w)return true;const q=n(it.qty)||1;if(w>=q){gone++;return false}it.qty=String(q-w);return true});
      const later=/^next order/i.test(s);   /* Next Order (Alexandra, Dec 8 2026): low but rarely used shades wait for the next order */
      if(!later)backN+=L.items.length||(gone?0:1);
      if(on.length) back.push([String(s),note('Already ordered '+day(on[0][0])+(gone?': '+gone+(gone===1?' item is':' items are')+' on the way, so '+(gone===1?'it is':'they are')+' off this list.':'.')+' See On The Way.')]);
      L.notes.filter(t=>!DROPNOTE.test(t)).forEach(t=>back.push([String(s),note(t+'.')]));
      /* Recount first card: each shade gets its own Count button too (Alexandra, Nov 2 2026) */
      const inStore=[];
      L.items.filter(it=>!NOUSE.test(it.name)).forEach(it=>{const sh=shadeOf(it.name);if(inStore.includes(sh.key))return;inStore.push(sh.key);   /* one row per shade, one Wella Blondor (Nov 3 2026) */
        const nm=sh.brand==='Wella Blondor'?sh.name:it.name;back.push([String(s),/recount/i.test(s)?{cnt:nm}:qrow(nm,it.qty,'')]);
        if(!/recount/i.test(s)&&!later){const t=(backTot[String(s)]||={n:0,k:0});t.n+=(+it.qty||1);t.k++}});});
    const prices=(R&&R.prices)||[];
    /* Count These First (Alexandra, Nov 2 2026): the estimate is the last shelf count minus SureTint bowls, so unweighed bowls make it
       read high. Each Monday Rose counts what the list says to order plus the fastest-used shades, and types it in Backbar counts. */
    const fast=((R&&R.fastest)||[]).filter(f=>!NOUSE.test(f.join(' '))).slice(0,8);
    const fmt=v=>{const x=Math.round((+v||0)*10)/10;return String(x)};
    const norm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const ohOf=(l,p)=>((R&&R.onHand)||[]).find(r=>norm(r[1])===norm(p)&&(norm(l).includes(norm(r[0]).slice(0,6))||norm(r[0]).includes(norm(l).slice(0,6))));
    /* Tap Count to type what's on the shelf (Alexandra, Nov 2 2026). Saved to the Stock Counts tab through the host app's
       WhatToOrder.saveCount(id, item, n); o.counts = {id: {n, at}} shows the last count. */
    const C=o.counts||{};
    /* when a count was typed: ts from the script, else its day (yyyy-mm-dd, counted after that morning's report), else 'just now' */
    const cTs=x=>x?(+x.ts||(/^\d{4}-\d\d-\d\d$/.test(x.at||'')?new Date(x.at+'T23:00:00-05:00').getTime():/just now/i.test(x.at||'')?Date.now():0)):0;
    /* Nov 9 2026: Rose's Backbar counts ('b:Brand|Line|Shade', from her Inventory tab) count here too, and the newest count wins (ts from the script) */
    const BLBL=(b,l)=>b==='Redken'?'Shades EQ':/^Colorance Canister$/.test(l)?'Colorance':/^Topchic Canister/.test(l)?'Topchic':l==='Fast Color 10'?'Alter Ego 10-minute':/blondor(?!plex)/i.test(l+b)?'Wella Blondor':'';
    const bIds={};Object.keys(C).forEach(k=>{if(k.slice(0,2)!=='b:')return;const [b,l,sh]=k.slice(2).split('|');const lb=BLBL(b,l||'');if(!lb||!sh)return;
      const key=shadeOf(lb==='Wella Blondor'?'Wella Blondor':lb+' '+sh.split(' ')[0]).key;(bIds[key]||=[]).push(k)});
    const crow=(name,detail,ids)=>{const id='c:'+norm(name),all=(ids||[id]).concat(bIds[shadeOf(name).key]||[]),
      c=all.map(k=>C[k]).filter(Boolean).sort((a,b)=>(+b.ts||0)-(+a.ts||0))[0];
      return '<div class="wr wc" data-cid="'+esc(id)+'" data-citem="'+esc(name)+'"><span><b>'+esc(name)+'</b><small>'+esc(detail)+'</small>'
        +'<small class="cdone"'+(c?'':' hidden')+'>'+(c?'Counted '+esc(c.n)+(c.at?' · '+esc(c.at):''):'')+'</small></span>'
        +'<button type="button" class="q b wcbtn"'+(o.canCount?'':' disabled')+'>'+(c?'Recount':'Count')+'</button>'
        +'<span class="wcin" hidden><input type="number" inputmode="numeric" min="0" max="9999" aria-label="How many on the shelf and in the back room"><button type="button" class="wcsave">Save</button></span></div>'};
    /* every shade to count (order list + fastest-used), merged by brand and shade code, then grouped and sorted */
    const toCount=[];
    ((R&&R.order)||[]).filter(([s])=>!/^next order/i.test(s)).forEach(([s,x])=>parseList(x).items.filter(it=>!NOUSE.test(it.name)).forEach(it=>toCount.push({nm:it.name,det:(/recount/i.test(s)?'Recount':s)+(it.qty?' · order '+it.qty:'')})));
    fast.forEach(([l,p,u])=>{const x=ohOf(l,p);toCount.push({nm:l+' '+p,det:'About '+u+' used a week'+(x?' · estimate '+fmt(x[4])+' on hand':'')})});
    /* Nov 12 2026 (Alexandra said yes): used on the SureTint scale but never counted, so the app can't track them yet.
       Once counted here, the daily color refresh starts tracking them from that count. */
    ((R&&R.countNew)||[]).filter(nm=>!NOUSE.test(nm)).forEach(nm=>toCount.push({nm,det:'New · used on the scale, never counted'}));
    /* Alexandra, Nov 27 2026 ("my list still shows a lot to count ... like the whole thing"): a shade counted since the
       weekly report (R.countedSince, from the daily color refresh) leaves this list, unless it says Recount or New */
    const done=new Set(((R&&R.countedSince)||[]).map(nm=>shadeOf(nm).key));
    const merged=[];
    toCount.forEach(t=>{if(done.has(shadeOf(t.nm).key)&&!/^(Recount|New)/.test(t.det))return;const sh=shadeOf(t.nm),had=merged.find(m=>m.key===sh.key);
      if(!had){merged.push({...sh,ids:['c:'+norm(t.nm)],det:t.det});return}
      had.ids.push('c:'+norm(t.nm));
      if(sh.brand!=='Wella Blondor'&&sh.name.length<had.name.length)had.name=sh.name;   /* keep the plain "6N" name, not "6N Moroccan Sand" */
      if(!/order/.test(had.det)&&/order/.test(t.det))had.det=t.det});
    merged.forEach(m=>{const k='c:'+norm(m.name);m.ids=[k].concat(m.ids.filter(x=>x!==k))});
    const bOrder=b=>{const i=BRANDS.findIndex(x=>x[1]===b);return i<0?BRANDS.length:i};
    merged.sort((a,b)=>bOrder(a.brand)-bOrder(b.brand)||a.brand.localeCompare(b.brand)
      ||(a.brand==='Developer'?a.lvl-b.lvl:SHADE_DIR(a.brand)*(b.lvl-a.lvl))||a.code.localeCompare(b.code));
    let lastB='';
    const cfRows=merged.map(m=>{const head=m.brand!==lastB?'<h3 class="wbr">'+esc(m.brand)+'</h3>':'';lastB=m.brand;return head+crow(m.name,m.det,m.ids)}).join('');
    const nRe=merged.filter(m=>/^Recount/.test(m.det)).length, nNew=merged.filter(m=>/^New/.test(m.det)).length;
    /* Alexandra, Nov 27 2026: "can the count these first be minimized and w a plus or minus so i dont have to scroll a
       whole list": closed by default, and it stays open after a Count is saved (the page redraws) */
    /* Update What To Order (Alexandra, Nov 27 2026): after counting, Rose or Alex taps it so they know the list is current.
       It saves a 'req:update' row in Stock Counts (the refresh ignores it), and the color list catch-up check sees a row
       newer than the last refresh and runs the refresh. The card shows when the list was last updated. */
    const upd=R&&R.refreshed&&window.WhatToOrder.saveCount?(()=>{const t=whenMs(R.refreshed),ask=askAt();
      const wait=ask&&t&&ask>t;
      return '<div class="wupd"><span><b>Color list updated '+esc(String(R.refreshed).replace(/,\s*\d{4}/,','))+'</b><small class="wupdm">'
        +(wait?'You asked for an update at '+esc(clock(ask))+'. It can take up to an hour. Then close the app and open it again, and the time above changes.'
          :'Done counting? Tap Update What To Order. It can take up to an hour. Then close the app and open it again, and the time above changes.')
        +'</small></span><button type="button" class="wgotb wupdb"'+(o.canCount&&!wait?'':' disabled')+'>'+(wait?'Asked':'Update What To Order')+'</button></div>'})():'';
    const countFirst=merged.length?'<details class="wmore" data-cf'+(window.__wtoCfOpen?' open':'')+'><summary>Count These First ('+merged.length+')</summary><div>'
      +'<p>'+(nRe?nRe+' say <b>Recount</b>: the app’s number looks off, so it needs a real count. ':'')+(nNew?nNew+' say <b>New</b>: used on the scale but never counted yet. ':'')
      +'The rest are on the order list or used the most. For each one, count the shelf and the back room together, tap Count, type the total, and tap Save. Once a shade is counted, it drops off this list after the next update.</p>'
      +cfRows+'</div></details>':'';
    /* Color on hand (R.onHand, Nov 2 2026): [line, shade, counted, used since, on hand, per week, weeks left] */
    const OH=((R&&R.onHand)||[]).filter(r=>!NOUSE.test(r.join(' ')));
    /* Full Color List (Alexandra, Nov 27 2026: "a drop down tab per color room brand that shows us an entire list of the
       colors we use/order so we can compare the entire inventory to what the order list is suggesting").
       One closed drop-down per brand. Each shade: on hand, how many to keep, and the suggested order (0 if none).
       Rows from the color refresh: [line, shade, counted, used since, on hand, per week, weeks left, keep, on the way, order (-1 = recount)].
       A shade never counted and never used isn't carried, so it's left off. */
    const ordQ={};((R&&R.order)||[]).forEach(([s,x])=>{if(/recount/i.test(s))return;parseList(x).items.forEach(it=>{ordQ[shadeOf(it.name).key]=(ordQ[shadeOf(it.name).key]||0)+n(it.qty)})});
    const reQ=new Set();((R&&R.order)||[]).forEach(([s,x])=>{if(/recount/i.test(s))parseList(x).items.forEach(it=>reQ.add(shadeOf(it.name).key))});
    const FAM=l=>/shades\s*eq/i.test(l)?'Redken Shades EQ':/blonde\s*idol/i.test(l)?'Redken Blonde Idol':/colorance/i.test(l)?'Goldwell Colorance':/topchic/i.test(l)?'Goldwell Topchic':
      /alter\s*ego/i.test(l)?'Alter Ego':/wella|blondor/i.test(l)?'Wella Blondor & Lighteners':/developer/i.test(l)?'Developers':l;
    const FAMS=['Redken Shades EQ','Redken Blonde Idol','Goldwell Colorance','Goldwell Topchic','Alter Ego','Wella Blondor & Lighteners','Developers'];
    const fams={};
    OH.forEach(r=>{const [l,sh,c,u,oh,pw,wl,keep0,way,q,fid]=r,keep=fid&&C['k:'+fid]?+C['k:'+fid].n:keep0,f=FAM(String(l)),
        sub=String(l).replace(/^(Redken|Goldwell|Wella|Alter Ego|General)\s+/,'').replace(/^(Shades EQ|Blonde Idol|Colorance Canister|Topchic Canister|Fast Color 10|Goldwell Developers|General Developers|Wella Lighteners)\s*/i,''),
        sub2=sub.replace(/^Topchic\s+/i,'').replace(/^Tubes\b/i,'Tube').replace(/^Canister\s*/i,''),
        nm=/^system cream developer ?7 ?vol$/i.test(String(sh).trim())?'Colorance 7 Vol':(sub2&&!String(sh).toLowerCase().startsWith(sub2.toLowerCase())?sub2+' ':'')+sh,   /* Alexandra Nov 28 2026: "rename system cream developer to Colorance 7 Vol" */
        key=shadeOf((f==='Developers'?'':String(l).replace(/^(Redken|Goldwell|Wella)\s+/,'')+' ')+sh).key,
        ord0=q==null?(reQ.has(key)?-1:(ordQ[key]||0)):+q,
        w2=+way>0?0:(/\|\d/.test(key)?(wayShade[key]||0):wayQty(String(l)+' '+sh)),   /* on-the-way rule (Nov 28 2026) */
        ord=ord0>0?Math.max(0,ord0-w2):ord0;
      if(!(+pw>=0.05)&&!(+oh>0)&&!ord&&!(+way>0)&&!w2)return;   /* not on the shelf, not used, not ordered: not carried */
      (fams[f]||=[]).push({nm,oh:Math.max(0,+oh||0),keep,way:(+way||0)+w2,pw:+pw||0,ord,sh:shadeOf(f+' '+sh),fid:fid||'',cnt:fid?C['b:'+fid]:null})});
    const famCards=Object.keys(fams).sort((a,b)=>((FAMS.indexOf(a)+1)||99)-((FAMS.indexOf(b)+1)||99)||a.localeCompare(b)).map(f=>{
      const rs=fams[f].sort((a,b)=>f==='Developers'?a.nm.localeCompare(b.nm):((a.sh.lvl?0:1)-(b.sh.lvl?0:1))||(SHADE_DIR(f)*(b.sh.lvl-a.sh.lvl))||a.sh.code.localeCompare(b.sh.code)||a.nm.localeCompare(b.nm));
      /* Nov 28 2026: the brand badge counts bottles (like the store totals), not shades */
      const nOrd=rs.reduce((t,r)=>t+(r.ord>0?r.ord:0),0),nRe=rs.filter(r=>r.ord<0).length;
      return '<details class="wmore wfam"><summary>'+esc(f)+' ('+rs.length+')'+(nOrd?'<span class="q wfn">'+nOrd+' to order</span>':'')+'</summary><div>'
        +'<div class="wfr wfhd"><span>Shade</span><span>In stock</span><span>Keep</span><span>To order</span></div>'
        +rs.map(r=>{const sub=[r.way?fmt(r.way)+' on the way':'',r.pw>=0.05?'uses about '+fmt(r.pw)+' a week':''].filter(Boolean).join(' · ');
          const ed=o.canCount&&r.fid;
          return '<div class="wfr'+(r.ord>0?' wfo':'')+(ed?' wfe':'')+'"'+(ed?' role="button" tabindex="0" aria-expanded="false" data-fid="'+esc(r.fid)+'" data-nm="'+esc(r.nm)+'" data-oh="'+r.oh+'" data-way="'+r.way+'" data-keep="'+(r.keep!=null?r.keep:'')+'"':'')+'><span><b>'+esc(r.nm)+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'
          +'<span class="wfv">'+fmt(r.oh)+'</span>'
          +'<span class="wfv">'+(r.keep!=null?fmt(r.keep):'–')+'</span>'
          +'<span class="wfv">'+(r.ord==null?'–':r.ord<0?'<em class="q b">Count</em>':r.ord>0?'<em class="q r">'+r.ord+'</em>':'<em class="q g">0</em>')+'</span></div>'
          +(ed?'<div class="wfed" hidden><p>In stock now: about <b>'+fmt(r.oh)+'</b>'+(r.cnt?' · last count '+esc(r.cnt.n)+(r.cnt.at?' on '+esc(r.cnt.at):''):'')+'</p>'
            +'<label>'+(r.lbl||'Shelf count')+'<input type="number" inputmode="numeric" min="0" max="9999" placeholder="Count"></label>'
            +'<div class="wfk"><span>Keep</span><button type="button" class="wfm" aria-label="Keep one less">−</button><b>'+(r.keep!=null?r.keep:0)+'</b><button type="button" class="wfp" aria-label="Keep one more">+</button></div>'
            +'<div class="wfb"><button type="button" class="wfs">Save</button><button type="button" class="wfx">Cancel</button></div><small class="wfmsg" hidden></small></div>':'')}).join('')
        +'</div></details>'});
    const ohCard=famCards.length?'<h2 class="wfh">Full Color List</h2><p>Every shade we carry, by brand. Tap a brand to open it. Each shade shows 3 numbers: <b>In stock</b> is about how many we have right now. <b>Keep</b> is how many we always want on the shelf. <b>To order</b> is how many to buy to get back to that number.'+(o.canCount?' Tap a shade to change its shelf count or its Keep number.':'')+''
      +'</p>'+famCards.join(''):'';
    /* Backbar Products + On Retail Shelf (Alexandra, Nov 28 2026: "we need the same type of list that has the three colums of counts"
       for "backbar products" and "On Retail Shelf" products). Same rows and tap-to-edit box as the Full Color List.
       Retail: In stock = Paired Plus count (a count typed in the app wins until the next daily Paired Plus report), Keep = 8 weeks
       of sales (the same rule as the reorder list) unless a Keep was typed ('rk:Brand|Item'); counts save as 'r:Brand|Item' like
       Retail counts. Backbar: the Shampoo Sink items; counts save as 'k:Brand|Item' like Shampoo Sink, Keep as 'kk:Brand|Item'. */
    const xrow=r=>{const ed=o.canCount;
      return '<div class="wfr'+(r.ord>0?' wfo':'')+(ed?' wfe':'')+'"'+(ed?' role="button" tabindex="0" aria-expanded="false" data-cid="'+esc(r.cid)+'" data-kid="'+esc(r.kid)+'" data-nm="'+esc(r.nm)+'" data-oh="'+r.oh+'" data-way="0" data-keep="'+(r.keep!=null?r.keep:'')+'"':'')+'><span><b'+(r.pk?' class="w'+r.pk+'"':'')+'>'+esc(r.nm)+'</b>'+(r.sub?'<small>'+esc(r.sub)+'</small>':'')+'</span>'
        +'<span class="wfv">'+(r.oh==null?'–':fmt(r.oh))+'</span>'
        +'<span class="wfv">'+(r.keep!=null?fmt(r.keep):'–')+'</span>'
        +'<span class="wfv">'+(r.ord==null?'–':r.ord<0?'<em class="q b">Count</em>':r.way?'<em class="q g">On way</em>':r.ord>0?'<em class="q r">'+r.ord+'</em>':'<em class="q g">0</em>')+'</span></div>'
        +(ed?'<div class="wfed" hidden><p>In stock now: <b>'+(r.oh==null?'not counted yet':fmt(r.oh))+'</b>'+(r.cnt?' · last count '+esc(r.cnt.n)+(r.cnt.at?' on '+esc(r.cnt.at):''):'')+'</p>'
          +'<label>'+(r.lbl||'Shelf count')+'<input type="number" inputmode="numeric" min="0" max="9999" placeholder="Count"></label>'
          +'<div class="wfk"><span>Keep</span><button type="button" class="wfm" aria-label="Keep one less">−</button><b>'+(r.keep!=null?r.keep:0)+'</b><button type="button" class="wfp" aria-label="Keep one more">+</button></div>'
          +'<div class="wfb"><button type="button" class="wfs">Save</button><button type="button" class="wfx">Cancel</button></div>'+(r.note?'<small class="wfnote">'+esc(r.note)+'</small>':'')+'<small class="wfmsg" hidden></small></div>':'')};
    const xlist=(title,intro,groups,head,sec)=>{const tot=groups.reduce((t,[,rs])=>{rs.forEach(r=>{if(r.ord>0){t.n+=r.ord;t.k++}});return t},{n:0,k:0});
      return (title?'<h2 class="wfh">'+title+'</h2><p>'+intro+(o.canCount?' Tap a row to change its count or its Keep number.':'')+'</p>':'')
        +(tot.n?totRow(tot):'')
        +(sec?'<h3 class="wsec">'+esc(sec[0])+'</h3><p>'+esc(sec[1])+'</p>':'')
        +groups.map(([g,rs])=>{const nOrd=rs.reduce((t,r)=>t+(r.ord>0?r.ord:0),0);
          return '<details class="wmore wfam"><summary>'+esc(g)+' ('+rs.length+')'+(nOrd?'<span class="q wfn">'+nOrd+' to order</span>':'')+'</summary><div>'
            +'<div class="wfr wfhd"><span>'+head+'</span><span>In stock</span><span>Keep</span><span>To order</span></div>'+rs.map(xrow).join('')+'</div></details>'}).join('')};
    const made=+(D&&D.made)||0, typed=(id,since)=>{const x=C[id];return x&&(!since||cTs(x)>since)?x:null};
    /* Dec 8 2026 (Alexandra picked "App count sticks"): a retail shelf count typed in the app stays the In stock number. It no
       longer goes back to Paired Plus with the next daily report. Each day it only changes by what Paired Plus says SOLD since
       the count (YTD units now minus YTD units when it was counted, saved as 'ry:Brand|Item'), plus boxes that came in after
       the count (Got It on On The Way, or past their normal delivery time). A count with no 'ry:' stays as typed for 14 days, then Paired Plus is used again. */
    const arrRows=(name,after)=>{const a=new Set(wwords(name));if(!a.size)return [];
      return ((D&&D.arrived)||[]).filter(q=>String(q[0])>after&&!/not listed/i.test(q[3])).filter(q=>{const b=new Set(wwords(q[3]));if(!b.size)return false;const [x,y]=a.size<=b.size?[a,b]:[b,a];
        if(x.size<2&&[...x][0].length<6)return false;return [...x].every(w=>y.has(w))&&sizeOk(name,q[3])})};
    const cDay=x=>/^\d{4}-\d\d-\d\d$/.test(x.at||'')?x.at:new Date(cTs(x)||Date.now()).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
    /* Dec 10 2026: a merged row (SAME) uses the newest count typed on any of its SKU names. Counts typed before the merge
       saved each name's own YTD as 'ry:', so their sold-since baseline is the sum of every name's 'ry:' (a name with none adds
       its YTD now, so nothing is counted as sold for it). Counts typed on the merged row after MERGED_AT saved the summed YTD.
       Only the Dec 10 pairs (flag 1 in SAME) work this way; the older pairs always saved the summed YTD. */
    const MERGED_AT=Date.parse('2026-12-11T05:00:00-05:00');
    const shelfNow=(id,name,ytd,parts)=>{const br=id.split('|')[0], ids=parts&&parts.length>1?[id].concat(parts.map(([p])=>br+'|'+p).filter(x=>x!==id)):[id];
      const cid=ids.filter(x=>C['r:'+x]).sort((a,b)=>cTs(C['r:'+b])-cTs(C['r:'+a]))[0];
      const c=cid&&C['r:'+cid];if(!c)return null;
      const base=ids.length>1&&parts.some(x=>x[2])&&!(cid===id&&cTs(c)>=MERGED_AT)
        ?(C['ry:'+cid]?{n:parts.reduce((t,[p,py])=>{const x=C['ry:'+br+'|'+p];return t+(x?+x.n:py)},0)}:null):C['ry:'+cid];
      if(made&&!(cTs(c)>made)&&!base&&cTs(c)<made-14*864e5)return null;   /* an old count with no sold-so-far number is too stale to trust: Paired Plus */
      if(made&&!(cTs(c)>made)){const b=base,y=+ytd||0,sold=b?(y>=+b.n?y-(+b.n):y):0,got=arrRows(name,cDay(c)).reduce((t,q)=>t+(+q[4]||0),0);
        return {c,n:Math.max(0,+c.n-sold+got),sold,got}}
      return {c,n:+c.n,sold:0,got:0}};
    YTD={};
    /* Alexandra, Nov 28 2026: "K18 Future Society Leave In Mask 1.7" and "K18 Leave In Mask 1.7oz" are the same mask: one row */
    const SAME=[[/future society leave in mask/i,'K18 Leave In Mask 1.7oz'],[/^love shampoo$/i,'Love Smooth Shampoo'],
      /* Alexandra, Dec 10 2026: these showed up twice on the retail list (two Paired Plus SKUs for one product on the shelf) */
      [/^igk beach club touchable texture spray$/i,'Beach Club Touchable Texture Spray',1],   /* SKU 45620 folds into 45520 */
      [/^expensive hi-shine gloss tint$/i,'IGK Expensive Clear Gloss Top Coat',1],          /* SKU 45440 folds into 46620 */
      [/^oribe mositure control masque$/i,'Moisture Control Masque',1],                     /* SKU 1120 listed twice */
      [/^protect and texturize travel duo$/i,'Oribe Protect And Texturize Travel Duo',1]];  /* SKU 48740 folds into 49110 */   /* Alexandra, Dec 2 2026: Davines Love Shampoo (SKU 180) and Love Smooth Shampoo (460) are one product */
    const shelfIn=[];((D&&D.shelf)||[]).forEach(r=>{const m=SAME.find(([re])=>re.test(r[1]));const nm=m?m[1]:r[1];
      const had=shelfIn.find(x=>x[0]===r[0]&&x[1]===nm), part=[r[1],+r[3]||0,!!(m&&m[2])];
      if(had){had[2]=(+had[2]||0)+(+r[2]||0);had[3]=(+had[3]||0)+(+r[3]||0);had[5].push(part)}else shelfIn.push([r[0],nm,r[2],r[3],r[4],[part]])});
    const shelfG={};shelfIn.forEach(([br,it,oh,ytd,pace,parts])=>{
      if(/dry textur/i.test(it)&&/davines/i.test(br))return;
      if(OFF_SHELF.has((br+'|'+it).toLowerCase().trim()))return;
      if(WASH_RE.test(it))return;   /* Alexandra, Nov 28 2026: big backbar-size shampoos and conditioners live in Wash Station Backbar only */
      const id=br+'|'+it, sn=shelfNow(id,br+' '+it,ytd,parts), c=sn&&sn.c, k=C['rk:'+id], no=NO_REORDER.test(br+' '+it);
      YTD['r:'+id]=+ytd||0;
      const ohv=sn?sn.n:+oh||0;
      if(no&&ohv<=0)return;   /* Skinny Dip: on the list until it sells out */
      const gone=!(ohv>0)&&!(+ytd>0)&&!k&&!NEW_ON_SHELF.test(br+' '+it);   /* none on the shelf and none sold this year: not carried any more (type a Keep to bring one back) */
      if(gone&&!o.canCount)return;   /* Dec 2 2026 fix: counters still see every Paired Plus product (travel sizes were missing), with Keep 0 so nothing is ordered */
      const keep=k?+k.n:(no||gone)?0:SHELF_KEEP, wq=wayQty(br+' '+it);   /* Alexandra, Nov 28 2026: keep 3 of every product on the retail shelf */
      const ord0=ohv<0?-1:Math.max(0,keep-ohv), ord=ord0>0?Math.max(0,ord0-wq):ord0;   /* on-the-way rule (Nov 28 2026) */
      (shelfG[br]||=[]).push({br,st:storeOf(br+' '+it),raw:ohv,nm:it,sub:[storeOf(br+' '+it)===ASK?'':storeOf(br+' '+it),wq&&ord0>0?Math.min(wq,ord0)+' on the way':'',+ytd?ytd+' sold this year':''].filter(Boolean).join(' · '),
        oh:ohv<0?null:ohv,keep,ord,way:!!wq&&ord0>0&&ord===0,wq:ord0>0?Math.min(wq,ord0):0,pk:'bk',cid:'r:'+id,kid:'rk:'+id,cnt:c,note:c?'Your count stays. '+(sn.sold?sn.sold+' sold since your count. ':'')+(sn.got?sn.got+' came in since your count. ':'')+'Paired Plus shows '+(+oh||0)+'.':'Not counted in the app yet, so this is the Paired Plus number. Type a count and it stays.'})});
    /* the store lists at the top follow the same Keep rule, so both always say the same number to order */
    if(D&&Array.isArray(D.shelf)){const r2=[],c2=[];
      Object.values(shelfG).flat().forEach(x=>{if(x.ord>0)r2.push([x.st,[x.ord,row(x.nm,x.br+' · '+(x.oh||0)+' on hand · keep '+x.keep+(x.wq?' · '+x.wq+' on the way':''),'Order '+x.ord,x.oh?'':'r')]]);
        else if(x.ord<0)c2.push([x.st,[0,row(x.nm,x.br+' · Paired Plus shows '+x.raw+', count the shelf','Count','b')]]);});
      ret.length=0;r2.sort((a,b)=>b[1][0]-a[1][0]).forEach(([st,[,r]])=>ret.push([st,r]));cnt.length=0;c2.forEach(([st,[,r]])=>cnt.push([st,r]));
      const rt={};r2.forEach(([st,[q]])=>{const t=(rt[st]||={n:0,k:0});t.n+=q;t.k++});
      retailCards=byStore(ret).map(([s,rs])=>'<details class="wmore wfam"><summary>'+esc(s)+'<span class="q wfn">'+rt[s].n+' to order</span></summary><div>'+storeCard(s,[totRow(rt[s])].concat(rs),s===ASK?'No store saved for these yet.':(STORE_NOTE[s]||''))+'</div></details>')
        .concat(cnt.length?[storeCard('Count First',cnt.map(x=>x[1]),'Paired Plus shows a wrong count. Count the shelf, then order if it’s low.')]:[]);}
    const shelfList=Object.keys(shelfG).length?xlist('On Retail Shelf','Every product on the retail shelf, by brand. Count only what is on the shelf here. Products in the back go on the Backbar list. Tap a brand to open it. <b>In stock</b> is your last shelf count, minus what sold since (or the Paired Plus number if it was never counted here). <b>Keep</b> is how many we want on the shelf (3 of each, unless you change it). <b>To order</b> is how many to buy to get back to that number.',
      Object.keys(shelfG).sort((a,b)=>a.localeCompare(b)).map(b=>[b,shelfG[b].sort((x,y)=>x.nm.localeCompare(y.nm,'en',{sensitivity:'base'}))]),'Product'):'';
    const bkRow=(br,i)=>{const id=br+'|'+i,c=C['k:'+id],k=C['kk:'+id],oh=c?+c.n:null,keep=k?+k.n:BACK_KEEP;   /* Alexandra, Nov 28 2026: keep 3 of each on backbar */
        const wq=wayQty(br+' '+i),o0=keep==null||oh==null?null:Math.max(0,keep-oh),o1=o0>0?Math.max(0,o0-wq):o0;   /* on-the-way rule (Nov 28 2026) */
        return {nm:i,pk:SINK_PINK.test(i)?'pk':'bk',lbl:'Backbar count',sub:[c&&c.at?'counted '+c.at:'not counted yet',wq&&o0>0?Math.min(wq,o0)+' on the way':''].filter(Boolean).join(' · '),oh,keep,ord:o1,way:!!wq&&o0>0&&o1===0,cid:'k:'+id,kid:'kk:'+id,cnt:c}};
    const bxG=backExtra(((D&&D.shelf)||[]).map(r=>[r[0],r[1],r[2],r[3]]),C).map(([b,is])=>[b,is.map(i=>bkRow(b,i))]);
    const bwG=SINK.map(([br,items])=>[br,items.map(i=>bkRow(br,i))]);
    const bbN=bwG.concat(bxG).reduce((t,[,rs])=>t+rs.filter(r=>r.ord>0).length,0);
    const backList=xlist('Backbar Products','Products we use on guests in the back, counted apart from the retail shelf. <b>In stock</b> is the last backbar count. <b>Keep</b> is how many we always want (3 of each, unless you change it). <b>To order</b> is how many to buy to get back to that number.',
      bwG,'Product',['Wash Station Backbar','The big backbar-size shampoos and conditioners we use at the wash station.'])   /* Alexandra, Nov 28 2026: "its own wash station backbar" */
      +(bxG.length?xlist('','',bxG,'Product',['Styling & More','The same products we sell, kept in the back for guests: styling products, treatments and the rest. Count only what is in the back here. Shelf counts go on the Retail list.']):'');
    /* Alexandra, Nov 28 2026: each store's color list starts closed, showing the store and its total; tap + to open it */
    const backCards=byStore(back).filter(([s])=>!(countFirst&&/recount/i.test(s))).sort((a,b)=>/^next order/i.test(a[0])-/^next order/i.test(b[0])).map(([s,rs])=>'<details class="wmore wfam"><summary>'+esc(s)+(backTot[s]?'<span class="q wfn">'+backTot[s].n+' to order</span>':/^next order/i.test(s)?'<span class="q g wfn">can wait</span>':'')+'</summary><div>'+storeCard(s,(backTot[s]?[totRow(backTot[s])]:[]).concat(rs.map(r=>typeof r==='string'?r:crow(r.cnt,'Count the shelf and back room'))).concat(prices.filter(p=>String(p[1]).toLowerCase()===s.toLowerCase()).map(([i,,p])=>row(i,'Best price here',p,'g'))))+'</div></details>');
    /* On The Way: one card per order */
    const ords={};oo.forEach(q=>(ords[q[1]+'|'+q[2]+'|'+q[0]]||=[]).push(q));
    const wayCards=Object.keys(ords).map(k=>{const [st,num,d]=k.split('|'),its=ords[k],s=its[0][5]||'Ordered',a=arrives(s);
      return '<div class="wst"><div class="top"><h2>'+esc(st)+'</h2><span class="q '+(a?'g':'b')+'">'+esc(a?'Arrives '+a:/ship/i.test(s)?'Shipped':s)+'</span></div><p>Ordered '+esc(day(d))+(num?' · #'+esc(num):'')+'</p>'
        +its.map(q=>row(q[3],'',q[4]?'Qty '+q[4]:'','g')).join('')
        +(window.WhatToOrder&&window.WhatToOrder.gotIt?'<div class="wgot"><button type="button" class="wgotb" data-gd="'+esc(d)+'" data-gs="'+esc(st)+'" data-gn="'+esc(num)+'">Got It</button><span class="wgotm" hidden></span></div>':'')+'</div>'});
    /* Just Came In (Nov 27 2026): orders marked received, or past their normal delivery time, in the last 10 days.
       Not Delivered puts one back on On The Way. D.arrived rows: [date, store, order #, item, qty, how ('got'|'auto')] */
    const arr={};((D&&D.arrived)||[]).forEach(q=>(arr[q[1]+'|'+q[2]+'|'+q[0]]||=[]).push(q));
    const gotCards=Object.keys(arr).map(k=>{const [st,num,d]=k.split('|'),its=arr[k],auto=its.some(q=>q[5]==='auto');
      return '<div class="wst"><div class="top"><h2>'+esc(st)+'</h2><span class="q g">'+(auto?'Should be here':'Came in')+'</span></div><p>Ordered '+esc(day(d))+(num?' · #'+esc(num):'')+'</p>'
        +its.map(q=>row(q[3],'',q[4]?'Qty '+q[4]:'','g')).join('')
        +(window.WhatToOrder&&window.WhatToOrder.notHere?'<div class="wgot"><button type="button" class="wgotb wnotb" data-gd="'+esc(d)+'" data-gs="'+esc(st)+'" data-gn="'+esc(num)+'">Not Delivered</button><span class="wgotm" hidden></span></div>':'')+'</div>'});
    const gotSec=gotCards.length?'<details class="wmore"><summary>Just Came In ('+gotCards.length+')</summary><div><p>Orders from the last 10 days that came in, or should have by now. If one never showed up, tap Not Delivered and it goes back on the list.</p>'+gotCards.join('')+'</div></details>':'';
    /* Nov 2 2026: the Color & Backbar button always shows, even when this week's report has no order list or this app has no color report */
    const noColor=!R?'<p>The color list comes from the weekly color report, which opens in Rose’s app and Alex’s. Ask Rose what color to order this week.</p>':'';
    const btn=(k,label,count,sub)=>'<button type="button" data-wto="'+k+'" aria-pressed="'+(view===k)+'"><span>'+label+'</span><b>'+count+'</b><small>'+sub+'</small></button>';
    const v=(k,body)=>'<div class="wv" data-wtov="'+k+'"'+(view===k?'':' hidden')+'>'+body+'<button type="button" class="wback" data-wtoback>Back To All Lists</button></div>';
    const loading=!D?'<p>'+(o.err?'Couldn’t open the inventory report right now. Check the Wi-Fi and try again.':'Opening the inventory report…')+'</p>':'';
    /* Alexandra, Dec 1 2026: "can the retail list that we can adjust counts on be under the INVENTORY tab": o.only==='shelf'
       returns just the On Retail Shelf count list (same rows, same tap-to-edit and Save) for the Inventory page */
    /* Alexandra, Dec 1 2026: "can the retail shelf count list look same ... have it all categorized same way so i can just go
       down list and add shelf count": the Inventory page's Shelf Count list is grouped by store like What To Order's Retail,
       with the brands inside, and every product has its own count box right on the row. A count saves as soon as you leave
       the box (same 'r:Brand|Item' save as the tap-to-edit rows), and the box keeps the number you typed. */
    if(o.only==='shelf'){
      if(!D) return css+'<div class="wto"><p>'+(o.err?'Couldn’t open the inventory report right now. Check the Wi-Fi and try again.':'Opening the retail list…')+'</p></div>';
      const all=Object.values(shelfG).flat();
      if(!all.length) return css+'<div class="wto"><p>No retail products in today’s report.</p></div>';
      const done=all.filter(r=>r.cnt).length;
      const scRow=r=>'<div class="wsc"><span><b'+(r.pk?' class="w'+r.pk+'"':'')+'>'+esc(r.nm)+'</b><small class="wscs">'+(r.cnt?'Counted'+(r.cnt.at?' '+esc(r.cnt.at):''):'Paired Plus shows '+esc(r.raw))+'</small></span>'
        +(o.canCount?'<input type="number" inputmode="numeric" min="0" max="9999" placeholder="Count" aria-label="Shelf count for '+esc(r.nm)+'" data-cid="'+esc(r.cid)+'" data-nm="'+esc(r.nm)+'" value="'+(r.cnt?esc(r.cnt.n):'')+'">':'<span class="wfv">'+(r.oh==null?'–':fmt(r.oh))+'</span>')+'</div>';
      const g={};all.forEach(r=>{((g[r.st]||={})[r.br]||=[]).push(r)});
      const stores=Object.keys(g).sort((a,b)=>(a===ASK)-(b===ASK)||a.localeCompare(b));
      const body=stores.map(st=>{const brs=g[st],rs=Object.values(brs).flat(),k='shelf|'+st,c=rs.filter(r=>r.cnt).length;
        return '<details class="wmore wfam" data-wk="'+esc(k)+'"'+(OPEN.has(k)?' open':'')+'><summary>'+esc(st===ASK?'Other Stores':st)+'<span class="q '+(c===rs.length?'g':'wfn')+'">'+c+' of '+rs.length+' counted</span></summary><div>'
          +Object.keys(brs).sort((a,b)=>a.localeCompare(b)).map(b=>'<h3 class="wsch">'+esc(b)+'</h3>'+brs[b].sort((x,y)=>x.nm.localeCompare(y.nm,'en',{sensitivity:'base'})).map(scRow).join('')).join('')+'</div></details>'}).join('');
      return css+'<style>.wto .wsc{display:grid;grid-template-columns:1fr 84px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.wto .wsc>span{min-width:0}'
        +'.wto .wsc small{display:block;color:var(--soft,#5f5b55);font-size:12px}.wto .wsc small.ok{color:#2f5d46;font-weight:600}.wto .wsc small.err{color:#8a2a22;font-weight:600}'
        +'.wto .wsc input{width:84px;box-sizing:border-box;font:inherit;font-size:18px;padding:8px;border:1px solid var(--line,#e2ded5);border-radius:6px;text-align:center;background:var(--card,#fff);color:var(--ink,#121212)}'
        +'.wto .wsc input:focus{border-color:var(--ink,#121212);outline:none}.wto .wsch{margin:14px 0 4px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--green,#2f5d46)}</style>'
        +'<div class="wto"><h2 class="wfh">Shelf Count</h2><p>Grouped by where we buy it, the same as What To Order. Tap a store, then go down the list and type how many are on the retail shelf. Each count saves by itself a second after you type it. No Save button needed. Fix the count in Paired Plus too, or it goes back with tomorrow’s report.</p>'
        +'<p class="wsct"><b>'+done+' of '+all.length+'</b> counted since the last report.</p>'+body+'</div>';
    }
    /* Spa Backbar Inventory (Alexandra, Dec 10 2026): one drop-down per title, a count box on every row. Needs no report, so it opens right away. */
    if(o.only==='spaback'){
      const rows=SPA_BACK.map(([t,is])=>[t,is.map(([nm,note])=>{const cid='sb:'+t+'|'+nm;return {nm,note,cid,cnt:C[cid]}})]);
      const all=rows.flatMap(([,rs])=>rs), done=all.filter(r=>r.cnt).length;
      const sbRow=r=>'<div class="wsc"><span><b>'+esc(r.nm)+'</b>'+(r.note?'<small>'+esc(r.note)+'</small>':'')+'<small class="wscs">'+(r.cnt?'Counted'+(r.cnt.at?' '+esc(r.cnt.at):''):'Not counted yet')+'</small></span>'
        +(o.canCount?'<input type="number" inputmode="numeric" min="0" max="9999" placeholder="Count" aria-label="Spa backbar count for '+esc(r.nm)+'" data-cid="'+esc(r.cid)+'" data-nm="'+esc(r.nm)+' (Spa Backbar)" value="'+(r.cnt?esc(r.cnt.n):'')+'">':'<span class="wfv">'+(r.cnt?esc(r.cnt.n):'–')+'</span>')+'</div>';
      const body=rows.map(([t,rs])=>{const k='sback|'+t,c=rs.filter(r=>r.cnt).length;
        return '<details class="wmore wfam" data-wk="'+esc(k)+'"'+(OPEN.has(k)?' open':'')+'><summary>'+esc(t)+'<span class="q '+(c===rs.length?'g':'wfn')+'">'+c+' of '+rs.length+' counted</span></summary><div>'+rs.map(sbRow).join('')+'</div></details>'}).join('');
      return css+'<style>.wto .wsc{display:grid;grid-template-columns:1fr 84px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.wto .wsc>span{min-width:0}'
        +'.wto .wsc small{display:block;color:var(--soft,#5f5b55);font-size:12px}.wto .wsc small.ok{color:#2f5d46;font-weight:600}.wto .wsc small.err{color:#8a2a22;font-weight:600}'
        +'.wto .wsc input{width:84px;box-sizing:border-box;font:inherit;font-size:18px;padding:8px;border:1px solid var(--line,#e2ded5);border-radius:6px;text-align:center;background:var(--card,#fff);color:var(--ink,#121212)}'
        +'.wto .wsc input:focus{border-color:var(--ink,#121212);outline:none}</style>'
        +'<div class="wto"><h2 class="wfh">Spa Backbar Inventory</h2><p>What the spa room uses on guests: BR, brows, tint, wax and supplies. Count only what is in the spa back room here. Tap a title, then type how many we have. Each count saves by itself a second after you type it.</p>'
        +'<p class="wsct"><b>'+done+' of '+all.length+'</b> counted.</p>'+body+'</div>';
    }
    /* Alexandra, Dec 8 2026: "it needs to be in a specific backbar styling inventory list": the styling products kept in the back
       (Backbar > Styling & More) get their own count list, apart from the retail Shelf Count. Same count boxes; saves as 'k:Brand|Item'. */
    if(o.only==='backstyle'){
      if(!D) return css+'<div class="wto"><p>'+(o.err?'Couldn’t open the inventory report right now. Check the Wi-Fi and try again.':'Opening the backbar list…')+'</p></div>';
      const all=bxG.flatMap(([b,rs])=>rs.map(r=>Object.assign({br:b},r)));
      if(!all.length) return css+'<div class="wto"><p>No backbar styling products yet.</p></div>';
      const done=all.filter(r=>r.cnt).length;
      const bsRow=r=>'<div class="wsc"><span><b class="w'+r.pk+'">'+esc(r.nm)+'</b><small class="wscs">'+(r.cnt?'Counted'+(r.cnt.at?' '+esc(r.cnt.at):''):'Not counted yet')+'</small></span>'
        +(o.canCount?'<input type="number" inputmode="numeric" min="0" max="9999" placeholder="Count" aria-label="Backbar count for '+esc(r.nm)+'" data-cid="'+esc(r.cid)+'" data-nm="'+esc(r.nm)+' (Backbar)" value="'+(r.cnt?esc(r.cnt.n):'')+'">':'<span class="wfv">'+(r.oh==null?'–':fmt(r.oh))+'</span>')+'</div>';
      const body=bxG.map(([b,rs])=>{const k='bstyle|'+b,c=rs.filter(r=>r.cnt).length;
        return '<details class="wmore wfam" data-wk="'+esc(k)+'"'+(OPEN.has(k)?' open':'')+'><summary>'+esc(b)+'<span class="q '+(c===rs.length?'g':'wfn')+'">'+c+' of '+rs.length+' counted</span></summary><div>'+rs.map(bsRow).join('')+'</div></details>'}).join('');
      return css+'<style>.wto .wsc{display:grid;grid-template-columns:1fr 84px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line,#e2ded5);font-size:14px}.wto .wsc>span{min-width:0}'
        +'.wto .wsc small{display:block;color:var(--soft,#5f5b55);font-size:12px}.wto .wsc small.ok{color:#2f5d46;font-weight:600}.wto .wsc small.err{color:#8a2a22;font-weight:600}'
        +'.wto .wsc input{width:84px;box-sizing:border-box;font:inherit;font-size:18px;padding:8px;border:1px solid var(--line,#e2ded5);border-radius:6px;text-align:center;background:var(--card,#fff);color:var(--ink,#121212)}'
        +'.wto .wsc input:focus{border-color:var(--ink,#121212);outline:none}</style>'
        +'<div class="wto"><h2 class="wfh">Backbar Styling Inventory</h2><p>Styling products, treatments and the rest that we keep in the back for guests. Count only what is in the back room here. Shelf counts go on the Retail Shelf Count list. Each count saves by itself a second after you type it.</p>'
        +'<p class="wsct"><b>'+done+' of '+all.length+'</b> counted.</p>'+body+'</div>';
    }
    if(o.only==='shelf') return css+'<div class="wto">'+(D?(shelfList||'<p>No retail products in today’s report.</p>'):'<p>'+(o.err?'Couldn’t open the inventory report right now. Check the Wi-Fi and try again.':'Opening the retail list…')+'</p>')+'</div>';
    let h=css+'<div class="wto"><div><h1>What To Order</h1><p>'+(D&&D.asOf?'Retail from the inventory report dated '+esc(String(D.asOf).replace(/,\s*\d{4}$/,''))+'. ':'')
      +(R&&R.week?'Color from the week of '+esc(R.week)+'. ':'')+'A new report comes in every week, so Monday is the day to order.</p></div>'
      +'<div class="wpick" role="group" aria-label="Choose a list">'+btn('retail','Retail',ret.length+cnt.length,'for the shelf')
      +btn('bb','Backbar',bbN,'wash station and styling')+btn('back','Color',backN,'color and supplies')+btn('way','On The Way',Object.keys(ords).length,Object.keys(ords).length===1?'order':'orders')+'</div>'
      +v('retail',loading||(retailCards.length?'<p>Grouped by where we buy it. Open the store and order the amount shown.</p>'+retailCards.join(''):'<p>Nothing to reorder this week.</p>')+(D?shelfList:''))
      +v('back',noColor||(upd+countFirst+(backCards.length?'<p>Suggested from this week’s color report. Check the shelf and back room first, and only order what we really don’t have.</p>'+backCards.join(''):'<p>Nothing on this week’s color order list.</p>')+ohCard))
      +v('bb',backList)
      +v('way',(wayCards.length?'<p>From the order emails in info@. Don’t order these again. When a box comes in, tap Got It and receive it in Paired Plus. An order also leaves this list on its own once its normal delivery time has passed.</p>'+wayCards.join(''):'<p>Nothing on the way right now.</p>')+gotSec)
      +(o.countsHint?'<p>'+esc(o.countsHint)+'</p>':'');
    if(window.Ordering) h+='<details class="wmore"><summary>All Stores, Logins &amp; Amazon Lists</summary><div>'+Ordering.html(o.mode||'full',prices,o.logins).replace(/<h1>Ordering<\/h1>/,'')+'</div></details>';
    /* remembered open brands (see OPEN above): each drop-down gets a key from its list, its heading and its name */
    let cur='',head='';
    h=h.replace(/<div class="wv" data-wtov="(\w+)"|<h2 class="wfh">([^<]*)<\/h2>|<details class="wmore([^"]*)"([^>]*)><summary>([^<]*)/g,(m,v,hd,cls,attrs,sum)=>{
      if(v!=null){cur=v;head='';return m}
      if(hd!=null){head=hd;return m}
      if(/data-cf/.test(attrs))return m;
      const k=cur+'|'+head+'|'+String(sum).replace(/\s*\(\d+\)\s*$/,'').trim();
      return '<details class="wmore'+cls+'"'+attrs+' data-wk="'+esc(k)+'"'+(OPEN.has(k)?' open':'')+'><summary>'+sum});
    return h+'</div>';
  }
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('.wcbtn,.wcsave'); if(!t) return;
    const r=t.closest('.wc'), inBox=r.querySelector('.wcin'), inp=inBox.querySelector('input'), done=r.querySelector('.cdone'), btn=r.querySelector('.wcbtn');
    if(t.classList.contains('wcbtn')){btn.hidden=true;inBox.hidden=false;inp.focus();return}
    const n=Number(inp.value); if(inp.value===''||!(n>=0&&n<=9999)||Math.floor(n)!==n){inp.focus();return}
    /* Nov 30 2026: shows as counted right away; the save finishes in the background (box opens again if it fails) */
    r.classList.remove('err');done.textContent='Counted '+n+' · saving…';done.hidden=false;inBox.hidden=true;btn.hidden=false;btn.textContent='Recount';
    Promise.resolve(window.WhatToOrder.saveCount?window.WhatToOrder.saveCount(r.dataset.cid,r.dataset.citem,n):Promise.reject())
      .then(()=>{done.textContent='Counted '+n+' · just now'})
      .catch(()=>{r.classList.add('err');done.textContent='Didn’t save. Check the Wi-Fi and tap Save again.';btn.hidden=true;inBox.hidden=false;inp.value=String(n)});
  });
  /* Shelf Count boxes (Dec 1 2026): save when the box loses focus; Enter jumps to the next box */
  /* Dec 2 2026 fix: the last box typed before leaving never lost focus, so it never saved (Alexandra's Dec 1 count).
     Now a box also saves 1.5 seconds after typing stops, and any unsaved box saves when the app is closed or hidden. */
  const scT=new Map(),scSave=i=>{clearTimeout(scT.get(i));scT.delete(i);if(i.value===''||i.dataset.sv===i.value)return;i.dispatchEvent(new Event('change',{bubbles:true}))};
  document.addEventListener('input',e=>{const i=e.target;if(!i||!i.matches||!i.matches('.wsc input'))return;clearTimeout(scT.get(i));scT.set(i,setTimeout(()=>scSave(i),1500))});
  const scFlush=()=>{[...scT.keys()].forEach(scSave)};
  window.addEventListener('pagehide',scFlush);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')scFlush()});
  document.addEventListener('change',e=>{const i=e.target;if(!i||!i.matches||!i.matches('.wsc input'))return;
    const s=i.parentNode.querySelector('.wscs'),v=i.value;if(v===''||i.dataset.sv===v)return;clearTimeout(scT.get(i));scT.delete(i);const n=Number(v);
    if(!(n>=0&&n<=9999)||Math.floor(n)!==n){s.textContent='Type a whole number';s.className='wscs err';return}
    if(!window.WhatToOrder.saveCount){s.textContent='Can’t save here';s.className='wscs err';return}
    s.textContent='Saving '+n+'…';s.className='wscs';
    const cid=i.dataset.cid,again=()=>[...document.querySelectorAll('.wsc input')].find(x=>x.dataset.cid===cid)||i;
    i.dataset.sv=v;withBase(window.WhatToOrder.saveCount,cid,i.dataset.nm,n).then(()=>{const x=again(),t=x.parentNode.querySelector('.wscs');x.dataset.sv=v;t.textContent='Saved '+n;t.className='wscs ok'})
      .catch(()=>{const x=again(),t=x.parentNode.querySelector('.wscs');delete i.dataset.sv;delete x.dataset.sv;x.value=String(n);t.textContent='Didn’t save. Check the Wi-Fi, then tap the box and try again.';t.className='wscs err'});
  });
  document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.matches||!e.target.matches('.wsc input'))return;e.preventDefault();
    const all=[...document.querySelectorAll('.wsc input')].filter(x=>x.offsetParent),k=all.indexOf(e.target);if(all[k+1])all[k+1].focus();else e.target.blur()});
  /* Full Color List edits (Alexandra, Nov 27 2026: "an option for us to adjust those counts when we want"): tap a shade to
     type a new shelf count (saved as 'b:Brand|Line|Shade', same as Backbar counts) or change its Keep (saved as
     'k:Brand|Line|Shade'; the color refresh orders up to exactly that number). To Order updates here right away. */
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('.wfe,.wfm,.wfp,.wfs,.wfx'); if(!t) return;
    if(t.classList.contains('wfe')){const ed=t.nextElementSibling;if(!ed||!ed.classList.contains('wfed'))return;
      ed.hidden=!ed.hidden;t.setAttribute('aria-expanded',String(!ed.hidden));if(!ed.hidden){const i=ed.querySelector('input');if(i)i.focus()}return}
    const ed=t.closest('.wfed'),row=ed.previousElementSibling,kb=ed.querySelector('.wfk b'),msg=ed.querySelector('.wfmsg'),inp=ed.querySelector('input');
    if(t.classList.contains('wfm')||t.classList.contains('wfp')){kb.textContent=String(Math.max(0,Math.min(99,(+kb.textContent||0)+(t.classList.contains('wfp')?1:-1))));return}
    if(t.classList.contains('wfx')){ed.hidden=true;row.setAttribute('aria-expanded','false');kb.textContent=row.dataset.keep||'0';inp.value='';msg.hidden=true;return}
    const keep=+kb.textContent, keepCh=String(keep)!==String(row.dataset.keep)&&!(row.dataset.keep===''&&keep===0), cnt=inp.value===''?null:Number(inp.value);
    if(cnt!=null&&!(cnt>=0&&cnt<=9999&&Math.floor(cnt)===cnt)){inp.focus();return}
    if(!keepCh&&cnt==null){ed.hidden=true;row.setAttribute('aria-expanded','false');return}
    const save=window.WhatToOrder.saveCount, id=row.dataset.fid, cid=row.dataset.cid||('b:'+id), kid=row.dataset.kid||('k:'+id), nm=row.dataset.nm;
    if(!save) return;
    /* Nov 30 2026 (Alexandra: "the app overall takes a while to save"): the new numbers show right away and the save
       finishes in the background. If it doesn't go through, the old numbers come back and it says to tap Save again. */
    const v=row.querySelectorAll('.wfv'), was={keep:row.dataset.keep,oh:row.dataset.oh,v:[...v].map(x=>x.innerHTML),o:row.classList.contains('wfo'),p:ed.querySelector('p').innerHTML};
    const noKeep=!keepCh&&row.dataset.keep==='',oh=cnt!=null?cnt:(+row.dataset.oh||0),q=noKeep?0:Math.max(0,Math.ceil(Math.round((keep-oh-(+row.dataset.way||0)-0.25)*100)/100));
    if(!noKeep)row.dataset.keep=String(keep);row.dataset.oh=String(oh);v[0].textContent=String(oh);v[1].textContent=noKeep?'–':String(keep);
    v[2].innerHTML=q>0?'<em class="q r">'+q+'</em>':'<em class="q g">0</em>';row.classList.toggle('wfo',q>0);
    ed.classList.remove('err');inp.value='';ed.querySelector('p').innerHTML='In stock now: about <b>'+oh+'</b>'+(cnt!=null?' · counted '+cnt+' just now':'');
    /* Nov 30 2026 (Alexandra: stuck on "Saving…"): the box closes right away and the row says "saving" until it's done.
       It used to wait in the open box, and if the page redrew meanwhile that box was a copy that never heard back. */
    ed.hidden=true;row.setAttribute('aria-expanded','false');msg.hidden=true;
    const sub=()=>{const r=findRow(row);let s=r&&r.querySelector('.wfsv');if(r&&!s){s=document.createElement('small');s.className='wfsv';r.firstElementChild.appendChild(s)}return s};
    const say=t=>{const s=sub();if(s)s.textContent=t};
    say('Saving '+(cnt!=null?cnt:'Keep '+keep)+'…');
    Promise.all([cnt!=null?withBase(save,cid,nm,cnt):null,keepCh?save(kid,'Keep: '+nm,keep):null])
      .then(()=>{say('Saved just now');setTimeout(()=>{const s=sub();if(s&&s.textContent==='Saved just now')s.remove()},4000)})
      .catch(()=>{const r=findRow(row)||row,e2=r.nextElementSibling,vv=r.querySelectorAll('.wfv');r.dataset.keep=was.keep;r.dataset.oh=was.oh;vv.forEach((x,i)=>{x.innerHTML=was.v[i]});r.classList.toggle('wfo',was.o);
        say('Didn’t save');if(e2&&e2.classList.contains('wfed')){e2.hidden=false;r.setAttribute('aria-expanded','true');e2.querySelector('p').innerHTML=was.p;
        const i2=e2.querySelector('input'),k2=e2.querySelector('.wfk b'),m2=e2.querySelector('.wfmsg');if(cnt!=null&&i2)i2.value=String(cnt);if(k2)k2.textContent=String(keep);e2.classList.add('err');if(m2){m2.textContent='Didn’t save. Check the Wi-Fi and tap Save again.';m2.hidden=false}}});
  });
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('wfe')){e.preventDefault();e.target.click()}
    else if(e.key==='Enter'&&e.target.closest&&e.target.closest('.wfed')&&e.target.tagName==='INPUT'){e.target.closest('.wfed').querySelector('.wfs').click()}});
  /* Got It (Nov 27 2026): marks the whole order Received on the On Order sheet; the counts and color list pick it up from there */
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('.wgotb'); if(!b) return;
    const not=b.classList.contains('wnotb'), fn=not?window.WhatToOrder.notHere:window.WhatToOrder.gotIt; if(!fn) return;
    const card=b.closest('.wst'), m=b.parentNode.querySelector('.wgotm'), label=b.textContent;
    b.disabled=true; b.textContent='Saving';
    Promise.resolve(fn(b.dataset.gd,b.dataset.gs,b.dataset.gn))
      .then(()=>{b.hidden=true;m.textContent=not?'Okay. This order is back on the On The Way list.':'Got it. This order leaves the list and its boxes get added to the counts.';m.hidden=false;card.classList.add('wgone')})
      .catch(()=>{b.disabled=false;b.textContent=label;m.textContent='Didn’t save. Check the Wi-Fi and tap '+label+' again.';m.hidden=false});
  });
  document.addEventListener('toggle',e=>{if(e.target&&e.target.matches&&e.target.matches('details[data-cf]'))window.__wtoCfOpen=e.target.open},true);
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('.wcin')){const b=e.target.closest('.wcin').querySelector('.wcsave');if(b)b.click()}});
  document.addEventListener('click',e=>{
    const bk=e.target.closest&&e.target.closest('[data-wtoback]');
    if(bk){const box=bk.closest('.wto'),pk=box&&box.querySelector('.wpick');if(pk) pk.scrollIntoView({behavior:'smooth',block:'start'});return}
    const b=e.target.closest&&e.target.closest('[data-wto]'); if(!b) return;
    view=b.dataset.wto; const box=b.closest('.wto'); if(!box) return;
    box.querySelectorAll('[data-wto]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    box.querySelectorAll('[data-wtov]').forEach(x=>{x.hidden=x.dataset.wtov!==view});
    const open=box.querySelector('[data-wtov="'+view+'"]'); if(open&&open.getBoundingClientRect().top>window.innerHeight*0.6) open.scrollIntoView({behavior:'smooth',block:'start'});
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('.wupdb'); if(!b||!window.WhatToOrder.saveCount) return;
    const m=b.closest('.wupd').querySelector('.wupdm'); b.disabled=true; b.textContent='Asking';
    Promise.resolve(window.WhatToOrder.saveCount('req:update','Update What To Order',1))
      .then(()=>{const now=Date.now();try{localStorage.setItem('wtoAsk',String(now))}catch(x){}
        b.textContent='Asked';m.textContent='Got it. The list is updating now with your counts. It can take up to an hour. Then close the app and open it again, and the time above changes.'})
      .catch(()=>{b.disabled=false;b.textContent='Update What To Order';m.textContent='Didn’t go through. Check the Wi-Fi and tap it again.'});
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('.wfc'); if(!b) return;
    const card=b.closest('.wst'), st=b.dataset.st, m=card.querySelector('.wfcm'), items=[];
    card.querySelectorAll('.wr').forEach(r=>{const nm=r.querySelector('b'),q=r.querySelector('.qty,.q');if(!nm||!q)return;
      const k=(q.textContent.match(/^×\s*(\d+)/)||q.textContent.match(/^Order (\d+)/)||[])[1];if(k)items.push(nm.textContent.trim()+' x '+k)});
    const claude=b.classList.contains('wfcc');
    /* Alexandra, Nov 28 2026: always check every earlier order (store order history + order emails) for things not here yet before filling a cart */
    const text=claude?'Please fill my '+st+' cart (stop before checkout, never place the order). First check all my earlier orders from every store (order history + order emails) and leave out anything already ordered or not here yet'+(st==='DePasquale'?'':'. DePasquale first: if DePasquale carries an item and has it in stock, put it in my DePasquale cart instead (it costs less there); use '+st+' only if DePasquale is sold out')+':\n'+items.join('\n'):items.join('\n');
    const done=()=>{m.textContent=claude?'Copied. In the Claude chat that just opened, tap the message box, paste, and send. Claude fills the cart and tells you when it is ready to check.':'List copied ('+items.length+' items). Paste it into the store search or quick order box.';m.hidden=false};
    const go=claude?PROJ:b.dataset.url;
    if(go) window.open(go,'_blank','noopener');
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(text):Promise.reject()).then(done,()=>{m.textContent='Couldn’t copy on this device. Here is the list:\n'+text;m.style.whiteSpace='pre-line';m.hidden=false});
  });
  window.WhatToOrder=Object.assign(window.WhatToOrder||{},{html,storeOf,arrives,SINK,SINK_PINK,snap,restore,WASH_RE,backExtra,sinkOf,SPA_BACK,ytdOf:id=>YTD[id]});
})();
