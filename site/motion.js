/* Taffeta soft motion for taffetadesign.com (Showit). One add-on file.
   Keeps every page exactly where it is; only adds soft fades and a few small touches.
   Loaded by ONE script tag in Showit. Photos live in ./img/.
   Holiday garland + tree turn themselves off after HOLIDAY_END.
   To switch everything off fast: set OFF = true below (or remove the script tag in Showit). */
(function(){
  var OFF = false;
  if(OFF || window.__tmLive) return; window.__tmLive = 1;
  if(!document.querySelector || !window.IntersectionObserver) return;
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/[^\/]+(\?.*)?$/, '') : 'https://prettyteam.taffetadesign.com/site/';
  var IMG = BASE + 'img/';
  var path = location.pathname.replace(/\/+$/, '') || '/';
  var HOME = path === '/';
  var HOLIDAY_END = new Date(2027, 0, 2); // garland and tree come down Jan 2
  var HOLIDAY = new Date() < HOLIDAY_END;

  // Gift Cards button on every page (12-07: guests could not find where to buy gift cards).
  // Black button bottom right on computer, bottom center on phone. Links to our online gift card shop.
  var GIFT='https://ppweb.prosoinc.com/?ac=16288#/giftcards';
  function giftBtn(){
    if(document.querySelector('.tm-gc'))return;
    var st=document.createElement('style');
    st.textContent='.tm-gc{position:fixed;z-index:2147483000;right:44px;bottom:28px;display:inline-flex;align-items:center;justify-content:center;gap:10px;height:48px;padding:0 28px;background:#181818;color:#fff!important;font:14px/1 "Tenor Sans",Georgia,serif;letter-spacing:.14em;text-decoration:none!important;border:1px solid #fff;box-shadow:0 6px 18px rgba(0,0,0,.22);transition:background .25s,color .25s;-webkit-tap-highlight-color:transparent}'+
      '.tm-gc:hover{background:#fff;color:#181818!important;border-color:#181818}'+
      '.tm-gc svg{width:18px;height:18px;flex:none}'+
      '@media (max-width:767px){.tm-gc{right:auto;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));height:46px;padding:0 24px;font-size:13px;white-space:nowrap}}'+
      '@media print{.tm-gc{display:none}}'+
      // phone menu open: hide the floating button and the garland so the menu is clear
      'body:has(.shwt-canvas[class*=header] .mobile-view:not(.shwt-hidden)) :is(.tm-gc,.tm-gar,.tm-gs,.tm-bow){display:none!important}';
    document.head.appendChild(st);
    var a=document.createElement('a');a.className='tm-gc';a.href=GIFT;a.target='_blank';a.rel='noopener';
    a.setAttribute('aria-label','Buy a Taffeta gift card online');
    a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="8" width="18" height="13"/><path d="M3 12h18M12 8v13M12 8c-1.5-3-5-4-5.5-2S9 8 12 8zm0 0c1.5-3 5-4 5.5-2S15 8 12 8z"/></svg>GIFT CARDS';
    document.body.appendChild(a);
  }

  // Gift Cards on the main top menu (12-07, her ask "put it on the main bar at the top ... for holidays").
  // Computer: a copy of the SHOP menu word, placed just left of SALON & SPA with the same gap.
  // Phone menu: added under PRETTY NEWS; BOOK NOW and the logo below move down one row.
  function giftNav(){
    if(document.querySelector('.tm-gcn'))return;
    var txt=function(e){return (e.textContent||'').replace(/\s+/g,' ').trim().toUpperCase()};
    var px=function(e,k){return parseFloat(getComputedStyle(e)[k])||0};
    var tw=function(e){var r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()};
    var views=[];
    [].slice.call(document.querySelectorAll('.shwt-canvas')).filter(function(c){return /\bheader/.test(c.className)}).forEach(function(c){
      [].slice.call(c.querySelectorAll('.shwt-canvas-view')).forEach(function(v){
        var items=[].slice.call(v.children).filter(function(e){return e.classList.contains('shwt-text')});
        var find=function(t){return items.find(function(e){return txt(e)===t})};
        var shop=find('SHOP'); if(!shop)return;
        views.push({v:v,items:items,shop:shop,salon:find('SALON & SPA'),news:find('PRETTY NEWS'),mob:/mobile/.test(v.className)});
      });
    });
    // Computer: measure once on the menu you can see, then use the same spot in every menu copy
    var spot=null;
    views.forEach(function(o){ if(spot||o.mob||!o.salon||!o.salon.getBoundingClientRect().width)return;
      var nx=o.items.filter(function(e){return px(e,'left')>px(o.salon,'left')+5&&Math.abs(px(e,'top')-px(o.salon,'top'))<20&&e.getBoundingClientRect().width}).sort(function(x,y){return px(x,'left')-px(y,'left')})[0];
      var sr=tw(o.salon),gap=nx?Math.max(28,tw(nx).left-sr.right):40;
      var probe=o.shop.cloneNode(true);probe.style.cssText='position:absolute;visibility:hidden;width:auto;white-space:nowrap';probe.querySelectorAll('*').forEach(function(e){e.style.whiteSpace='nowrap';if(!e.children.length&&/shop/i.test(e.textContent))e.textContent='Gift Cards'});
      o.v.appendChild(probe);var w=Math.ceil(tw(probe).width)+2;probe.remove();
      var textLeft=px(o.salon,'left')+(sr.left-o.salon.getBoundingClientRect().left);
      spot={left:Math.round(textLeft-gap-w),top:px(o.salon,'top'),w:w,moves:{}};
      // Not enough room left of the menu (beside the logo)? Spread every menu word evenly from the logo to PRETTY NEWS.
      var logo=[].slice.call(o.v.children).filter(function(e){return e.classList.contains('shwt-image-element')&&e.getBoundingClientRect().width}).sort(function(x,y){return x.getBoundingClientRect().left-y.getBoundingClientRect().left})[0];
      var minX=logo?logo.getBoundingClientRect().right+28:0, giftX=sr.left-gap-w;
      if(giftX<minX){
        var row=o.items.filter(function(e){return Math.abs(px(e,'top')-px(o.salon,'top'))<20&&e.getBoundingClientRect().width&&!/BOOK NOW/.test(txt(e))}).sort(function(x,y){return tw(x).left-tw(y).left});
        var right=tw(row[row.length-1]).right, tot=w, k;
        row.forEach(function(e){tot+=tw(e).width});
        var g2=(right-minX-tot)/row.length;
        if(g2>=16){
          var x=minX; spot.left=Math.round(px(o.salon,'left')+(x-o.salon.getBoundingClientRect().left)); x+=w+g2;
          row.forEach(function(e){var r=tw(e),er=e.getBoundingClientRect();spot.moves[txt(e)]=Math.round(px(e,'left')+(x-r.left));x+=r.width+g2});
        }
      }
    });
    views.forEach(function(o){
      var a=o.shop.cloneNode(true);a.classList.add('tm-gcn');
      if(a.tagName==='A'){a.href=GIFT;a.target='_blank';a.rel='noopener'}
      a.querySelectorAll('*').forEach(function(e){e.style.whiteSpace='nowrap';if(!e.children.length&&/shop/i.test(e.textContent))e.textContent='Gift Cards'});
      a.setAttribute('aria-label','Buy a gift card online');a.style.whiteSpace='nowrap';
      if(!o.mob){ if(!spot)return;
        o.items.forEach(function(e){var m=spot.moves[txt(e)];if(m!=null&&Math.abs(px(e,'top')-spot.top)<20)e.style.left=m+'px'});
        a.style.left=spot.left+'px';a.style.top=spot.top+'px';a.style.width=spot.w+'px'; o.v.appendChild(a); }
      else if(o.news){
        var nt=px(o.news,'top');
        var prev=o.items.filter(function(e){return px(e,'top')<nt-5&&Math.abs(px(e,'left')-px(o.news,'left'))<10}).sort(function(x,y){return px(y,'top')-px(x,'top')})[0];
        var step=prev?nt-px(prev,'top'):46; if(step<30||step>70)step=46;
        [].slice.call(o.v.children).forEach(function(e){if(e!==o.news&&!e.classList.contains('shwt-bg')&&px(e,'top')>nt+5)e.style.top=(px(e,'top')+step)+'px'});
        a.style.top=(nt+step)+'px';a.style.left=px(o.news,'left')+'px';
        o.v.appendChild(a);
        // the white menu background grows by one row so nothing spills onto the page
        // (the menu is closed now, so measure it the first time it opens)
        var grow=function(){if(o.v.__tmg||!o.v.getBoundingClientRect||getComputedStyle(o.v).display==='none')return;o.v.__tmg=1;
          [].slice.call(o.v.children).forEach(function(e){if(e.classList.contains('shwt-shape')&&e.getBoundingClientRect().height>300){e.style.height=(e.getBoundingClientRect().height+step)+'px'}})};
        grow(); if(!o.v.__tmg) new MutationObserver(function(m,ob){grow();if(o.v.__tmg)ob.disconnect()}).observe(o.v,{attributes:true,attributeFilter:['class','style']});
      }
    });
  }
var X = {
 home: function(IMG){
   var c=[].slice.call(document.querySelectorAll('.shwt-canvas')).find(function(c){return /PARISIAN/i.test(c.innerText)});
   if(!c)return;
   var book=[].slice.call(c.querySelectorAll('.shwt-text')).find(function(t){return t.innerText.trim()==='BOOK'&&t.getBoundingClientRect().width>0});
   var cr=c.getBoundingClientRect(), br=book?book.getBoundingClientRect():null;
   var w=innerWidth<769?84:128;
   var t=document.createElement('div');t.className='tm-tree';t.setAttribute('aria-hidden','true');
   t.innerHTML='<img src="'+IMG+'realtree.webp" alt=""><i class="a"></i><i class="b"></i><i class="c"></i>';
   t.style.width=w+'px';
   if(br){t.style.left=Math.max(8,br.left-cr.left-w-24)+'px';t.style.top=(br.bottom-cr.top-w*921/480)+'px'}
   else {t.style.left='24px';t.style.bottom='24px'}
   c.appendChild(t);
 },
 services: function(IMG){
   var cap=[].slice.call(document.querySelectorAll('.shwt-text')).find(function(t){return /CUSTOM EXTENSIONS/i.test(t.innerText)&&t.getBoundingClientRect().width>0});
   if(!cap)return;
   var cr=cap.getBoundingClientRect(),best=null,bd=1e9;
   document.querySelectorAll('.shwt-image-element').forEach(function(e){var r=e.getBoundingClientRect();var q=e.querySelector('img');if(r.width<80||!q||/shadow/i.test(q.currentSrc||q.src))return;var d=Math.abs(r.bottom-cr.top)+Math.abs((r.left+r.right)/2-(cr.left+cr.right)/2);if(d<bd){bd=d;best=e}});
   if(!best)return;
   var im=best.querySelector('img');var src=im.currentSrc||im.src;
   var s=document.createElement('div');s.className='tm-sbs';s.style.cssText='position:absolute;inset:0';
   s.innerHTML='<figure class="bf"><img src="'+IMG+'ext-before.webp" alt="Before extensions: straight, thinner hair" style="object-position:50% 0"><figcaption>Before</figcaption></figure><figure class="at"><img src="'+IMG+'ext-after.webp" alt="After extensions: longer, fuller blonde waves" style="object-position:50% 0"><figcaption>After</figcaption></figure>';
   best.appendChild(s); best.style.overflow='hidden';
   new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting){s.classList.add('tm-in');o.disconnect()}})},{threshold:.4}).observe(best);
 },
 membership: function(IMG){
   // Chandelier crystals sway softly. Spots are measured on the photo itself (998 x 1775), so they line up on any screen.
   var img=document.querySelector('.shwt-canvas.hero .shwt-bg img'); if(!img)return;
   var NW=998,NH=1775;
   // each strip: left, top, width, height on the photo. Wide strips cover a few crystals each, so nothing doubles.
   var spots=[[362,1578,100,112],[462,1578,76,112],[538,1582,102,104],[640,1578,72,112],[712,1578,96,112],[558,1652,64,123]];
   var wrap=document.createElement('div');wrap.className='tm-ch';wrap.setAttribute('aria-hidden','true');
   var cs=getComputedStyle(img);wrap.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;opacity:'+cs.opacity+';filter:'+cs.filter;
   img.parentElement.appendChild(wrap);
   var st=document.createElement('style');
   var M='linear-gradient(90deg,transparent 0,#000 16%,#000 84%,transparent 100%),linear-gradient(180deg,#000 0,#000 78%,transparent 100%)';
   st.textContent='.tm-ch b{position:absolute;display:block;background-repeat:no-repeat;transform-origin:50% 0;will-change:transform;-webkit-mask-image:'+M+';mask-image:'+M+';-webkit-mask-composite:source-in;mask-composite:intersect;animation:tmsway var(--t) ease-in-out var(--dl) infinite alternate}'+
     '.tm-ch b.dr{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 22%,#000 78%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 22%,#000 78%,transparent 100%);animation-name:tmswing}'+
     '@keyframes tmsway{from{transform:skewX(calc(var(--a) * -1))}to{transform:skewX(var(--a))}}'+
     '@keyframes tmswing{from{transform:rotate(calc(var(--a) * -1))}to{transform:rotate(var(--a))}}'+
     '.tm-ch s{position:absolute;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(255,255,255,.7) 35%,transparent 70%);animation:tmglint var(--t) ease-in-out var(--dl) infinite}'+
     '@keyframes tmglint{0%,70%,100%{opacity:0;transform:scale(.4)}82%{opacity:1;transform:scale(1.9)}}'+
     '@media (prefers-reduced-motion:reduce){.tm-ch{display:none}}';
   document.head.appendChild(st);
   function lay(){
     var r=img.getBoundingClientRect(); if(!r.width)return;
     var k=Math.max(r.width/NW,r.height/NH),dw=NW*k,dh=NH*k,ox=(r.width-dw)/2,oy=(r.height-dh); // object-fit cover, position 50% 100%
     wrap.innerHTML='';
     spots.forEach(function(sp,i){
       var dr=i===5,w=sp[2]*k,h=sp[3]*k,x=ox+sp[0]*k,y=oy+sp[1]*k;
       var b=document.createElement('b'); if(dr)b.className='dr';
       b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background-image:url("'+(img.currentSrc||img.src)+'");background-size:'+dw+'px '+dh+'px;background-position:'+(ox-x)+'px '+(oy-y)+'px;--a:'+(dr?4.2:[3.8,4.6,3.4,4.4,4.0][i])+'deg;--t:'+[3.1,2.7,3.4,2.9,3.2,3.8][i]+'s;--dl:'+[-0.4,-1.6,-2.3,-0.9,-1.9,-1.1][i]+'s';
       wrap.appendChild(b);
       for(var j=0;j<(dr?1:2);j++){var g=document.createElement('s');g.style.cssText='left:'+(x+w*(dr?.5:(.3+.4*j)))+'px;top:'+(y+h*(dr?.8:(.5+.12*j)))+'px;--t:'+(3.6+((i*3+j*2)%5)*.7)+'s;--dl:'+(-((i*.9+j*1.7)%4))+'s';wrap.appendChild(g)}
     });
   }
   lay(); addEventListener('resize',lay);
 },
 lid: function(IMG){
   // Facials page: she lifts the gold lid off the products, once, slowly. Ends exactly on the real photo.
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   var img=[].slice.call(document.querySelectorAll('.tf-br .hero img')).find(function(i){return i.getBoundingClientRect().width>0}); if(!img)return;
   var box=document.createElement('div');box.style.cssText='position:relative;overflow:hidden;width:100%';
   img.parentNode.insertBefore(box,img);box.appendChild(img);
   var lay='position:absolute;left:0;top:0;width:86.667%;height:50%;display:block;pointer-events:none';
   var pl=new Image(),top=new Image(),n=0;
   pl.style.cssText=lay;top.style.cssText=lay+';transform-origin:0 66.7%;transform:rotate(7.5deg);will-change:transform';
   pl.alt='';top.alt='';
   function go(){ if(++n<2)return; box.appendChild(pl);box.appendChild(top);
     setTimeout(function(){top.style.transition='transform 3s cubic-bezier(.3,.1,.2,1)';top.style.transform='rotate(0deg)'},700);
     setTimeout(function(){pl.remove();top.remove()},4100); }
   pl.onload=go;top.onload=go;pl.src=IMG+'lid-plate.webp';top.src=IMG+'lid-top.webp';
 }
};

  function core(){
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = `
  .tm-t,.tm-s{opacity:0;transform:translateY(14px);transition:opacity 1.1s ease,transform 1.3s cubic-bezier(.22,.61,.36,1);transition-delay:var(--tm-d,0s)}
  .tm-s{transform:none}
  .tm-iw{overflow:hidden}
  .tm-i{opacity:0;transform:scale(1.06);transition:opacity 1.2s ease,transform 2.2s cubic-bezier(.22,.61,.36,1);transition-delay:var(--tm-d,0s)}
  .tm-in{opacity:1!important;transform:none!important}
  .tm-gar{position:fixed;left:0;right:0;top:var(--tm-top,64px);height:72px;pointer-events:none;z-index:60;filter:drop-shadow(0 3px 3px rgba(0,0,0,.18))}
  .tm-gar b{position:absolute;top:0;bottom:0;width:50%;background:url(${IMG}rgar.webp) repeat-x 0 0/auto 72px}
  .tm-gar b.hl{left:0}.tm-gar b.hr{right:0;transform:scaleX(-1)}
  .tm-gar i{position:absolute;inset:0;background-repeat:repeat-x;background-size:auto 72px}
  .tm-bow{position:fixed;left:50%;top:calc(var(--tm-top,64px) + 27px - var(--bh,92px) * .07);height:var(--bh,92px);width:auto;transform:translateX(-50%);pointer-events:none;z-index:61;filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
  .tm-gs{position:fixed;top:calc(var(--tm-top,64px) + 8px);width:var(--gw,60px);height:var(--gh,130px);pointer-events:none;z-index:59;background:url(${IMG}rgarv.webp) repeat-y 0 0/var(--gw,60px) auto;filter:drop-shadow(0 3px 3px rgba(0,0,0,.18));-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 54px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 54px),transparent)}
  .tm-gs.l{left:-6px}.tm-gs.r{right:-6px;transform:scaleX(-1)}
  .tm-gs i{position:absolute;inset:0;background-repeat:repeat-y;background-size:var(--gw,60px) auto;background-position:inherit}
  .tm-gs .l0{background-image:url(${IMG}rgarv-l0.webp);animation:tmtw 2.6s ease-in-out infinite}
  .tm-gs .l1{background-image:url(${IMG}rgarv-l1.webp);animation:tmtw 3.1s .9s ease-in-out infinite}
  .tm-gs .l2{background-image:url(${IMG}rgarv-l2.webp);animation:tmtw 2.2s 1.6s ease-in-out infinite}
  .tm-gar .l0{background-image:url(${IMG}rgar-l0.webp);animation:tmtw 2.6s ease-in-out infinite}
  .tm-gar .l1{background-image:url(${IMG}rgar-l1.webp);animation:tmtw 3.1s .9s ease-in-out infinite}
  .tm-gar .l2{background-image:url(${IMG}rgar-l2.webp);animation:tmtw 2.2s 1.6s ease-in-out infinite}
  .tm-tree{position:absolute;pointer-events:none;z-index:3}
  .tm-tree img,.tm-tree i{display:block;width:100%;height:auto}
  .tm-tree i{position:absolute;inset:0;background:center/100% 100% no-repeat}
  .tm-tree .a{background-image:url(${IMG}realtree-l0.webp);animation:tmtt 2.2s ease-in-out infinite}
  .tm-tree .b{background-image:url(${IMG}realtree-l1.webp);animation:tmtt 2.7s .8s ease-in-out infinite}
  .tm-tree .c{background-image:url(${IMG}realtree-l2.webp);animation:tmtt 3.1s 1.5s ease-in-out infinite}
  @keyframes tmtt{0%,100%{opacity:.08}45%,55%{opacity:1}}
  @keyframes tmtw{0%,100%{opacity:.2}50%{opacity:1}}
  .tm-ba{position:relative;overflow:hidden;user-select:none;touch-action:pan-y}
  .tm-ba img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .tm-ba .af{clip-path:inset(0 0 0 var(--p,50%))}
  .tm-ba .ln{position:absolute;top:0;bottom:0;left:var(--p,50%);width:1px;background:#fff}
  .tm-ba .ln:after{content:"\\2194";position:absolute;top:50%;left:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:#fff;color:#000;font:18px/40px serif;text-align:center}
  .tm-ba small{position:absolute;bottom:10px;background:rgba(255,255,255,.92);padding:4px 8px;font:11px/1 sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#000}
  .tm-ba input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
  .tm-sbs{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:100%;gap:4px;background:#fff}
  .tm-sbs figure{margin:0;position:relative;overflow:hidden;height:100%}
  .tm-sbs img{width:100%;height:100%;object-fit:cover;display:block}
  .tm-sbs figcaption{position:absolute;bottom:8px;left:8px;background:rgba(255,255,255,.92);padding:4px 8px;font:10px/1 sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#000}
  .tm-sbs .bf{clip-path:inset(0 100% 0 0);transition:clip-path 1.4s cubic-bezier(.22,.61,.36,1)}
  .tm-sbs .at{clip-path:inset(0 0 0 100%);transition:clip-path 1.4s .5s cubic-bezier(.22,.61,.36,1)}
  .tm-sbs.tm-in .bf,.tm-sbs.tm-in .at{clip-path:inset(0)}
  `;
  if(still) css += '.tm-t,.tm-s,.tm-i{opacity:1!important;transform:none!important;transition:none!important}.tm-gar i,.tm-gs i,.tm-tree i{animation:none!important;opacity:.7}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('tm-in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  function seen(el){var r=el.getBoundingClientRect();return r.width>2&&r.height>2&&getComputedStyle(el).display!=='none'}

  // 1. Soft rise for words, soft settle for photos, on every canvas except header and footer
  document.querySelectorAll('.shwt-canvas').forEach(function(c){
    if(/\b(header|header-black|footer)\b/.test(c.className))return;
    var els=[].slice.call(c.querySelectorAll('.shwt-text,.shwt-image-element,.shwt-shape,.shwt-icon')).filter(seen);
    els.sort(function(a,b){return a.getBoundingClientRect().top-b.getBoundingClientRect().top});
    var rowTop=-1e9,k=0;
    els.forEach(function(el){
      var t=el.getBoundingClientRect().top; if(t-rowTop>40){rowTop=t;k=0}else k++;
      var inner=el.querySelector('.shwt-element-content')||el;
      if(el.classList.contains('shwt-image-element')){el.classList.add('tm-iw');inner.classList.add('tm-i')}
      else if(el.classList.contains('shwt-text'))inner.classList.add('tm-t'); else inner.classList.add('tm-s');
      inner.style.setProperty('--tm-d',Math.min(k*.12,.6)+'s');
      new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting){inner.classList.add('tm-in');o.disconnect()}})},{threshold:.1,rootMargin:'0px 0px -6% 0px'}).observe(el);
    });
  });
  // Custom code sections (like the facials page): rise each block gently
  document.querySelectorAll('.shwt-codeembed section, .shwt-codeembed h1, .shwt-codeembed h2, .shwt-codeembed p, .shwt-codeembed img, .shwt-codeembed .card').forEach(function(el){
    if(!seen(el)||el.closest('.tm-ba,.tm-sbs'))return; el.classList.add(el.tagName==='IMG'?'tm-s':'tm-t'); io.observe(el);
  });


  }
  function late(){
  // Phone, home page: the sticky header shows the top of the curtain hero photo instead of a black bar
  (function(){
    if(!HOME)return;
    var hero=[].slice.call(document.querySelectorAll('.shwt-canvas')).find(function(c){return !/header|mobile-nav/.test(c.className)&&c.offsetHeight>300});
    var im=hero&&hero.querySelector('.shwt-bg img, img'); if(!im)return;
    var st=document.createElement('style');
    st.textContent='@media (max-width:767px){body.tf-scrolled .shwt-canvas[data-slug="header"]::before{background:linear-gradient(rgba(60,40,25,.2),rgba(60,40,25,.08)),#cdb9a8 url("'+(im.currentSrc||im.src)+'") 50% 0/100% auto no-repeat!important;box-shadow:0 6px 14px -8px rgba(0,0,0,.45)!important}}';
    document.head.appendChild(st);
  })();

  // 2. Holiday garland across the top, with twinkling lights
  if(HOLIDAY && HOME){
    var g=document.createElement('div');g.className='tm-gar';g.setAttribute('aria-hidden','true');var L3='<i class="l0"></i><i class="l1"></i><i class="l2"></i>';g.innerHTML='<b class="hl">'+L3+'</b><b class="hr">'+L3+'</b>';
    // Phone: the garland hangs from the bottom edge of the sticky header, below the logo
    g.style.setProperty('--tm-top',(innerWidth<769?Math.round(innerWidth*.31)-8:58)+'px');
    document.body.appendChild(g);
    // Her striped red bow sits still in the center of the top garland (same bow as the December emails and texts)
    var bow=new Image();bow.className='tm-bow';bow.alt='';bow.setAttribute('aria-hidden','true');bow.src=IMG+'bow.webp';
    bow.style.setProperty('--tm-top',g.style.getPropertyValue('--tm-top'));bow.style.setProperty('--bh',(innerWidth<769?70:96)+'px');
    if(innerWidth>=769)bow.style.zIndex='25';
    document.body.appendChild(bow);
    // Computer: garland sits just behind the header, so the logo and menu show in front of it
    var LOGO=168; // computer: the garland starts just past the logo, and the left side starts under it
    if(innerWidth>=769){g.style.zIndex='24';g.style.webkitMaskImage=g.style.maskImage='linear-gradient(90deg,transparent 150px,#000 205px)'}
    // Garland also hangs down both sides. At the top of the page it runs the length of the first section; as you scroll it pulls up to a short drop and stays with the header.
    var ph=innerWidth<769, sides=['l','r'].map(function(c){var s=document.createElement('div');s.className='tm-gs '+c;s.setAttribute('aria-hidden','true');s.innerHTML='<i class="l0"></i><i class="l1"></i><i class="l2"></i>';s.style.setProperty('--tm-top',g.style.getPropertyValue('--tm-top'));s.style.setProperty('--gw',(ph?38:60)+'px');if(innerWidth>=769)s.style.zIndex='23';document.body.appendChild(s);return s});
    var first=[].slice.call(document.querySelectorAll('.shwt-canvas')).find(function(c){return !/header|mobile-nav/.test(c.className)&&c.offsetHeight>300});
    var tick=0;function hang(){tick=0;var top=parseFloat(g.style.getPropertyValue('--tm-top'))+8,b=first?first.getBoundingClientRect().bottom:innerHeight,h=Math.max(Math.round(innerHeight*(ph?.5:.6)),b-top-(ph?10:24));sides.forEach(function(s,i){var cut=(!ph&&i===0)?LOGO-top:0;if(cut)s.style.top=LOGO+'px';s.style.setProperty('--gh',Math.max(120,h-cut)+'px')})}
    hang();addEventListener('scroll',function(){if(!tick)tick=requestAnimationFrame(hang)},{passive:true});addEventListener('resize',hang);
  }

    try{
      if(HOME && HOLIDAY) X.home(IMG);
      if(path==='/biologique-recherche-facials') X.lid(IMG);
      if(path==='/salon-and-spa-services') X.services(IMG);
      if(path==='/beauty-membership') X.membership(IMG);
    }catch(e){}
  }
  function safe(f){return function(){try{f()}catch(e){}}}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', safe(giftBtn)); else safe(giftBtn)();
  if(document.readyState==='complete') safe(giftNav)(); else addEventListener('load', safe(giftNav));
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', safe(core)); else safe(core)();
  if(document.readyState==='complete') safe(late)(); else addEventListener('load', safe(late));
})();
