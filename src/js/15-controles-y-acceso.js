  /* ---------- controles ---------- */
  $("refresh").addEventListener("click",function(){setStatus("loading","Actualizando…");euTried=0;load();schedule()});
  ["EUR","USD"].forEach(function(c){$("cur-"+c).addEventListener("click",function(){
    if(state.cur===c) return; state.cur=c; save(); lastVals={}; render();
  })});
  // ocultar no pide nada; para volver a ver los importes hace falta la huella (o la contraseña)
  $("privBtn").addEventListener("click",function(){ if(state.priv) revealAmounts(); else { state.priv=true; save(); lastVals={}; render(); } });
  function revealAmounts(after){
    function ok(){ state.priv=false; save(); lastVals={}; render(); if(typeof after==="function") setTimeout(after,260); }
    var b=REC&&REC.b, nb=nbio();
    if(b&&b.mode==="native"&&nb){ nb.verifyIdentity(Object.assign({},nbioTxt(),{subtitle:"Usa tu huella para ver los importes"})).then(ok)
        .catch(function(e){ var er=nbioErr(e); askPwReveal(ok,true,er.cancel?"":er.msg,after); }); return; }
    if(b&&b.id&&(b.mode==="prf"||b.mode==="gate")&&window.PublicKeyCredential){ bioAssert(unb64(b.id),null).then(ok).catch(function(){ askPwReveal(ok,true,"",after); }); return; }
    askPwReveal(ok,false,"",after);
  }
  function checkPw(pw){
    var rec=REC; if(!rec||!pw) return Promise.resolve(false);
    var mine=rec.u?pbkdf(pw,unb64(rec.u.salt),rec.u.it,["wrapKey","unwrapKey"]).then(function(k){ return unwrapDEK(unb64(rec.u.wrap),k,{name:"AES-GCM",iv:unb64(rec.u.iv)}); }):Promise.reject();
    return mine.then(function(){return true},function(){
      if(!sessionAdmin||!rec.a) return false;
      return adminPriv(pw).then(function(pk){ return unwrapDEK(unb64(rec.a),pk,{name:"RSA-OAEP"}); }).then(function(){return true},function(){return false}); });
  }
  function askPwReveal(ok,hasBio,msg,after){
    var f=openSheet({title:"Ver los importes",saveLabel:"Mostrar",
      body:(msg?'<p class="err">'+esc(msg)+'</p>':'')+
        '<p class="muted">'+(hasBio?"Escribe tu contraseña o vuelve a probar con la huella.":"Escribe tu contraseña para ver los importes.")+'</p>'+
        '<div class="field"><input type="password" id="rv-pw" autocomplete="current-password" aria-label="Contraseña" placeholder="Contraseña"></div>'+
        (hasBio?'<button type="button" class="tlink" id="rv-bio">Usar la huella</button>':''),
      onSaveAsync:function(fm){ return checkPw(fm.querySelector("#rv-pw").value).then(function(good){ if(!good) return "Contraseña incorrecta."; ok(); return null; }); }});
    var rb=f.querySelector("#rv-bio"); if(rb) rb.addEventListener("click",function(){ sheet.close(); setTimeout(function(){ revealAmounts(after); },200); });
    setTimeout(function(){ var i=f.querySelector("#rv-pw"); if(i) i.focus(); },80);
  }
  $("ranges").querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){ state.range=b.dataset.r; save(); renderHero(); }); });
  $("impBtn2").addEventListener("click",function(){ $("revFile").click(); });
  $("keyBtn").addEventListener("click",function(){ openKeySheet(); });
  document.querySelectorAll("[data-incadd]").forEach(function(b){ b.addEventListener("click",function(){ openApuntar("inc"); }); });
  $("incPrev").addEventListener("click",function(){incMonth=addMonths(incMonth,-1);renderIngresos(true)});
  $("incNext").addEventListener("click",function(){incMonth=addMonths(incMonth,1);renderIngresos(true)});
  $("selA").addEventListener("change",function(){ if(isDay(this.value)){ selA=this.value; quick=null; } renderEvol(); });
  $("selB").addEventListener("change",function(){ if(isDay(this.value)){ selB=this.value; quick=null; } renderEvol(); });
  $("cmpQuick").querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){ setQuick(b.dataset.days); renderEvol(); }); });
  document.querySelectorAll(".tabbar [data-tab]").forEach(function(b){b.addEventListener("click",function(){showTab(b.dataset.tab)})});
  document.addEventListener("focusin",function(e){ if(e.target.matches("input,select")&&!sheet.contains(e.target)) document.body.classList.add("typing") });
  document.addEventListener("focusout",function(){ setTimeout(function(){ if(!document.activeElement||!document.activeElement.matches("input,select")) document.body.classList.remove("typing") },50) });
  document.addEventListener("visibilitychange",function(){ if(!document.hidden&&started){ load(); schedule(); } });
  window.addEventListener("online",function(){ if(started) load(); });
  setInterval(function(){ if(market&&$("status").dataset.s!=="error"&&!inflight) liveStatus() },15000);

  /* ingresos: hoja para añadir o editar */
  function openIncome(e){
    var isNew=!e; e=e||{concept:"",amount:null,cur:state.cur,month:incMonth,d:incMonth===ym()?dayKey(Date.now()):""};
    var f=openSheet({title:"Ingreso",head:isNew?apHead("inc"):null,saveLabel:isNew?"Añadir":"Guardar",body:
      '<div class="fl"><label for="s-amt">Importe</label><div class="inline"><div class="field big1"><input id="s-amt" inputmode="decimal" autocomplete="off" placeholder="0"></div>'+curSeg(e.cur)+'</div></div>'+
      '<label class="fl">Concepto<div class="field"><input type="text" id="s-con" maxlength="40" autocomplete="off" placeholder="Nómina, alquiler, intereses…"></div></label>'+
      '<div class="chips hab" id="s-hab" role="group" aria-label="Los de otros meses" hidden></div>'+
      '<div class="two"><label class="fl">Día<div class="field"><input type="date" id="s-day"></div></label><label class="fl">Cuenta en<div class="field"><input type="month" id="s-mon"></div></label></div>',
      onSave:function(f){
        var con=f.querySelector("#s-con").value.trim()||"Ingreso", amt=parseNum(f.querySelector("#s-amt").value), mon=f.querySelector("#s-mon").value;
        if(amt===null||!isFinite(amt)||amt<0) return "Escribe el importe, por ejemplo 1.800 o 250,75.";
        if(!isYM(mon)) return "Elige el mes del ingreso.";
        var day=f.querySelector("#s-day").value;
        var rec={id:e.id||uid(),month:mon,concept:con.slice(0,40),amount:Math.round(amt*100)/100,cur:f.querySelector(".seg[data-cur]").dataset.cur};
        if(isDay(day)) rec.d=day;
        if(isNew) state.income.push(rec); else state.income=state.income.map(function(x){return x.id===e.id?rec:x});
        incMonth=mon; save(); if(isNew) apuntado("Ingreso apuntado","income",rec);
      },
      onDelete:isNew?null:function(){ state.income=state.income.filter(function(x){return x.id!==e.id}); save(); }});
    f.querySelector("#s-con").value=e.concept; f.querySelector("#s-amt").value=fmtIn(e.amount); f.querySelector("#s-mon").value=e.month; f.querySelector("#s-day").value=e.d||"";
    var mi=f.querySelector("#s-mon"), di=f.querySelector("#s-day"), monTouched=!isNew;
    mi.addEventListener("input",function(){ monTouched=true; });
    di.addEventListener("input",function(){ if(!monTouched&&isDay(di.value)) mi.value=di.value.slice(0,7); });   // el mes sigue al día, salvo que lo hayas cambiado tú
    if(isNew){   // los conceptos de los últimos meses, con su último importe
      var seen={}, hb=f.querySelector("#s-hab"); state.income.slice().sort(function(a,b){ return a.month<b.month?1:-1; }).forEach(function(x){ var k=gNorm(x.concept); if(seen[k]||Object.keys(seen).length>=5) return; seen[k]=1;
        var b=document.createElement("button"); b.type="button"; b.textContent=x.concept; b.addEventListener("click",function(){ f.querySelector("#s-con").value=x.concept; if(!f.querySelector("#s-amt").value) f.querySelector("#s-amt").value=fmtIn(x.amount,2); }); hb.appendChild(b); });
      hb.hidden=!hb.children.length;
      setTimeout(function(){f.querySelector("#s-amt").focus()},50); }
    return f;
  }
  /* ---------- pantalla de acceso ---------- */
  var lockMode=get(ENC)?"unlock":"setup", hiddenAt=0;
  function lockErr(t){var e=$("lockErr");e.classList.remove("info");e.textContent=t||"";e.hidden=!t}
  function lockUI(){
    var setup=lockMode==="setup", rec=get(ENC);
    $("lockLead").textContent=setup?(get(LS)?"Crea tu usuario y contraseña. Tus datos actuales quedarán cifrados.":"Crea tu usuario y contraseña para empezar."):"Inicia sesión";
    $("pw2Box").hidden=!setup; $("forgot").hidden=setup;
    $("lockBtn").textContent=setup?"Crear y entrar":"Entrar"; $("lockBtn").disabled=false;
    $("pw1").setAttribute("autocomplete",setup?"new-password":"current-password");
    $("usr").value=!setup&&rec&&rec.u?rec.u.user:""; $("pw1").value=""; $("pw2").value=""; lockErr("");
    var bio=!setup&&rec&&rec.v===2&&!!rec.b; $("bioBtn").hidden=$("bioOr").hidden=!bio;
  }
  function start(){
    $("pw1").value=""; $("pw2").value="";
    var lk=$("lock");   // al entrar, la pantalla de acceso se desvanece
    if(REDUCED) lk.hidden=true;
    else{ puerta($("lkCaja"),true); setTimeout(function(){ lk.classList.add("out"); },still()?0:330); setTimeout(function(){ lk.hidden=true; lk.classList.remove("out"); puerta($("lkCaja"),false,true); },still()?320:650); }   // la caja se abre y se entra
    document.body.classList.remove("locked");
    sysBars();
    if(started) return; started=true;
    if(!state.v41){ state.v41=true; state.theme="papel"; put(TH_LS,"papel"); }   // la 41 estrena el tema Papel: se pone una vez y después manda lo que se elija
    if(themeOk(state.theme)) put(TH_LS,state.theme); else state.theme=themeKey();
    themeApply();
    state.priv=hayDatos(); gMonth=ym();            // siempre se abre en Mi mes, en el mes actual y con los importes ocultos (recién creada no hay nada que ocultar)
    buildRows(); applySecs(); wireSecs(); showTab("gastos"); render(); renderAccount(); if(market) liveStatus(); load(); schedule(); tkCleanTmp(); notifSync(); pideAntes(); setTimeout(autoStart,700); setTimeout(function(){ copiaAuto().then(copiaFuera); },6000); setTimeout(tipMover,2500);
  }
  function acctMsg(t){ var i=$("acctInfo"); i.textContent=t||""; i.hidden=!t; }
  function renderAccount(){
    var u=REC&&REC.u?REC.u.user:"—";
    renderBio(); $("acctUser").textContent=u;
    acctMsg(sessionAdmin?"Has entrado como administrador: aquí puedes poner una contraseña nueva a «"+u+"».":"");
  }
  function checkNew(user,pw,pw2){
    if(user.length<3) return "El usuario debe tener al menos 3 caracteres.";
    if(user===ADMIN_USER) return "Ese nombre está reservado para el administrador. Elige otro.";
    if(pw.length<6) return "La contraseña debe tener al menos 6 caracteres.";
    if(pw!==pw2) return "Las dos contraseñas no coinciden.";
    return "";
  }
  $("lockForm").addEventListener("submit",function(ev){
    ev.preventDefault();
    var user=normUser($("usr").value), pw=$("pw1").value, btn=$("lockBtn");
    if(!SUB){ lockErr("Este navegador no permite cifrar. Abre la app desde su dirección https."); return; }
    if(lockMode==="setup"){ var m=checkNew(user,pw,$("pw2").value); if(m){ lockErr(m); return; } }
    else if(!user||!pw){ lockErr("Escribe tu usuario y tu contraseña."); return; }
    lockErr(""); btn.disabled=true; btn.textContent="Comprobando…";
    var job;
    if(lockMode==="setup") job=Promise.resolve().then(function(){ applySaved(get(LS)); return newVault(user,pw); })
      .then(function(){ if(get(ENC)){ try{localStorage.removeItem(LS)}catch(e){} } });
    else { try{ job=login(user,pw); }catch(e){ job=Promise.reject(e); } }
    job.then(start).catch(function(e){
      btn.disabled=false; btn.textContent=lockMode==="setup"?"Crear y entrar":"Entrar";
      lockErr(e&&e.msg?e.msg:"No se pudo completar. Inténtalo otra vez."); $("pw1").select();
    });
  });
  function bioTry(auto){
    var btn=$("bioBtn"); btn.disabled=true; lockErr("");
    bioLogin().then(start).catch(function(e){ btn.disabled=false;
      if(auto===true&&e&&e.cancel) return;   // el intento automático al abrir puede bloquearlo el navegador: basta con tocar el botón
      lockErr((e&&e.msg||"No se pudo entrar con la huella.")+(e&&e.code?" ["+e.code+"]":"")+" Puedes entrar con tu contraseña."); });
  }
  $("bioBtn").addEventListener("click",function(){ bioTry(false); });
  $("eye").addEventListener("click",function(){
    var show=$("pw1").type==="password"; $("pw1").type=$("pw2").type=show?"text":"password";
    this.setAttribute("aria-pressed",String(show)); this.setAttribute("aria-label",show?"Ocultar contraseña":"Mostrar contraseña");
  });
  $("forgot").addEventListener("click",function(){
    lockErr("Entra como «administrador» y cambia la contraseña en Ajustes → Usuario y contraseña."); $("lockErr").classList.add("info");
  });
  function renderBio(msg){
    var info=$("bioInfo"), btn=$("bioSet"), val=$("bioVal");
    function note(t){ info.textContent=t||""; info.hidden=!t; }
    bioCapable().then(function(ok){
      if(sessionAdmin||!REC){ btn.hidden=true; note(msg); return; }
      btn.hidden=false;
      if(!ok){ btn.disabled=true; val.textContent="No disponible"; note(msg||(
        NATIVE?"Configura una huella en los ajustes del móvil y vuelve a abrir la app.":
        !window.isSecureContext?"Abre la app desde su dirección https para usar la huella.":
        !window.PublicKeyCredential?"Este navegador no admite la huella. Abre la app en Chrome (Android) o Safari (iPhone).":
        "No se encuentra un sensor de huella. Configura una en el móvil y abre la app en Chrome o Safari.")); return; }
      var on=!!REC.b; btn.disabled=false; val.textContent=on?(REC.b.mode==="gate"?"Activada (llave)":"Activada"):"Desactivada"; note(msg);
    });
  }
  $("bioSet").addEventListener("click",function(){
    var btn=this;
    if(REC.b){ if(!confirm("¿Desactivar la entrada con huella?")) return; bioDisable().then(function(){ renderBio("Huella desactivada."); }); return; }
    btn.disabled=true; $("bioInfo").textContent="Pon el dedo en el sensor…"; $("bioInfo").hidden=false;
    bioEnable().then(function(){ renderBio("Huella activada. La próxima vez podrás entrar con ella."); })
      .catch(function(e){ if(e&&e.cancel) e.msg="No se ha activado la huella."; delete REC.b; renderBio(e&&e.msg?e.msg:(e&&e.name==="NotAllowedError"?"Cancelado o el navegador no lo permite.":"No se pudo activar la huella.")+(e&&e.name?" ["+e.name+"]":"")); });
  });
  function conHuella(txt){   // sí o no: ¿has puesto el dedo? (sin huella activada, no)
    var b=REC&&REC.b, nb=nbio(), si=function(){ return true; }, no=function(){ return false; };
    if(b&&b.mode==="native"&&nb) return nb.verifyIdentity(Object.assign({},nbioTxt(),{subtitle:txt})).then(si,no);
    if(b&&b.id&&(b.mode==="prf"||b.mode==="gate")&&window.PublicKeyCredential) return bioAssert(unb64(b.id),null).then(si,no);
    return Promise.resolve(false);
  }
  $("chgPw").addEventListener("click",function(){ (sessionAdmin?Promise.resolve(true):conHuella("Para cambiar tu contraseña")).then(cambiaPw); });
  function cambiaPw(sabe){   // sabe: ya ha demostrado quién es (huella o administrador); si no, se pide la contraseña de ahora
    var f=openSheet({title:"Usuario y contraseña",body:
      (sabe?"":'<label class="fl">Contraseña actual<div class="field"><input type="password" id="c-pw0" autocomplete="current-password"></div></label>')+
      '<label class="fl">Usuario<div class="field"><input type="text" id="c-usr" autocomplete="username" autocapitalize="none" spellcheck="false"></div></label>'+
      '<label class="fl">Contraseña nueva<div class="field"><input type="password" id="c-pw1" autocomplete="new-password"></div></label>'+
      '<label class="fl">Repite la contraseña<div class="field"><input type="password" id="c-pw2" autocomplete="new-password"></div></label>',
      onSaveAsync:function(f){
        var user=normUser(f.querySelector("#c-usr").value), pw=f.querySelector("#c-pw1").value, m=checkNew(user,pw,f.querySelector("#c-pw2").value), p0=f.querySelector("#c-pw0");
        if(p0&&!p0.value) m="Escribe tu contraseña actual.";
        if(m) return Promise.resolve(m);
        return (p0?checkPw(p0.value):Promise.resolve(true)).then(function(ok){ if(!ok) return "Esa no es tu contraseña actual.";
          return userWrap(user,pw,DEK).then(function(u){ REC.u=u; return save(); }).then(function(){ renderAccount(); toast("Contraseña cambiada."); }); });
      }});
    f.querySelector("#c-usr").value=REC&&REC.u?REC.u.user:"";
  }
  $("lockNow").addEventListener("click",function(){ save().then(function(){ location.reload(); }); });
  // bloqueo automático: al volver a la app, si ha pasado el tiempo elegido en Ajustes, vuelve a pedir la contraseña.
  // No cuenta si lo que tapó la app fue algo que abrió ella misma (archivo, cámara, Compartir, huella) y se vuelve en menos de 10 min.
  document.addEventListener("click",function(e){ var t=e.target; if(t&&t.matches&&t.matches('input[type="file"]')) extAt=Date.now(); },true);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){ hiddenAt=Date.now(); return; }
    var away=hiddenAt?Date.now()-hiddenAt:0, ext=extAt&&hiddenAt-extAt<120000&&away<10*60000; extAt=0;
    if(started&&hiddenAt&&!ext&&away>=Math.max(state.lockAfter,1000)){ reloading=true; location.reload(); }
  });
  themeApply();
  lockUI();
  if(!$("bioBtn").hidden) setTimeout(function(){ bioTry(true); },300);   // pide la huella nada más abrir
  else setTimeout(function(){ try{ ($("usr").value?$("pw1"):$("usr")).focus(); }catch(e){} },150);

  // sw.js es solo para la web: en la APK los archivos ya van dentro (CLAUDE.md, regla 8)
  if(!NATIVE&&"serviceWorker" in navigator) window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});

  // orden de apertura de las ventanas, para que «atrás» cierre la de encima
  var dlgSeq=0; document.querySelectorAll("dialog").forEach(function(d){ var o=d.showModal; d.showModal=function(){ d.dataset.seq=++dlgSeq; return o.apply(d,arguments); }; });
  if(NATIVE){
    // enlaces externos: en la APK se abren en el navegador del sistema (Capacitor lanza el navegador al salir de la app)
    document.addEventListener("click",function(e){
      var a=e.target&&e.target.closest&&e.target.closest('a[target="_blank"]'); if(!a||!/^https?:/i.test(a.href)) return;
      e.preventDefault(); location.href=a.href; });
    // botón «atrás» de Android: cierra la hoja o diálogo abierto, luego vuelve a Mi mes (donde se abre la app) y, desde ahí, sale al escritorio
    var AP=plugin("App");
    if(AP) AP.addListener("backButton",function(){
      var dl=[].slice.call(document.querySelectorAll("dialog[open]")).sort(function(a,b){ return (+a.dataset.seq||0)-(+b.dataset.seq||0); }).pop();
      if(dl){ dl.close(); return; }
      if(started&&state.tab!=="gastos"){ showTab("gastos"); return; }
      AP.minimizeApp();
    });
  }
