  /* ---------- elegir el icono de un comercio ----------
     En la ficha de un gasto o de un recurrente se toca el icono y se elige: un logo de los que van en la app, un icono, o una imagen del móvil
     recortada con el dedo (se guarda en 96 × 96, cifrada con lo demás). Vale para todo lo de ese comercio. Quién enseña qué: gIco, en 09a-marcas.js. */
  function icoHead(h){ return '<div class="ich"><button type="button" class="icb" aria-label="Cambiar el icono">'+h+'<i aria-hidden="true"><svg><use href="#i-pen"/></svg></i></button><h2 id="sheetTitle"></h2></div>'; }
  function icoWire(f,g,c,n,r){ var b=f.querySelector(".icb"); b.addEventListener("click",function(){
    openIcono({n:n,v:icoDe(g,r),c:c,def:function(z){ return gIco0(g,c,z); },set:function(v){ icoPon(g,r||recOf(g.rec),v); b.querySelector(".gico").outerHTML=gIco(g,c,"lg",r); render(); }}); }); }
  function icoPon(g,r,v){ var k=gKey(g.desc)||g.desc;
    if(r){ if(v) r.ic=v; else delete r.ic; k=r.mk||k; }
    if(!r||!MULTI.test(k)){ if(v) state.gIco[k]=v; else delete state.gIco[k]; }   // Amazon Prime puede llevar el suyo sin cambiar el de las compras de Amazon
    save(); }
  var icv=$("icv"), icvB=$("icvB"), icIn=document.createElement("input"); icIn.type="file"; icIn.accept="image/*"; icIn.hidden=true; icIn.id="icFile"; icv.appendChild(icIn);
  $("icvX").addEventListener("click",function(){ icv.close(); });
  icv.addEventListener("close",function(){ icvB.textContent=""; icIn.onchange=null; toastCasa(); });
  function mNom(m){ return m[4]||MNOM[m[0]]||m[0].charAt(0).toUpperCase()+m[0].slice(1); }
  var MNOM={youtube:"YouTube",hbomax:"HBO Max",dazn:"DAZN",openai:"ChatGPT",icloud:"iCloud",googledrive:"Google One",googleplay:"Google Play",applemusic:"Apple Music",playstation:"PlayStation",epicgames:"Epic Games","1password":"1Password",
    protonvpn:"Proton VPN",nordvpn:"NordVPN",github:"GitHub",aliexpress:"AliExpress",ebay:"eBay",paypal:"PayPal",handm:"H&M",newbalance:"New Balance",ikea:"IKEA",leroymerlin:"Leroy Merlin",mediamarkt:"MediaMarkt",mcdonalds:"McDonald’s",burgerking:"Burger King",
    kfc:"KFC",tacobell:"Taco Bell",ubereats:"Uber Eats",justeat:"Just Eat",aldinord:"Aldi",bookingdotcom:"Booking",easyjet:"easyJet",tripadvisor:"Tripadvisor",ups:"UPS",dhl:"DHL",fedex:"FedEx"};
  function openIcono(o){
    var ms=MARCAS.slice().sort(function(a,z){ return mNom(a).localeCompare(mNom(z),"es"); });
    function bt(v,h,n){ return '<button type="button" data-v="'+v+'" data-n="'+esc(gNorm(n))+'" aria-pressed="'+(v===o.v)+'">'+h+'<span>'+esc(n)+'</span></button>'; }
    icvB.innerHTML='<div class="ic-h"><span class="ic-p">'+(o.v?icoHTML(o.v,o.c,"lg"):o.def("lg"))+'</span><b></b>'+(o.v?'<button type="button" class="btn" data-def aria-label="Volver al icono de siempre">Quitarlo</button>':'')+'</div>'+
      '<button type="button" class="btn ic-i" data-img><svg aria-hidden="true"><use href="#i-imgplus"/></svg>Usar una imagen del móvil</button>'+
      '<div class="gfind"><label class="field"><svg aria-hidden="true"><use href="#i-search"/></svg><input type="search" placeholder="Buscar" autocomplete="off" aria-label="Buscar un icono"></label></div>'+
      '<section><h3>Empresas</h3><div class="ic-g">'+ms.map(function(m){ return bt("m:"+m[0],mChip(m,"lg"),mNom(m)); }).join("")+'</div></section>'+
      '<section><h3>Otros iconos</h3><div class="ic-g">'+GICONS.map(function(x){ return bt("i:"+x[0],icoHTML("i:"+x[0],o.c,"lg"),x[1]); }).join("")+'</div></section><p class="muted ic-n" hidden>No está. Busca su logo en internet, guárdalo en el móvil y elígelo arriba.</p>';
    icvB.querySelector(".ic-h b").textContent=o.n;
    function pon(v){ toque("hecho"); icv.close(); o.set(v); }
    icvB.querySelectorAll("[data-v]").forEach(function(b){ b.addEventListener("click",function(){ pon(b.dataset.v); }); });
    var df=icvB.querySelector("[data-def]"); if(df) df.addEventListener("click",function(){ pon(""); });
    icvB.querySelector("input").addEventListener("input",function(){ var t=gNorm(this.value), n=0;
      icvB.querySelectorAll("section").forEach(function(s){ var k=0; s.querySelectorAll("[data-v]").forEach(function(b){ b.hidden=!!t&&b.dataset.n.indexOf(t)<0; if(!b.hidden) k++; }); s.hidden=!k; n+=k; }); icvB.querySelector(".ic-n").hidden=n>0; });
    icvB.querySelector("[data-img]").addEventListener("click",function(){ icIn.value=""; icIn.onchange=function(){ if(icIn.files[0]) icoRecorta(icIn.files[0],pon); }; icIn.click(); });
    if(!icv.open) icv.showModal(); icv.scrollTop=0;
  }
  /* Recortar: un cuadrado por el que se mueve la imagen con un dedo; con dos, o con la barra, se acerca. Si el logo tiene un borde liso alrededor,
     empieza ya encajado y con ese color de fondo; una captura alta empieza llenando el cuadrado. */
  function icoBorde(im,W,H){   // {x,y,w,h: dónde está el dibujo, bg: el color de las esquinas}, o null si no son iguales
    var k=Math.min(1,160/Math.max(W,H)), w=Math.max(1,Math.round(W*k)), h=Math.max(1,Math.round(H*k)), c=document.createElement("canvas"), t=c.getContext("2d"), d, i, j, x0=w, y0=h, x1=-1, y1=-1; c.width=w; c.height=h; t.drawImage(im,0,0,w,h); d=t.getImageData(0,0,w,h).data;
    function di(p,q){ return d[p+3]<25&&d[q+3]<25?0:Math.abs(d[p]-d[q])+Math.abs(d[p+1]-d[q+1])+Math.abs(d[p+2]-d[q+2])+Math.abs(d[p+3]-d[q+3]); }
    var e=[0,(w-1)*4,(h-1)*w*4,(h*w-1)*4]; if(e.some(function(q){ return di(0,q)>36; })) return null;
    for(j=0;j<h;j++) for(i=0;i<w;i++) if(di(0,(j*w+i)*4)>60){ if(i<x0) x0=i; if(i>x1) x1=i; if(j<y0) y0=j; if(j>y1) y1=j; }
    return x1<0?null:{x:x0/k,y:y0/k,w:(x1-x0+1)/k,h:(y1-y0+1)/k,bg:d[3]<25?"#fff":"rgb("+d[0]+","+d[1]+","+d[2]+")"}; }
  function icoRecorta(file,pon){
    var url=URL.createObjectURL(file), im=new Image(); im.onerror=function(){ URL.revokeObjectURL(url); toast("No se puede abrir esa imagen. Prueba con otra."); };
    im.onload=function(){
      var W=im.naturalWidth, H=im.naturalHeight, S=600, min=S/Math.max(W,H), max=min*30, s=H>W*1.2?S/Math.min(W,H):min, x=(S-W*s)/2, y=(S-H*s)/2, P={}, last=null, B=null;
      URL.revokeObjectURL(url); if(!W||!H){ im.onerror(); return; }
      try{ B=icoBorde(im,W,H); }catch(e){}
      if(B&&Math.max(B.w/W,B.h/H)<.92){ s=Math.min(max,S*.84/Math.max(B.w,B.h)); x=S/2-(B.x+B.w/2)*s; y=S/2-(B.y+B.h/2)*s; }
      icvB.innerHTML='<div class="ic-r"><p class="lead">Encaja el logo en el cuadro.</p><canvas width="'+S+'" height="'+S+'" aria-label="Imagen elegida: muévela con el dedo"></canvas><label class="fl">Acercar<input type="range" min="0" max="100" step="0.5"></label><div class="actions"><button type="button" class="btn" data-no>Cancelar</button><button type="button" class="btn primary" data-si>Usar</button></div></div>';
      var cv=icvB.querySelector("canvas"), rg=icvB.querySelector("input"), L=Math.log(max/min);
      function pinta(c,z){ c.fillStyle=B?B.bg:"#fff"; c.fillRect(0,0,S*z,S*z); c.imageSmoothingQuality="high"; c.drawImage(im,x*z,y*z,W*s*z,H*s*z); }
      function ve(){ var w=W*s, h=H*s; if(s<=min*1.001){ x=(S-w)/2; y=(S-h)/2; } x=Math.min(S/2,Math.max(S/2-w,x)); y=Math.min(S/2,Math.max(S/2-h,y)); pinta(cv.getContext("2d"),1); rg.value=Math.log(s/min)/L*100; }
      function zoom(n,cx,cy){ n=Math.min(max,Math.max(min,n)); x=cx-(cx-x)*n/s; y=cy-(cy-y)*n/s; s=n; ve(); }
      function pt(e){ var r=cv.getBoundingClientRect(), k=S/r.width; return {x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k}; }
      function med(){ var k=Object.keys(P), a=P[k[0]], b=P[k[1]]; return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{x:a.x,y:a.y,d:0}; }
      cv.addEventListener("pointerdown",function(e){ P[e.pointerId]=pt(e); try{ cv.setPointerCapture(e.pointerId); }catch(_){} last=med(); });
      cv.addEventListener("pointermove",function(e){ if(!P[e.pointerId]) return; P[e.pointerId]=pt(e); var m=med(); x+=m.x-last.x; y+=m.y-last.y; if(m.d&&last.d) zoom(s*m.d/last.d,m.x,m.y); else ve(); last=m; });
      ["pointerup","pointercancel"].forEach(function(t){ cv.addEventListener(t,function(e){ delete P[e.pointerId]; last=Object.keys(P).length?med():null; }); });
      rg.addEventListener("input",function(){ zoom(min*Math.exp(L*rg.value/100),S/2,S/2); });
      icvB.querySelector("[data-no]").addEventListener("click",function(){ icv.close(); });
      icvB.querySelector("[data-si]").addEventListener("click",function(){ var c=document.createElement("canvas"), v; c.width=c.height=96; pinta(c.getContext("2d"),96/S); v=c.toDataURL("image/webp",.88); if(v.indexOf("data:image/webp")) v=c.toDataURL("image/jpeg",.86);
        if(icoVale(v)) pon(v); else toast("No se ha podido usar esa imagen. Prueba con otra."); });
      icv.scrollTop=0; ve();
    };
    im.src=url;
  }
