  /* ---------- Revolut automático (solo APK) ----------
     Un servicio de Android (RevolutListenerService) apunta los avisos de pagos de Revolut, cerrados con la clave pública de
     aquí. Al entrar (o al llegar uno con la app abierta) se abren con la privada —que va dentro de los datos cifrados—, se
     convierten en gastos (t «NOTIF») y se borran de la cola. Lo que no se entiende va a «Por revisar». Al importar el
     extracto, el movimiento del banco sustituye al del aviso y hereda tu nombre, descripción, categoría, fotos y día.
     También llega aquí lo que entra desde fuera: un extracto «compartido» con Jxxvault y el atajo «Apuntar gasto». */
  var CAPT=plugin("Captura"), AVIS=!!CAPT&&!window.JXX_SIN_AVISOS, syncing=false, reloading=false, autoPerm=null, autoLast=0;
  function cleanAuto(o){ o=o&&typeof o==="object"?o:{};
    var key=function(v){ return typeof v==="string"&&v.length>100&&v.length<4000?v:""; }, pub=key(o.pub), priv=key(o.priv), out={on:o.on===true&&!!pub&&!!priv};
    if(out.on){ out.pub=pub; out.priv=priv; }
    if(o.hide===true) out.hide=true;
    return out; }
  function cleanInbox(l){ return (Array.isArray(l)?l:[]).filter(function(x){ return x&&typeof x.id==="string"&&isFinite(x.at); }).slice(-100)
    .map(function(x){ return {id:x.id.slice(0,40),at:+x.at,title:str(x.title,80),text:str(x.text,240)}; }); }

  /* ---- entender un aviso ---- */
  var NT_CUR={"€":"EUR","EUR":"EUR","$":"USD","US$":"USD","USD":"USD","£":"GBP","GBP":"GBP","CHF":"CHF"};
  var NT_AMT=/(US\$|[€$£]|\bEUR|\bUSD|\bGBP|\bCHF)?[ \u00a0\u202f]?(\d{1,3}(?:[.,\u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)[ \u00a0\u202f]?(US\$|[€$£]|EUR\b|USD\b|GBP\b|CHF\b)?/g;
  var NT_DECL=/rechazad|denegad|declined|failed|fallid|no se ha podido|no se pudo|insuficiente|insufficient/i,
      NT_REF=/reembols|devoluci|devuelt|refund|revertid|reversed/i,
      NT_STRONG=/\bhas (gastado|pagado|retirado|enviado|transferido|comprado|invertido)\b|gastaste|pagaste|enviaste|\byou(?:'ve)? (spent|paid|sent|withdrew|bought)\b|\b(gastou|pagou)\b/i,
      NT_IN=/has recibido|recibiste|te ha (enviado|pagado|transferido|hecho)|te han (enviado|pagado|transferido)|ha llegado|ingres[oó]|se ha(n)? añadido|has añadido|recarga|\breceived\b|sent you|paid you|added money|top.?up|n[oó]mina|salary/i,
      NT_NOISE=/c[oó]digo|verific|supera|ha subido|ha bajado|\bcae\b|por encima|por debajo|alerta|oferta|invita|promoci|cashback|premio|consigue|hasta un|has cambiado|you exchanged|hucha|pocket|vault|l[ií]mite|presupuesto|budget/i,
      NT_WEAK=/compra|pago|cargo|retirada|domicili|payment|purchase|withdrawal|spent|paid/i,
      NT_GENERIC=/^(?:revolut(?: (?:pay|business|bank|metal|premium|plus|standard|ultra))?|tarjeta|pago|pago con tarjeta|compra|notificaci[oó]n|cuenta|transferencia|transferencia enviada|dinero enviado|operaci[oó]n|card payment|payment|transfer)$/i;
  function ntAmount(s){
    NT_AMT.lastIndex=0; var m;
    while((m=NT_AMT.exec(s))){
      var cur=m[1]||m[3]; if(!cur) continue;
      var raw=m[2].replace(/[\u00a0\u202f]/g,""); if(/^\d{1,3}(\.\d{3})+$/.test(raw)) raw=raw.replace(/\./g,"");
      var v=parseAmt(raw); if(v>0) return {v:Math.round(v*100)/100,ccy:NT_CUR[cur.toUpperCase()]||"EUR"};
    }
    return null;
  }
  function ntClean(s){ return String(s||"").replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu," ").replace(/\s+/g," ").trim(); }
  // {kind: "out"|"ref"|"in"|"none"|"ask", amt, ccy, desc, inv}
  function parseAviso(a){
    var title=ntClean(str(a.title,80)), text=str(a.text,300), body=ntClean(text.replace(/(?:\n|[·•|])?\s*(?:tu )?(?:saldo|balance)\b[\s\S]*$/i,""));
    var all=title+" \n "+body, am=ntAmount(body)||ntAmount(title);
    if(!am||NT_DECL.test(all)) return {kind:"none"};
    var k=NT_REF.test(all)?"ref":NT_STRONG.test(all)?"out":NT_IN.test(all)?"in":NT_NOISE.test(all)?"none":NT_WEAK.test(all)?"out":"ask";
    var out={kind:k,amt:am.v,ccy:am.ccy};
    // comercio o persona: el título, si no es genérico; si no, lo que va detrás de «en» / «a»
    var tit=title&&!NT_GENERIC.test(title)&&!ntAmount(title)&&!NT_STRONG.test(title)&&!NT_WEAK.test(title)?title:"";
    var sent=/enviado|enviaste|transferido|\bsent\b|transferencia/i.test(all), end="(?=\\.\\s|\\.$|$|,\\s| el \\d| on \\d| con | with | usando | using )";
    var m=body.match(new RegExp("\\s(?:en|at|em)\\s+(.+?)"+end,"i"))||(sent||k==="ref"?body.match(new RegExp("\\s(?:a|to|para|de|from)\\s+(?!tu\\b|su\\b|la cuenta)(\\D.*?)"+end,"i")):null);
    var who=(m?m[1]:tit).trim().slice(0,60);
    if(k==="out"&&sent&&who) out.desc="Transferencia a "+who;
    else out.desc=(tit||who||(k==="ref"?"Devolución":"Pago con Revolut")).slice(0,80);
    // compras de cripto, acciones u oro: son inversión, no gasto
    if(k==="out"&&/comprado|invertido|bought|invested|redondeo|round.?up|digital assets/i.test(all)){
      out.inv=/bitcoin|\bbtc\b|cripto|crypto|\bether|digital assets/i.test(all)?"btc":/\betf/i.test(all)?"etf":/acci[oó]n|stock|shares/i.test(all)?"stock":/\boro\b|\bgold\b/i.test(all)?"gold":/plata|silver/i.test(all)?"silver":null;
      if(!out.inv) delete out.inv; }
    return out;
  }
  function ntHash(s){ var h=5381; for(var i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36); }
  function dayDiff(a,b){ return Math.abs(Math.round((dayMs(a)-dayMs(b))/864e5)); }
  function addAviso(a){   // devuelve "gasto", "duda" o null
    var at=+a.at>0?+a.at:Date.now(), title=str(a.title,80), text=str(a.text,300), raw=(title&&!NT_GENERIC.test(ntClean(title))?title+": ":"")+text;
    raw=raw.replace(/\s+/g," ").slice(0,200);
    var id="n"+ntHash(title+"|"+text)+Math.floor(at/1000).toString(36);
    if(state.gastos.some(function(g){ return g.t==="NOTIF"&&(g.id===id||(g.raw===raw&&Math.abs(g.at-at)<15000)); })||state.inbox.some(function(x){ return x.id===id; })) return null;
    var r=parseAviso(a);
    if(r.kind==="none"||r.kind==="in") return null;
    if(r.kind==="ask"){ state.inbox.push({id:id,at:at,title:title,text:text.slice(0,240)}); return "duda"; }
    var k=r.kind==="ref"?"ref":"out", amt=k==="ref"?-r.amt:r.amt, d=dayKey(at);
    // si el extracto ya importado cubre ese día y ese movimiento está, el aviso sobra
    if(state.gImp&&d<=state.gImp.to&&state.gastos.some(function(g){ return g.t!=="NOTIF"&&!gManual(g)&&g.ccy===r.ccy&&Math.abs(g.amt-amt)<0.005&&dayDiff(g.d0||g.d,d)<=1; })) return null;
    var g={id:id,d:d,desc:r.desc,amt:amt,ccy:r.ccy,t:"NOTIF",k:k,at:at,raw:raw};
    if(r.inv) g.inv=r.inv;
    if(state.gNext[gKey(g.desc)]&&lateDay(g.d)){ g.d0=g.d; g.d=nextFirst(g.d); g.dr=1; }
    var par=k==="out"&&!g.inv?recPar(g,{}):null; if(par){ recUne(par,g); state.gastos=state.gastos.filter(function(x){ return x!==par; }); }   // era uno de los que se apuntan solos
    state.gastos.push(g); return "gasto";
  }
  // parejas [aviso, movimiento del extracto]: mismo importe y moneda, a 3 días como mucho (mejor el mismo comercio)
  function recPar(g,used){   // el recurrente ya apuntado que es este movimiento: el mismo comercio a 12 días como mucho, o el mismo importe a 4
    var best=null, bs=99; state.gastos.forEach(function(c){ if(c.t!=="REC"||used[c.id]||c===g) return; var r=recOf(c.rec)||{id:c.rec,n:c.desc,v:c.amt}; if(!recEs(r,g,c.d)) return;
      var s=dayDiff(g.d,c.d)+(Math.abs(c.amt-g.amt)<.005?0:5); if(s<bs){ bs=s; best=c; } }); return best; }
  function matchAvisos(nuevos){
    var caps=state.gastos.filter(function(g){ return g.t==="NOTIF"; }), used={}, out=[];
    nuevos.forEach(function(g){ if(g.k!=="out"&&g.k!=="ref") return;
      var best=null, bs=99;
      caps.forEach(function(c){ if(used[c.id]||c.ccy!==g.ccy||Math.abs(c.amt-g.amt)>=0.005) return;
        var dd=dayDiff(g.d,c.at?dayKey(c.at):c.d0||c.d); if(dd>3) return;
        var s=dd-(gKey(c.desc)===gKey(g.desc)?0.5:0); if(s<bs){ bs=s; best=c; } });
      if(!best&&g.k==="out") best=recPar(g,used);
      if(best){ used[best.id]=1; out.push([best,g]); } });
    return out;
  }
  function mergeAvisos(nuevos){
    var pairs=matchAvisos(nuevos), gone={};
    pairs.forEach(function(p){ var c=p[0], g=p[1]; gone[c.id]=1;
      if(c.t==="REC"){ recUne(c,g); return; }
      if(c.rec) g.rec=c.rec;
      ["n","nt","cat","my","inv","tk"].forEach(function(f){ if(c[f]!=null) g[f]=c[f]; });
      if(c.d0&&!c.dr&&c.d!==g.d){ g.d0=g.d0||g.d; g.d=c.d; delete g.dr; } });
    if(pairs.length) state.gastos=state.gastos.filter(function(g){ return !gone[g.id]; });
    return pairs.length;
  }

  /* ---- recoger la cola ---- */
  function autoSync(){
    if(!AVIS||!started||reloading||syncing||!state.auto.on) return Promise.resolve(0);
    syncing=true;
    return CAPT.estado().then(function(st){
      autoPerm=!!st.permiso; autoLast=+st.ultimo||0;
      if(!st.activo) return CAPT.activar({clave:state.auto.pub});   // app reinstalada o copia traída de otro móvil
    }).then(function(){ return CAPT.leer(); }).then(function(r){
      var items=(r&&r.avisos)||[]; if(!items.length) return 0;
      return SUB.importKey("pkcs8",unb64(state.auto.priv),{name:"RSA-OAEP",hash:"SHA-256"},false,["decrypt"]).then(function(pk){
        var n=0, q=0;
        return items.reduce(function(p,it){ return p.then(function(){ return abrirAviso(pk,it).then(function(a){ var x=addAviso(a); if(x==="gasto") n++; else if(x==="duda") q++; },function(){}); }); },Promise.resolve())
          .then(function(){ sortGastos(); return save(); })
          .then(function(){ return CAPT.quitar({n:items.length}); })
          .then(function(){
            if(n||q){ render(); toast(n?pl(n,"pago de Revolut apuntado","pagos de Revolut apuntados")+(q?", "+q+" por revisar":""):pl(q,"aviso de Revolut por revisar","avisos de Revolut por revisar")); }
            return n; });
      });
    }).catch(function(){ return 0; }).then(function(n){ syncing=false; renderAuto(); return n; });
  }
  function abrirAviso(pk,it){
    return Promise.resolve().then(function(){ return SUB.decrypt({name:"RSA-OAEP"},pk,unb64(it.k)); })
      .then(function(raw){ return SUB.importKey("raw",raw,{name:"AES-GCM"},false,["decrypt"]); })
      .then(function(k){ return SUB.decrypt({name:"AES-GCM",iv:unb64(it.iv)},k,unb64(it.ct)); })
      .then(function(pt){ return JSON.parse(new TextDecoder().decode(pt)); });
  }
  function autoOn(){
    return SUB.generateKey({name:"RSA-OAEP",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["encrypt","decrypt"])
      .then(function(kp){ return Promise.all([SUB.exportKey("spki",kp.publicKey),SUB.exportKey("pkcs8",kp.privateKey)]); })
      .then(function(k){ state.auto={on:true,pub:b64(new Uint8Array(k[0])),priv:b64(new Uint8Array(k[1]))};
        return save().then(function(){ return CAPT.activar({clave:state.auto.pub}); }); });
  }
  function autoOff(){ state.auto={on:false}; save(); return CAPT.desactivar(); }

  /* ---- pantallas ---- */
  function renderAuto(){
    var box=$("auBox"); if(!box) return;
    var h="", inbox=state.inbox;
    if(AVIS&&state.auto.on&&autoPerm===false) h+='<section class="card au-warn"><p class="lead">Revolut automático está parado: falta el acceso a notificaciones.</p><div class="actions"><button type="button" class="btn primary" data-auto>Arreglar</button></div></section>';
    if(AVIS&&!state.auto.on&&!state.auto.hide) h+='<section class="card au-promo"><h2>Revolut automático</h2><p class="lead">Tus pagos se apuntan solos, sin subir extractos.</p><div class="actions"><button type="button" class="btn primary" data-auto>Activar</button><button type="button" class="btn" data-auhide>Ahora no</button></div></section>';
    if(inbox.length) h+='<section class="card au-inbox"><div class="card-h"><h2>Por revisar</h2><span class="hv s">'+pl(inbox.length,"aviso","avisos")+'</span></div><ul>'+
      inbox.map(function(x,i){ return '<li><span class="t">'+esc(x.title||"Revolut")+' <small>'+esc(hm(x.at))+'</small></span><span class="x">'+esc(x.text)+'</span><span class="b"><button type="button" class="btn" data-inadd="'+i+'">Es un gasto</button><button type="button" class="tlink" data-indrop="'+i+'">Descartar</button></span></li>'; }).join("")+'</ul></section>';
    box.innerHTML=h; box.hidden=!h;
    box.querySelectorAll("[data-auto]").forEach(function(b){ b.addEventListener("click",openAuto); });
    var hb=box.querySelector("[data-auhide]"); if(hb) hb.addEventListener("click",function(){ state.auto.hide=true; save(); renderAuto(); toast("Puedes activarlo en Ajustes."); });
    box.querySelectorAll("[data-indrop]").forEach(function(b){ b.addEventListener("click",function(){ state.inbox.splice(+b.dataset.indrop,1); save(); renderAuto(); }); });
    box.querySelectorAll("[data-inadd]").forEach(function(b){ b.addEventListener("click",function(){
      var x=state.inbox[+b.dataset.inadd], am=ntAmount(x.text)||ntAmount(x.title), r=parseAviso(x);
      openApuntar("gas",am&&am.ccy==="EUR"?fmtIn(am.v,2):"",{inbox:x.id,name:r.desc&&r.desc!=="Pago con Revolut"?r.desc:x.title,day:dayKey(x.at),note:am&&am.ccy!=="EUR"?x.text:""}); }); });
  }
  function autoStatus(){   // en la hoja y en Ajustes: si falta el permiso, se ve al volver de los ajustes del móvil
    if(!CAPT||!started) return;
    CAPT.estado().then(function(st){ autoPerm=!!st.permiso; autoLast=+st.ultimo||0; renderAuto(); autoSheetPaint(); autoSetVal(); }).catch(function(){});
  }
  function autoSetVal(){ var v=$("autoVal"); if(v) v.textContent=!state.auto.on?"Desactivado":autoPerm===false?"Falta el permiso":"Activado"; }
  var autoWas=null;
  function autoSheetPaint(){
    var el=$("au-st"); if(!el) return;
    el.className="au-st"+(autoPerm?" ok":""); if(autoPerm!==autoWas){ $("au-how").open=!autoPerm; autoWas=autoPerm; }
    el.innerHTML=autoPerm?'<svg aria-hidden="true"><use href="#i-check"/></svg><span>Listo. Tu próximo pago se apunta solo.'+(autoLast?' <small>Último aviso: '+esc(hm(autoLast))+'</small>':'')+'</span>':'<span>Falta activar el acceso (paso 1).</span>';
  }
  function openAuto(){
    var body;
    if(!state.auto.on) body='<p class="lead">Cada pago que te avise Revolut se apunta solo, con su categoría.</p>'+
      '<p class="muted">Solo se leen los avisos de Revolut con un importe, y nada sale del móvil. Si luego importas el extracto, no se duplica.</p>';
    else body='<p class="au-st" id="au-st"></p>'+
      '<details class="how" id="au-how"'+(autoPerm?'':' open')+'><summary>Cómo se activa</summary><ol class="au-steps">'+
      '<li><b>Acceso a notificaciones</b><span>En la lista, activa Jxxvault.</span><button type="button" class="btn" id="au-acc">Abrir ajustes</button></li>'+
      '<li><b>¿Dice «Configuración restringida»?</b><span>En la ficha de Jxxvault toca ⋮ arriba → «Permitir ajustes restringidos», y repite el paso 1.</span><button type="button" class="btn" id="au-info">Abrir la ficha</button></li>'+
      '<li><b>En Revolut</b><span>Deja activados los avisos de pagos.</span></li></ol></details>'+
      '<button type="button" class="tlink danger" id="au-off">Desactivar</button>';
    var o={title:"Revolut automático",body:body};
    if(!state.auto.on){ o.saveLabel="Activar"; o.onSaveAsync=function(){ return autoOn().then(function(){ setTimeout(function(){ openAuto(); autoStatus(); },0); }); }; }
    var f=openSheet(o);
    function go(fn){ extAt=Date.now(); CAPT[fn]().catch(function(){ toast("No se pudieron abrir los ajustes."); }); }
    var a=f.querySelector("#au-acc"); if(a) a.addEventListener("click",function(){ go("abrirAcceso"); });
    var i=f.querySelector("#au-info"); if(i) i.addEventListener("click",function(){ go("abrirFicha"); });
    var off=f.querySelector("#au-off"); if(off) off.addEventListener("click",function(){ if(!confirm("¿Dejar de apuntar los pagos de Revolut?")) return; autoOff().then(function(){ sheet.close(); render(); toast("Revolut automático desactivado."); }); });
    autoSheetPaint(); autoStatus();
  }

  /* ---- extracto compartido y atajo del icono ---- */
  function recibirArchivo(){
    if(!CAPT||!started||reloading) return;
    CAPT.archivo().then(function(r){
      if(r&&r.error){ openSheet({title:"No se pudo abrir",body:'<p class="lead">'+esc(r.error)+'</p>'}); return; }
      if(!r||!r.data) return;
      var file=new File([unb64(r.data)],str(r.name,80)||"extracto.csv");
      if(setv.open) setv.close();
      abreExtracto(file,importCuenta);
    }).catch(function(){});
  }
  function atajo(){
    if(!CAPT||!started||reloading) return;
    CAPT.accion().then(function(r){ if(r&&r.accion==="gasto"){ if(setv.open) setv.close(); showTab("gastos"); openApuntar("gas"); } }).catch(function(){});
  }
  function autoStart(){ if(!CAPT) return; autoStatus(); autoSync(); recibirArchivo(); atajo(); }
  if(CAPT){
    CAPT.addListener("avisos",function(){ autoSync(); });
    CAPT.addListener("archivo",function(){ setTimeout(recibirArchivo,500); });
    CAPT.addListener("accion",function(){ setTimeout(atajo,500); });
    // al volver: con un respiro, por si el bloqueo automático va a recargar (entonces se recoge al entrar)
    document.addEventListener("visibilitychange",function(){ if(!document.hidden) setTimeout(autoStart,450); });
  }

  /* ---- aviso breve abajo ---- */
  var toastT=0;
  // por encima de todo; con Ajustes abierto va dentro, porque lo que queda fuera de una ventana modal se ve pero no se puede tocar
  function toastCasa(){ var el=$("toast"), casa=icv.open?icv:$("setv").open?$("setv"):pg.open?pg:document.body; if(el.hidden) return;
    if(el.parentNode!==casa) casa.appendChild(el);
    if(el.showPopover) try{ if(el.matches(":popover-open")) el.hidePopover(); el.showPopover(); }catch(e){} }
  $("setv").addEventListener("close",toastCasa);
  function toast(t,undo){ var el=$("toast"); el.textContent=t; el.hidden=false; toastCasa();
    el.style.animation="none"; void el.offsetWidth; el.style.animation="";
    if(undo){ var b=document.createElement("button"); b.type="button"; b.textContent="Deshacer"; b.addEventListener("click",function(){ el.hidden=true; undo(); }); el.appendChild(b); }
    clearTimeout(toastT); toastT=setTimeout(function(){ el.hidden=true; },undo?8000:3800); }
