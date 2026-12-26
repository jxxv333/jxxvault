  /* ---------- tarjetas plegables ----------
     Cada tarjeta con título se puede minimizar tocando el título o la flecha; se recuerda en state.fold.
     Las tarjetas que se repintan llevan su .card-h; a las fijas (con un <h2> al principio) se les crea al vuelo. */
  // orden de las tarjetas de Mi mes (Tu mes, Inversión y ahorro, Gastos): se cambia manteniendo pulsada su cabecera
  var MKEYS=["mes","inv","gastos"];
  function applyMOrder(){ var box=$("mCards"), o=(state.mOrder||[]).filter(function(k){return MKEYS.indexOf(k)>-1});
    MKEYS.forEach(function(k){ if(o.indexOf(k)<0) o.push(k); });
    o.forEach(function(k){ var el=box.querySelector(':scope>[data-m="'+k+'"]'); if(el) box.appendChild(el); }); }
  function wireMCards(){
    var box=$("mCards");
    wireReorder(box,{sel:":scope>[data-m]",key:function(el){return el.dataset.m},
      handle:function(t,item){ if(!t.closest) return false;
        if(t.closest(".card-h")) return true;                                     // la cabecera, siempre
        return !t.closest("button,a,input,select,textarea,label,summary,li,.gc,.rit"); },   // y el resto de la tarjeta, salvo botones y filas
      onStart:function(){ box.classList.add("compact"); },
      onOrder:function(keys){ box.classList.remove("compact"); state.mOrder=keys; save(); }});
  }
  function foldAll(){
    document.querySelectorAll("main.tab .card, main.tab .foldbox").forEach(function(c){
      var hd=c.querySelector(":scope > .card-h");
      if(!hd){ var h2=c.firstElementChild; if(!h2||h2.tagName!=="H2") return; hd=document.createElement("div"); hd.className="card-h"; c.insertBefore(hd,h2); hd.appendChild(h2); }
      var t=hd.querySelector("h2"); if(!t) return;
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
    var st=$("tab-"+state.tab)&&$("tab-"+state.tab).querySelector(".stage");   // el aura acaba un poco por debajo del escenario
    if(st&&st.offsetHeight) el.style.height=Math.round(st.getBoundingClientRect().bottom+window.scrollY+24)+"px";
  }
  window.addEventListener("resize",function(){ if(started) auraSet(); });
  // la cabecera es transparente sobre el aura y se vuelve opaca al desplazar; en la APK, los iconos de la barra de estado van a juego
  var scrolled=null, darkMQ=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
  function onScroll(){
    var sc=window.scrollY>48; if(sc===scrolled) return; scrolled=sc; document.body.classList.toggle("scrolled",sc); sysBars(); }
  function sysBars(){ var sb=plugin("SystemBars"); if(!sb) return;
    var cv=/Chrome\/(\d+)/.exec(navigator.userAgent), bajo=!cv||+cv[1]>=140;   // con un WebView anterior, la app no llega bajo la barra y su fondo es tinta (styles.xml)
    var light=bajo&&!!scrolled&&!(darkMQ&&darkMQ.matches)&&!document.body.classList.contains("locked")&&!document.body.classList.contains("wall");
    try{ sb.setStyle({style:light?"LIGHT":"DARK"}).catch(function(){}); }catch(e){} }
  window.addEventListener("scroll",onScroll,{passive:true});
  if(darkMQ&&darkMQ.addEventListener) darkMQ.addEventListener("change",sysBars);
  document.querySelectorAll("[data-act]").forEach(function(b){ b.addEventListener("click",function(){
    var a=b.dataset.act;
    if(a==="add") openAdd(); else if(a==="imp") $("revFile").click(); else if(a==="refresh") $("refresh").click();
    else if(a==="ana") showTab("analisis"); else if(a==="lim") openLimit(); else if(a==="aport") $("fAdd").click(); else if(a==="mes") showTab("gastos");
  }); });

  /* ---------- temas: el fondo del aura ----------
     El tema elegido va en state.theme (copia de seguridad) y en localStorage (la pantalla de acceso lo usa antes de abrir los datos;
     no es un dato personal). «Líneas» se dibuja en un canvas; el resto es CSS (.aura[data-th]). */
  var THEMES=[{k:"lines",n:"Líneas",g:0},{k:"aura",n:"Dinámico",d:"Cambia con tus datos",g:0},{k:"glow",n:"Brillo",g:0},{k:"min",n:"Mínimo",g:0},
    {k:"gold",n:"Oro",g:1},{k:"silk",n:"Seda",g:1},{k:"carbon",n:"Carbono",g:1}], TH_LS="jxxvault.tema";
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
  function themeKey(){ var k=started&&state.theme||get(TH_LS)||"lines"; return themeOk(k)?k:"lines"; }   // Líneas, por defecto
  function themeMount(el){ if(!el.querySelector(".cv")) el.insertAdjacentHTML("beforeend",'<canvas class="cv"></canvas><b class="fx"></b>'); }
  function themeApply(){
    var k=themeKey(); document.querySelectorAll(".aura:not(.mini)").forEach(function(el){ themeMount(el); el.dataset.th=k; });
    document.body.classList.toggle("wall",k!=="aura"); sysBars();
    var t=THEMES.filter(function(x){ return x.k===k; })[0]; if($("thName")) $("thName").textContent=t.n;
    linesTick();
  }
  // «Líneas»: curvas de nivel que se deforman despacio (dos familias, azul y verde)
  var lnRAF=0, lnLast=0, lnBusy=0;
  // mientras tocas, desplazas o arrastras, el fondo se queda quieto: así el dedo va fluido (en un móvil, redibujarlo compite con el desplazamiento)
  function lnPaused(){ return document.body.classList.contains("drag-now")||touching||performance.now()<lnBusy; }
  var touching=false;
  function lnHold(){ lnBusy=performance.now()+450; }
  document.addEventListener("touchstart",function(){ touching=true; lnHold(); },{passive:true,capture:true});
  document.addEventListener("touchend",function(){ touching=false; lnHold(); },{passive:true,capture:true});
  document.addEventListener("touchcancel",function(){ touching=false; lnHold(); },{passive:true,capture:true});
  window.addEventListener("scroll",lnHold,{passive:true});
  function linesDraw(c,t){
    var dpr=Math.min(window.devicePixelRatio||1,c.closest(".mini")?2:1.5), w=Math.round(c.clientWidth*dpr), h=Math.round(c.clientHeight*dpr); if(!w||!h) return;
    if(c.width!==w||c.height!==h){ c.width=w; c.height=h; }
    var x=c.getContext("2d"), S=Math.max(w,h*0.8); x.clearRect(0,0,w,h); x.lineWidth=1.25*dpr; x.lineJoin="round";
    [[0.24,0.28,"rgba(76,98,255,.58)",0],[0.76,0.74,"rgba(58,204,104,.52)",2.1]].forEach(function(f){
      var cx=w*f[0], cy=h*f[1]; x.strokeStyle=f[2];
      for(var k=0;k<10;k++){ var r0=S*(0.045+k*0.06), ph=t*0.32+f[3]; x.beginPath();
        for(var i=0;i<=72;i++){ var a=i/72*Math.PI*2,
          r=r0*(1+0.24*Math.sin(3*a+ph+k*0.42)+0.13*Math.sin(5*a-ph*1.25+k*0.31)+0.08*Math.cos(2*a+ph*0.7-k*0.22));
          var px=cx+r*Math.cos(a)*1.35, py=cy+r*Math.sin(a)*0.8; if(i) x.lineTo(px,py); else x.moveTo(px,py); }
        x.closePath(); x.stroke(); } });
  }
  function linesTick(){ if(!lnRAF) lnRAF=requestAnimationFrame(linesFrame); }
  function linesFrame(ts){
    lnRAF=0; if(document.hidden) return;
    var full=[].slice.call(document.querySelectorAll("dialog.thv[open],dialog.tkv[open],dialog.story[open]")).sort(function(a,b){ return (+a.dataset.seq||0)-(+b.dataset.seq||0); }).pop();   // una ventana a pantalla completa tapa el fondo: solo se dibuja lo que hay dentro
    var cvs=[].slice.call(document.querySelectorAll('.aura[data-th="lines"] .cv')).filter(function(c){ return c.getClientRects().length&&(!full||full.contains(c)); });
    if(!cvs.length) return;
    var st=still();
    if((st||ts-lnLast>=33)&&(!lnPaused()||!lnLast||st)){ lnLast=ts; cvs.forEach(function(c){ linesDraw(c,st?0:ts/1000); }); }
    if(!st) lnRAF=requestAnimationFrame(linesFrame);
  }
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) linesTick(); });
  window.addEventListener("resize",linesTick);
  // la galería: vistas previas con el fondo de verdad y un esqueleto de la pantalla
  var thv=$("thv");
  function openThemes(){
    var cur=themeKey(), sk='<span class="sk"><i class="c1"></i><i class="pl"></i><i class="c2"></i><i class="bg"></i><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i><i class="cd"></i></span>';
    function row(g){ return '<div class="throw">'+THEMES.filter(function(t){ return t.g===g; }).map(function(t){
      return '<button type="button" class="thc" data-k="'+t.k+'" aria-pressed="'+(t.k===cur)+'"><span class="thp"><span class="aura mini" data-th="'+t.k+'"><i class="b1"></i><i class="b2"></i><i class="b3"></i></span>'+sk+'</span><span class="thn">'+esc(t.n)+'</span>'+(t.d?'<span class="thd">'+esc(t.d)+'</span>':'')+'</button>'; }).join("")+'</div>'; }
    $("thvBody").innerHTML='<h3>Principales</h3>'+row(0)+'<h3>Especiales</h3>'+row(1);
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
  function bkOld(){ return !state.bkAt||Date.now()-state.bkAt>30*864e5; }
  function bkDue(){ return bkOld()&&!!(state.gastos.length||state.pos.length||state.income.length||state.banks.length); }
  function renderSettings(){
    renderSources(); renderAccount(); tkBackupRow();
    var old=bkOld();
    $("bkLast").textContent=state.bkAt?shortDay(state.bkAt):"Nunca"; $("exportBtn").classList.toggle("warn",old);
    $("cAutoRow").hidden=!NATIVE; $("cAuto").checked=state.cAuto;
    $("cAutoS").textContent=!state.cAuto?"Desactivada":copiaErr?"Este móvil no deja guardar en Documentos":(state.cAt?shortDay(state.cAt)+" · ":"Cada día · ")+"Documentos/Jxxvault, sin fotos";
    $("undoImp").hidden=!antes; $("undoVal").textContent=antes?shortDay(antes.at):"";
    $("gImpVal").textContent=state.gImp?shortDay(state.gImp.at):"Sin importar";
    $("lockAfterVal").textContent=LOCK_OPTS.filter(function(o){ return o.v===state.lockAfter; })[0].n;
    $("movVal").textContent=MOV_N[movMode()];
    $("notifGrp").hidden=!LN; $("nBk").checked=state.nBk; $("nExt").checked=state.nExt;
    $("autoGrp").hidden=!CAPT; autoSetVal(); $("shareHint").hidden=!CAPT;
    $("csvVal").textContent=state.gastos.length?String(state.gastos.length):"";
    $("limVal").textContent=state.gLim>0?money(conv(state.gLim,"EUR"),0):"Sin límite";
    var nb=Object.keys(state.gBud).filter(function(k){ return state.gBud[k]>0&&gHas(k); }).length;
    $("budVal").textContent=nb?pl(nb,"categoría","categorías"):"Ninguno";
    $("catVal").textContent=String(gCats().length);
  }
  // elegir una opción en una hoja (bloqueo, fondo animado)
  function openChoice(title,opts,cur,pick){
    openSheet({title:title,saveLabel:"Guardar",body:'<div class="choice">'+opts.map(function(o,i){ return '<label class="inline"><input type="radio" name="ch" value="'+i+'"'+(o.v===cur?' checked':'')+'> <span>'+esc(o.n)+(o.d?'<small>'+esc(o.d)+'</small>':'')+'</span></label>'; }).join("")+'</div>',
      onSave:function(f){ var c=f.querySelector('input[name=ch]:checked'); if(c) pick(opts[+c.value].v); }});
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
        list.push({id:1,title:"Copia de seguridad",body:state.bkAt?"Hace un mes de tu última copia. Haz una y guárdala en Drive.":"Aún no tienes copia de seguridad. Haz una y guárdala en Drive.",schedule:{at:at,allowWhileIdle:true}}); }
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
  setv.addEventListener("close",linesTick);   // con Ajustes abierto el fondo de debajo no se dibuja: al cerrarlo, vuelve a moverse
  document.querySelectorAll("[data-settings]").forEach(function(b){ b.addEventListener("click",openSettings); });
  document.querySelectorAll("[data-sbud]").forEach(function(b){ b.addEventListener("click",function(){ openBudgets(); }); });
  document.querySelectorAll("[data-scats]").forEach(function(b){ b.addEventListener("click",function(){ openCatManager(); }); });
  sheet.addEventListener("close",function(){ if(setv.open) setTimeout(renderSettings,0); });   // lo cambiado en una hoja se ve al volver

