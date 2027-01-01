  /* ---------- tarjetas plegables ----------
     Cada tarjeta con título se puede minimizar tocando el título o la flecha; se recuerda en state.fold.
     Las tarjetas que se repintan llevan su .card-h; a las fijas (con un <h2> al principio) se les crea al vuelo. */
  /* Orden de las secciones de cada pestaña: se cambia manteniendo pulsada una sección y arrastrándola. Mientras se arrastra solo
     se ven los títulos (.compact), para que quepan todas. En Cartera lo que se ordena son los activos (buildRows). */
  var SECS={ gastos:["racha","fijos","mes","inv","gastos","cats"], ingresos:["incCard","incHist"],
    analisis:["cBench","cHist","cmpCard","cDist","cTarget","cMovers","cSect","cXray","cDivs","cReal"],
    cuads:["vida","meses","presu","ahorro","fijos","spx","reparto"] };   // los cuadros de Análisis
  function cleanSOrder(t,l){ return (Array.isArray(l)?l:[]).filter(function(k,i,a){ return SECS[t].indexOf(k)>-1&&a.indexOf(k)===i; }); }
  function secOrder(t){   // el orden elegido; una sección nueva entra detrás de la que tiene delante por defecto
    var def=SECS[t], o=cleanSOrder(t,t==="gastos"?state.mOrder:state.sOrder[t]);
    def.forEach(function(k,i){ if(o.indexOf(k)<0) o.splice(i?o.indexOf(def[i-1])+1:0,0,k); }); return o; }
  function applySecs(){ document.querySelectorAll(".secs").forEach(function(box){
    secOrder(box.dataset.secs).forEach(function(k){ var el=box.querySelector(':scope>[data-m="'+k+'"]'); if(el) box.appendChild(el); }); }); }
  function wireSecs(){ document.querySelectorAll(".secs").forEach(function(box){
    wireReorder(box,{y:true,sel:":scope>[data-m]",key:function(el){return el.dataset.m},
      handle:function(t){ return !!t.closest&&(!!t.closest(".card-h")||!t.closest("input,select,textarea,label,summary")&&!(t.closest("svg")&&!t.closest("button"))); },   // en cualquier parte, menos donde se escribe y en los gráficos
      hold:function(t){ return t.closest&&t.closest(".card-h")?380:520; },
      onStart:function(b,y){   // solo títulos, con la que se mueve debajo del dedo
        box.classList.add("compact"); box.style.paddingBottom="80vh";
        var r=b.getBoundingClientRect(); window.scrollBy(0,r.top+r.height/2-y); r=b.getBoundingClientRect(); var f=y-(r.top+r.height/2); if(f>1) box.style.paddingTop=f+"px"; },
      onOrder:function(keys,b){ box.classList.remove("compact"); box.style.paddingBottom=box.style.paddingTop="";
        if(box.dataset.secs==="gastos") state.mOrder=keys; else state.sOrder[box.dataset.secs]=keys; save();
        window.scrollBy(0,b.getBoundingClientRect().top-100); }});
  }); }
  // una sola vez: que se pueden mover no se ve
  function tipMover(){ if(!NATIVE||!hayDatos()||get(TIP_LS)) return; put(TIP_LS,1); toast("Mantén pulsada una sección y arrástrala para cambiarla de sitio."); }
  var TIP_LS="jxxvault.tip.mover";
  function foldAll(){
    document.querySelectorAll("main.tab .card, main.tab .foldbox").forEach(function(c){ if(c.dataset.nofold!=null) return;
      var hd=c.querySelector(":scope > .card-h");
      if(!hd){ var h2=c.firstElementChild; if(!h2||h2.tagName!=="H2") return; hd=document.createElement("div"); hd.className="card-h"; c.insertBefore(hd,h2); hd.appendChild(h2); }
      var t=hd.querySelector("h2"); if(!t) return; if(c.dataset.fila!=null){ fila(c,hd); return; }
      var k=c.id||gNorm(t.textContent).replace(/ /g,"-").slice(0,40); if(!k) return;
      c.classList.add("foldable"); c.dataset.fk=k;
      var b=hd.querySelector(":scope > .fold");
      if(!b){ b=document.createElement("button"); b.type="button"; b.className="fold"; b.innerHTML='<svg aria-hidden="true"><use href="#i-chev"/></svg>'; hd.appendChild(b); }
      var f=!!state.fold[k]; c.classList.toggle("folded",f); b.setAttribute("aria-expanded",String(!f)); b.setAttribute("aria-label",(f?"Abrir ":"Minimizar ")+t.textContent);
    });
  }
  document.addEventListener("click",function(e){
    var t=e.target.closest&&e.target.closest(".foldable > .card-h > .fold, .foldable > .card-h > h2"); if(!t) return;
    var c=t.closest(".foldable"), k=c.dataset.fk; if(state.fold[k]) delete state.fold[k]; else state.fold[k]=true; save(); foldAll();
  });

  /* ---------- aura: colores del fondo de arriba según la pestaña y tus datos ---------- */
  function auraSet(){
    var k=state.tab==="cartera"?auraKey.cartera:state.tab==="gastos"?auraKey.gastos:state.tab, c=AURAS[k]||AURAS.calm, el=$("aura");
    el.style.setProperty("--a1",c[0]); el.style.setProperty("--a2",c[1]); el.style.setProperty("--a3",c[2]);
    var st=$("tab-"+state.tab)&&$("tab-"+state.tab).querySelector(".stage");   // el fondo acaba donde acaba la cifra
    if(st&&st.offsetHeight) el.style.height=(lnTop=Math.round(st.getBoundingClientRect().bottom+window.scrollY))+"px";
  }
  window.addEventListener("resize",function(){ if(started) auraSet(); });
  // «+» de la barra de abajo: apunta lo que toca según la pestaña
  $("addBtn").addEventListener("click",function(){ openApuntar(state.tab==="ingresos"?"inc":state.tab==="cartera"?"inv":"gas"); });
  // la cabecera es transparente sobre el aura y se vuelve opaca al desplazar; en la APK, los iconos de la barra de estado van a juego
  var scrolled=null, darkMQ=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
  function onScroll(){
    var sc=window.scrollY>48; if(sc===scrolled) return; scrolled=sc; document.body.classList.toggle("scrolled",sc); sysBars(); }
  function sysBars(){ var sb=plugin("SystemBars"); if(!sb) return;
    var cv=/Chrome\/(\d+)/.exec(navigator.userAgent), bajo=!cv||+cv[1]>=140;   // con un WebView anterior, la app no llega bajo la barra: se ve el fondo de la ventana (styles.xml)
    var osc=!!(darkMQ&&darkMQ.matches), bc=document.body.classList, light=!bajo?!osc:themeKey()==="papel"||!!scrolled&&!osc&&!bc.contains("locked")&&!bc.contains("wall");   // Papel: siempre en claro
    try{ sb.setStyle({style:light?"LIGHT":"DARK"}).catch(function(){}); }catch(e){} }
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("scroll",function(){ if(window.scrollY<=lnTop) linesTick(); },{passive:true});
  if(darkMQ&&darkMQ.addEventListener) darkMQ.addEventListener("change",sysBars);
  document.querySelectorAll("[data-act]").forEach(function(b){ b.addEventListener("click",function(){
    var a=b.dataset.act;
    if(a==="add") openAdd(); else if(a==="imp") $("revFile").click(); else if(a==="lim") openLimit();
  }); });

  /* Un WebView de antes de 2021 no separa (gap) lo que va en fila con flex: la misma separación, con márgenes. Se sacan del propio CSS
     y van delante de él, para que mande cualquier margen que ya estuviera puesto. */
  (function(){ var d=document.createElement("div"), m=document.querySelector("style"), s;
    d.id="gapx"; d.style.cssText="display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden"; d.innerHTML="<i></i><i></i>";
    document.body.appendChild(d); s=d.scrollHeight; d.remove(); if(s===1||!m||!m.sheet) return;
    function lee(rs){ return [].map.call(rs,function(r){ var y=r.style, g, c, l, v;
      if(r.media&&r.cssRules){ v=lee(r.cssRules); return v&&"@media "+r.media.mediaText+"{"+v+"}"; }
      if(!y||!/flex/.test(y.display)) return "";
      l=r.selectorText.split(/,(?![^(]*\))/); g=(y.getPropertyValue("gap")||y.getPropertyValue("grid-gap")||"").split(" "); c=/column/.test(y.flexDirection); v=c?g[0]:g[1]||g[0];
      return !v||v==="normal"||v==="0px"?"":l.join(">*+*,")+">*+*{margin-"+(c?"top":"left")+":"+v+"}"+l.join(">svg:only-child,")+">svg:only-child{margin-"+(c?"bottom":"right")+":"+v+"}"; })   // (lo segundo: un icono con su texto detrás)
     .join(""); }
    s=document.createElement("style"); s.id="sinGap"; s.textContent=lee(m.sheet.cssRules); m.parentNode.insertBefore(s,m); })();

  /* ---------- temas: el fondo del aura ----------
     El tema elegido va en state.theme (copia de seguridad) y en localStorage (la pantalla de acceso lo usa antes de abrir los datos;
     no es un dato personal). «Líneas» se dibuja en un canvas; el resto es CSS (.aura[data-th]). */
  var THEMES=[{k:"papel",n:"Papel",d:"Claro"},{k:"lines",n:"Líneas"},{k:"aura",n:"Dinámico",d:"Cambia con tus datos"},{k:"glow",n:"Brillo"},{k:"min",n:"Mínimo"},
    {k:"gold",n:"Oro"},{k:"silk",n:"Seda"},{k:"carbon",n:"Carbono"}], TH_LS="jxxvault.tema";
  var REDUCED=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* Fondo animado: «auto» (se para con poca batería y sin cargar), «on» o «off». Va en localStorage como el tema: la pantalla
     de acceso lo usa antes de abrir los datos y no es un dato personal. Quieto, Líneas se dibuja una vez y las auras no se mueven. */
  var MOV_LS="jxxvault.mov", MOV_N={auto:"Automático",on:"Siempre",off:"Quieto"}, lowBat=false;
  function movMode(){ var m=get(MOV_LS); return MOV_N[m]?m:"auto"; }
  function still(){ var m=movMode(); return REDUCED||m==="off"||(m==="auto"&&lowBat); }
  function movApply(){ document.body.classList.toggle("still",still()); if(typeof linesTick==="function") linesTick(); }
  function movSet(m){ put(MOV_LS,m); movApply(); if($("setv").open) renderSettings(); }
  try{ if(navigator.getBattery) navigator.getBattery().then(function(b){
    function upd(){ var was=lowBat; lowBat=!b.charging&&b.level<=0.2; if(was!==lowBat) movApply(); }
    b.addEventListener("levelchange",upd); b.addEventListener("chargingchange",upd); upd(); }).catch(function(){}); }catch(e){}
  movApply();
  function themeOk(k){ return THEMES.some(function(t){ return t.k===k; }); }
  function themeKey(){ var k=started&&state.theme||get(TH_LS)||"papel"; return themeOk(k)?k:"papel"; }   // Papel, por defecto
  function themeMount(el){ if(!el.querySelector(".cv")) el.insertAdjacentHTML("beforeend",'<canvas class="cv"></canvas><b class="fx"></b>'); }
  function themeApply(){
    var k=themeKey(); document.querySelectorAll(".aura:not(.mini)").forEach(function(el){ themeMount(el); el.dataset.th=k; });
    [document.documentElement,document.body].forEach(function(e){ e.classList.toggle("wall",k!=="aura"&&k!=="papel"); e.classList.toggle("papel",k==="papel"); });
    var mt=document.querySelector('meta[name="theme-color"]'); if(mt) mt.content=k==="papel"?"#F5F2EA":"#0B0C10"; sysBars();
    var t=THEMES.filter(function(x){ return x.k===k; })[0]; if($("thName")) $("thName").textContent=t.n;
    linesTick();
  }
  /* «Líneas»: un mapa de curvas de nivel. El relieve es una suma de ondas que cambia despacio; cada curva se saca con «marching
     squares» sobre una rejilla, y una de cada cinco va más marcada, como en los mapas de papel. */
  var lnRAF=0, lnLast=0, lnBusy=0, lnTop=400;
  // mientras tocas, desplazas o arrastras, el fondo se queda quieto: así el dedo va fluido (en un móvil, redibujarlo compite con el desplazamiento)
  function lnPaused(){ return document.body.classList.contains("drag-now")||touching||performance.now()<lnBusy; }
  var touching=false;
  function lnHold(){ lnBusy=performance.now()+450; }
  document.addEventListener("touchstart",function(){ touching=true; lnHold(); },{passive:true,capture:true});
  document.addEventListener("touchend",function(){ touching=false; lnHold(); },{passive:true,capture:true});
  document.addEventListener("touchcancel",function(){ touching=false; lnHold(); },{passive:true,capture:true});
  window.addEventListener("scroll",lnHold,{passive:true});
  function linesDraw(c,t){
    var mini=!!c.closest(".mini"), dpr=Math.min(window.devicePixelRatio||1,2), w=Math.round(c.clientWidth*dpr), h=Math.round(c.clientHeight*dpr); if(!w||!h) return;
    if(c.width!==w||c.height!==h){ c.width=w; c.height=h; }
    var x=c.getContext("2d"), cell=(mini?6:10)*dpr, nx=Math.ceil(w/cell)+1, ny=Math.ceil(h/cell)+1, u=(mini?74:170)*dpr, ph=t*0.09+4.2, st=0.3, F=new Float32Array(nx*ny), i, j;
    for(j=0;j<ny;j++) for(i=0;i<nx;i++){ var X=i*cell/u, Y=j*cell/u;
      F[j*nx+i]=Math.sin(X*1.1+ph)+Math.sin(Y*1.4-ph*0.8+X*0.6)+0.6*Math.sin((X+Y)*1.7+ph*0.5)+0.4*Math.sin(X*2.6-Y*1.9-ph*0.7); }
    var fina=new Path2D(), marcada=new Path2D();
    for(j=0;j<ny-1;j++) for(i=0;i<nx-1;i++){
      var a=F[j*nx+i], b=F[j*nx+i+1], d=F[(j+1)*nx+i+1], e=F[(j+1)*nx+i], lo=Math.min(a,b,d,e), hi=Math.max(a,b,d,e), x0=i*cell, y0=j*cell;
      for(var k=Math.ceil(lo/st);k*st<=hi;k++){ var v=k*st, p=[];
        if((a<v)!==(b<v)) p.push(x0+(v-a)/(b-a)*cell,y0);
        if((b<v)!==(d<v)) p.push(x0+cell,y0+(v-b)/(d-b)*cell);
        if((e<v)!==(d<v)) p.push(x0+(v-e)/(d-e)*cell,y0+cell);
        if((a<v)!==(e<v)) p.push(x0,y0+(v-a)/(e-a)*cell);
        var P=k%5?fina:marcada; for(var q=0;q+3<p.length;q+=4){ P.moveTo(p[q],p[q+1]); P.lineTo(p[q+2],p[q+3]); } } }
    x.clearRect(0,0,w,h); x.lineCap="round";
    x.strokeStyle="rgba(132,150,214,.24)"; x.lineWidth=dpr; x.stroke(fina);
    x.strokeStyle="rgba(150,168,232,.5)"; x.lineWidth=1.4*dpr; x.stroke(marcada);
  }
  function linesTick(){ if(!lnRAF) lnRAF=requestAnimationFrame(linesFrame); }
  function linesFrame(ts){
    lnRAF=0; if(document.hidden) return;
    var full=[].slice.call(document.querySelectorAll("dialog.thv[open],dialog.tkv[open],dialog.story[open]")).sort(function(a,b){ return (+a.dataset.seq||0)-(+b.dataset.seq||0); }).pop();   // una ventana a pantalla completa tapa el fondo: solo se dibuja lo que hay dentro
    var cvs=[].slice.call(document.querySelectorAll('.aura[data-th="lines"] .cv')).filter(function(c){ return c.getClientRects().length&&(!full||full.contains(c)); });
    if(!cvs.length) return;
    var st=still();
    if(!st&&!full&&!document.body.classList.contains("locked")&&window.scrollY>lnTop){ lnRAF=0; return; }   // al bajar deja de verse: onScroll() lo despierta al volver
    if((st||ts-lnLast>=50)&&(!lnPaused()||!lnLast||st)){ lnLast=ts; cvs.forEach(function(c){ linesDraw(c,st?0:ts/1000); }); }
    if(!st) lnRAF=requestAnimationFrame(linesFrame);
  }
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) linesTick(); });
  window.addEventListener("resize",linesTick);
  // la galería: vistas previas con el fondo de verdad y un esqueleto de la pantalla
  var thv=$("thv");
  function openThemes(){
    var cur=themeKey(), sk='<span class="sk"><i class="c1"></i><i class="bg"></i><i class="a1"></i><i class="a2"></i><i class="a3"></i></span>';
    $("thvBody").innerHTML='<div class="throw">'+THEMES.map(function(t){
      return '<button type="button" class="thc" data-k="'+t.k+'" aria-pressed="'+(t.k===cur)+'"><span class="thp'+(t.k==="papel"?" cl":"")+'"><span class="aura mini" data-th="'+t.k+'"><i class="b1"></i><i class="b2"></i><i class="b3"></i></span>'+sk+'</span><span class="thn">'+esc(t.n)+'</span>'+(t.d?'<span class="thd">'+esc(t.d)+'</span>':'')+'</button>'; }).join("")+'</div>';
    $("thvBody").querySelectorAll(".aura.mini").forEach(themeMount);
    $("thvBody").querySelectorAll(".thc").forEach(function(b){ b.addEventListener("click",function(){
      var k=b.dataset.k; state.theme=k; put(TH_LS,k); save(); themeApply();
      $("thvBody").querySelectorAll(".thc").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b)); }); }); });
    if(!thv.open) thv.showModal(); linesTick();
  }
  $("thvX").addEventListener("click",function(){ thv.close(); });
  thv.addEventListener("close",function(){ $("thvBody").textContent=""; linesTick(); });
  document.querySelectorAll("[data-themes]").forEach(function(b){ b.addEventListener("click",openThemes); });

  /* ---------- Ajustes (logo o engranaje de la cabecera): cada fila enseña su valor y abre lo de siempre ---------- */
  var setv=$("setv");
  function shortDay(ms){ var d=new Date(ms), n=new Date();
    return d.toDateString()===n.toDateString()?"Hoy":d.toLocaleDateString("es-ES",d.getFullYear()===n.getFullYear()?{day:"numeric",month:"short"}:{day:"numeric",month:"short",year:"numeric"}); }
  // la copia está pendiente si nunca se ha hecho o tiene más de 30 días (y ya hay algo que guardar)
  function bkOld(){ return !state.bkAt||Date.now()-state.bkAt>30*864e5||bkMal(); }
  function bkDue(){ return bkOld()&&hayDatos(); }
  function renderSettings(){
    renderSources(); renderAccount(); tkBackupRow();
    var old=bkOld();
    var bt=state.bkTo; $("bkLast").textContent=state.bkAt?shortDay(state.bkAt):"Nunca"; $("exportBtn").classList.toggle("warn",old);
    $("bkL").textContent=NATIVE?"Guardar una copia":"Descargar una copia";
    $("bkS").textContent=!NATIVE?"Cifrada con tu contraseña":!bt?"En Drive, por si pierdes el móvil":bkMal()?"No se ha podido actualizar"+(bt.n?" en "+bt.n:"")+". Guárdala otra vez":"Se actualiza sola"+(bt.n==="este móvil"?", pero está en este móvil":bt.n?" en "+bt.n:"");
    $("cAutoRow").hidden=$("bkHow").hidden=!NATIVE; $("cAuto").checked=state.cAuto;
    $("cAutoS").textContent=!state.cAuto?"Desactivada":copiaErr?"Este móvil no deja guardar en Documentos":(state.cAt?shortDay(state.cAt)+", en ":"Cada día, en ")+"Documentos/Jxxvault";
    $("undoImp").hidden=!antes; $("undoVal").textContent=antes?shortDay(antes.at):"";
    $("gImpVal").textContent=state.gImp?shortDay(state.gImp.at):"Sin importar";
    $("lockAfterVal").textContent=LOCK_OPTS.filter(function(o){ return o.v===state.lockAfter; })[0].n;
    $("movVal").textContent=MOV_N[movMode()];
    $("notifGrp").hidden=!LN; $("nBk").checked=state.nBk; $("nExt").checked=state.nExt;
    $("autoGrp").hidden=!AVIS; autoSetVal(); $("shareHint").hidden=!CAPT;
    $("csvVal").textContent=state.gastos.length?String(state.gastos.length):"";
    $("limVal").textContent=state.gLim>0?money(conv(state.gLim,"EUR"),0):"Sin límite";
    var nb=Object.keys(state.gBud).filter(function(k){ return state.gBud[k]>0&&gHas(k); }).length;
    $("budVal").textContent=nb?pl(nb,"categoría","categorías"):"Ninguno";
    $("catVal").textContent=String(gCats().length);
  }
  // elegir una opción en una hoja (bloqueo, fondo animado)
  function openChoice(title,opts,cur,pick){
    var f=openSheet({title:title,body:'<div class="choice" role="radiogroup" aria-labelledby="sheetTitle">'+opts.map(function(o,i){ return '<button type="button" role="radio" data-ch="'+i+'" aria-checked="'+(o.v===cur)+'"><span>'+esc(o.n)+(o.d?'<small>'+esc(o.d)+'</small>':'')+'</span><svg aria-hidden="true"><use href="#i-check"/></svg></button>'; }).join("")+'</div>'});
    f.querySelectorAll("[data-ch]").forEach(function(b){ b.addEventListener("click",function(){ pick(opts[+b.dataset.ch].v); sheet.close(); render(); }); });   // tocar una la elige y cierra
  }
  $("lockAfterBtn").addEventListener("click",function(){ openChoice("Bloqueo automático",LOCK_OPTS,state.lockAfter,function(v){ state.lockAfter=v; save(); }); });
  $("movBtn").addEventListener("click",function(){ openChoice("Fondo animado",[{v:"auto",n:MOV_N.auto,d:"Se queda quieto con poca batería"},{v:"on",n:MOV_N.on},{v:"off",n:MOV_N.off,d:"Gasta menos batería"}],movMode(),function(v){ movSet(v); }); });

  /* ---------- avisos (solo en la APK): recordatorios programados en el móvil; el texto no lleva ningún dato ---------- */
  var LN=plugin("LocalNotifications");
  function at10(ms){ var d=new Date(ms); d.setHours(10,0,0,0); return d; }
  function notifSync(){
    if(!LN||!started) return Promise.resolve();
    return LN.cancel({notifications:[{id:1},{id:2}]}).catch(function(){}).then(function(){
      var list=[];
      if(state.nBk){ var at=at10((state.bkAt||Date.now())+(state.bkAt?30:1)*864e5); if(at.getTime()<Date.now()+60000) at=at10(Date.now()+864e5);
        list.push({id:1,title:"Copia de seguridad",body:state.bkAt?"Hace un mes de tu última copia. Guarda una en Drive.":"Aún no tienes copia de seguridad. Haz una y guárdala en Drive.",schedule:{at:at,allowWhileIdle:true}}); }
      if(state.nExt) list.push({id:2,title:"Mes nuevo",body:"Importa el extracto de Revolut para cerrar el mes pasado.",schedule:{on:{day:1,hour:10,minute:0},allowWhileIdle:true}});
      return list.length?LN.schedule({notifications:list}):null; }).catch(function(){});
  }
  function notifMsg(t){ var m=$("notifMsg"); m.textContent=t||""; m.hidden=!t; }
  ["nBk","nExt"].forEach(function(k){ $(k).addEventListener("change",function(){ var box=this, on=box.checked;
    (on?LN.requestPermissions().then(function(r){ return r&&r.display==="granted"; }).catch(function(){ return false; }):Promise.resolve(true)).then(function(ok){
      if(!ok){ box.checked=false; notifMsg("Permite las notificaciones de Jxxvault en los ajustes del móvil."); return; }
      notifMsg(""); state[k]=on; save(); notifSync(); }); }); });

  function openSettings(){ renderSettings(); if(!setv.open){ setv.showModal(); setv.scrollTop=0; autoStatus(); } }
  $("autoBtn").addEventListener("click",openAuto);
  $("setvX").addEventListener("click",function(){ setv.close(); });
  setv.addEventListener("close",function(){ $("backupMsg").hidden=true; linesTick(); });   // con Ajustes abierto el fondo de debajo no se dibuja: al cerrarlo, vuelve a moverse
  document.querySelectorAll("[data-settings]").forEach(function(b){ b.addEventListener("click",openSettings); });
  document.querySelectorAll("[data-sbud]").forEach(function(b){ b.addEventListener("click",function(){ openBudgets(); }); });
  document.querySelectorAll("[data-scats]").forEach(function(b){ b.addEventListener("click",function(){ openCatManager(); }); });
  sheet.addEventListener("close",function(){ if(setv.open) setTimeout(renderSettings,0); });   // lo cambiado en una hoja se ve al volver

