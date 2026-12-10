/* New In The Salon (Alexandra, Dec 10 2026): when a new retail product or product line comes in, the Product Line Watch
   adds it to tools/team.json "newItems" and the next publish seals it into every staff page (mine.newItems). Then, with no
   emails and no per-item OK:
   1) it shows as an update in Taffeta Calendar · Updates From Alex & Events on Home (5 days new, then Past Updates),
   2) it joins Prices → Home Care, so she can star it as a go-to (RX cards pick it up too),
   3) it gets a Learn card at the top of PK Knowledge (publish.mjs adds the "New In The Salon" group).
   Items only reach team.json once their show date has come: embargoed, not-for-sale and gratis items never go in.
   Uses the app's own h(), S, RX_PRICES, RX_BRANDS, navGo(), render() at call time. */
(function(){
const DAY=864e5, FRESH=5, KEEP=30;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
const dOf=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const ago=s=>Math.floor((dOf(today())-dOf(s))/DAY);
const money=p=>p==null||p===''?'':'$'+(Number.isInteger(+p)?+p:(+p).toFixed(2));

/* everything sealed into her page whose day has come (publish.mjs already leaves out future ones; this is a second lock) */
function items(){
  const L=(typeof S!=='undefined'&&S.mine&&S.mine.newItems)||[];
  return L.filter(x=>x&&x.name&&x.show&&x.show<=today());
}

/* 2) Home Care list: add each new product once, keep the A to Z order, give a new brand its own drop-down */
let merged='';
function mergeRx(){
  if(typeof RX_PRICES==='undefined') return;
  const L=items(), sig=L.map(x=>x.name).join('|'); if(sig===merged) return; merged=sig;
  const k=n=>String(n).replace(/^Biologique Recherche /,'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  L.forEach(x=>{
    if(x.price==null||x.price==='') return;   // no shelf price yet: announce it, but keep it off the price list
    const side=x.side==='skin'?'skin':'hair', list=RX_PRICES[side];
    if(RX_PRICES.hair.concat(RX_PRICES.skin).some(r=>r[0]===x.name)) return;
    list.push([x.name,Number(x.price)]);
    list.sort((a,b)=>k(a[0]).localeCompare(k(b[0]),'en',{numeric:true}));
    if(x.brand&&typeof RX_BRANDS!=='undefined'&&!RX_BRANDS.includes(x.brand)&&String(x.name).startsWith(x.brand)) RX_BRANDS.push(x.brand);
  });
}
function isNew(name){return items().some(x=>x.name===name&&ago(x.show)<KEEP)}

function goLearn(){if(typeof navGo==='function')navGo('pk')}
function goStar(x){
  if(typeof PR_SIDE!=='undefined'){PR_SIDE='ret';PR_Q=x.name.replace(/^Biologique Recherche /,'');}
  if(typeof navGo==='function')navGo('prices');
}
const line=x=>(x.line?'New line in the salon: ':'New in the salon: ')+x.name+(x.price!=null&&x.price!==''?', '+money(x.price):'')+'.'+(x.blurb?' '+x.blurb:'');

/* 1) the update rows for Taffeta Calendar: same shape as Alex's updates, plus two buttons */
function updates(){
  return items().filter(x=>ago(x.show)<KEEP).map(x=>({news:x,details:line(x),by:'New In The Salon',sent:dOf(x.show).getTime(),old:ago(x.show)>=FRESH}));
}
function acts(x){
  return h('div',{class:'tc-acts'},
    h('button',{type:'button',class:'tdlink',onclick:goLearn},'Learn About It'),
    x.price!=null&&x.price!==''?h('button',{type:'button',class:'tdlink',onclick:()=>goStar(x)},'Star It In Home Care'):null);
}

/* fallback when the calendar can't load: a small card of its own on Home */
function card(){
  const L=updates().filter(u=>!u.old); if(!L.length) return null;
  return h('div',{class:'sec2'},h('span',{class:'lbl'},'New In The Salon'),
    L.map(u=>h('div',{class:'ann'},h('p',{},u.details),acts(u.news),h('small',{},niceDay(u.news.show)))));
}

window.News={items,mergeRx,isNew,updates,acts,card};
})();
