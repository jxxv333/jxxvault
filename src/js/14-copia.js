  /* ---------- copia de seguridad ---------- */
  function backupMsg(t){var m=$("backupMsg");m.textContent=t;m.hidden=false}
  /* Guardar un archivo. Toda exportación pasa por aquí (CLAUDE.md, regla 5): en la web se descarga; en la APK se escribe
     en la caché de la app y se abre «Compartir» para mandarlo a Drive, al correo, a Archivos… */
  function saveFile(name,text,type){   // text: texto o Blob (fotos)
    extAt=Date.now();
    var FS=plugin("Filesystem"), SH=plugin("Share"), bin=typeof text!=="string";
    if(FS&&SH) return (bin?text.arrayBuffer().then(function(a){ return b64(new Uint8Array(a)); }):Promise.resolve(text))
      .then(function(d){ var w={path:name,data:d,directory:"CACHE"}; if(!bin) w.encoding="utf8"; return FS.writeFile(w); })
      .then(function(r){ return SH.share({title:name,files:[r.uri],dialogTitle:"Guardar "+name}); }).then(function(){ return "shared"; });
    var blob=bin?text:new Blob([text],{type:type||"application/octet-stream"}), a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
    return Promise.resolve("downloaded");
  }
  /* La copia va cifrada (AES-GCM) con la clave de datos y comprimida (gzip). En el archivo va esa clave envuelta con tu
     contraseña (la misma envoltura que en el móvil: REC.u, PBKDF2) y con la clave del administrador (REC.a): para abrirla
     hace falta tu contraseña de cuando se hizo (o la del administrador). Nada de tus datos va sin cifrar. */
  var BK_AAD=new TextEncoder().encode("jxxvault-copia-1");
  function gzipU8(u8,un){ var S=un?window.DecompressionStream:window.CompressionStream; if(!S) return Promise.resolve(null);
    return new Response(new Blob([u8]).stream().pipeThrough(new S("gzip"))).arrayBuffer().then(function(b){ return new Uint8Array(b); }); }
  function backupSeal(payload){
    if(!DEK||!REC||!REC.u) return Promise.reject(new Error("sin clave"));
    var raw=new TextEncoder().encode(JSON.stringify(payload)), iv=rnd(12);
    return gzipU8(raw).then(function(z){ return SUB.encrypt({name:"AES-GCM",iv:iv,additionalData:BK_AAD},DEK,z||raw).then(function(ct){
      var o={app:"jxxvault",enc:1,version:6,exportedAt:new Date().toISOString(),gz:!!z,key:{salt:REC.u.salt,it:REC.u.it,iv:REC.u.iv,wrap:REC.u.wrap},iv:b64(iv),ct:b64(new Uint8Array(ct))};
      if(REC.a) o.adm=REC.a; return o; }); });
  }
  function backupOpen(j,pw){
    var k=j.key||{};
    return pbkdf(pw,unb64(k.salt),k.it||ITER,["wrapKey","unwrapKey"]).then(function(kk){ return unwrapDEK(unb64(k.wrap),kk,{name:"AES-GCM",iv:unb64(k.iv)}); })
      .catch(function(){ if(!j.adm) throw new Error("pw"); return adminPriv(pw).then(function(pk){ return unwrapDEK(unb64(j.adm),pk,{name:"RSA-OAEP"}); }); })
      .catch(function(){ throw new Error("pw"); })
      .then(function(dek){ return SUB.decrypt({name:"AES-GCM",iv:unb64(j.iv),additionalData:BK_AAD},dek,unb64(j.ct))
        .then(function(pt){ pt=new Uint8Array(pt); return j.gz?gzipU8(pt,true):pt; })
        .then(function(u8){ return JSON.parse(new TextDecoder().decode(u8)); })
        .catch(function(){ throw new Error("dañada"); }); });
  }
  /* Copia fuera del móvil. En la web se descarga. En la APK se elige dónde con el selector de Android (Drive, una carpeta…):
     CapturaPlugin.guardar() escribe el archivo y dice si se ha guardado de verdad y dónde. Si se quiere, ese mismo archivo se
     actualiza solo (copiaFuera(), con el permiso que Android guarda para él). También se puede enviar por «Compartir». */
  var GUARDA=plugin("Captura")&&plugin("Filesystem")?plugin("Captura"):null;
  function copiaHecha(){ state.bkAt=Date.now(); save(); render(); notifSync(); }
  function copiaTexto(tk){ var o={data:stateData()}; return (tk?tkExport().then(function(t){ o.tickets=t; }):Promise.resolve()).then(function(){ return backupSeal(o); }).then(function(x){ return JSON.stringify(x); }); }
  function copiaTmp(txt){ return plugin("Filesystem").writeFile({path:"copia-tmp.json",data:txt,directory:"CACHE",encoding:"utf8"}).then(function(r){ return r.uri; }); }
  function tmpFuera(){ plugin("Filesystem").deleteFile({path:"copia-tmp.json",directory:"CACHE"}).catch(function(){}); }
  function noFue(e){ return /cancel/i.test(String(e&&(e.message||e))); }
  function copiaGuardar(tk,fija){
    backupMsg(tk?"Preparando la copia con las fotos…":"Preparando la copia…"); extAt=Date.now();
    return copiaTexto(tk).then(copiaTmp).then(function(uri){ extAt=Date.now(); return GUARDA.guardar({uri:uri,name:"jxxvault-copia"+(fija?"":"-"+dayKey(Date.now()))+".json",fija:fija}); }).then(function(r){
      extAt=Date.now(); var n=String(r&&r.donde||""), local=n==="este móvil", sola=fija&&r.fija; if(sola) state.bkTo={u:r.uri,n:n,at:Date.now(),tk:tk,err:false}; copiaHecha();
      backupMsg("Copia guardada"+(n?" en "+n:"")+"."+(sola?" Se actualizará sola.":"")+(local?" Si pierdes el móvil, se pierde con él: guarda otra en Drive.":""));
    }).catch(function(e){ extAt=Date.now(); backupMsg(noFue(e)?"No se ha guardado ninguna copia.":"No se ha podido guardar ahí. Prueba en otro sitio."); }).then(tmpFuera);
  }
  function copiaEnviar(tk){
    backupMsg("Preparando la copia…");
    return copiaTexto(tk).then(function(t){ return saveFile("jxxvault-"+dayKey(Date.now())+".json",t,"application/json"); }).then(function(how){ copiaHecha(); backupMsg(how==="shared"?"Copia enviada.":"Copia descargada. Para importarla te pedirá tu contraseña."); })
      .catch(function(e){ if(!noFue(e)){ backupMsg("No se pudo preparar la copia. Inténtalo otra vez."); return; }   // Android no siempre sabe decir si se envió
        $("backupMsg").hidden=true; openChoice("¿Has enviado la copia?",[{v:1,n:"Sí"},{v:0,n:"No"}],null,function(v){ if(v) copiaHecha(); backupMsg(v?"Copia enviada.":"No se ha enviado ninguna copia."); }); });
  }
  $("exportBtn").addEventListener("click",function(){
    if(!GUARDA){ copiaEnviar(!$("bkTkRow").hidden&&$("bkTk").checked); return; }
    var n=tkAll().length, bt=state.bkTo, f=openSheet({title:"Guardar una copia",saveLabel:"Elegir dónde",
      body:'<p class="lead">Un archivo cifrado con todos tus datos, por si pierdes o cambias de móvil. Solo se abre con tu contraseña.</p>'+
        (bt?'<p class="muted">Ya tienes una que se actualiza sola'+(bt.n?' en '+esc(bt.n):'')+'. <button type="button" class="tlink" id="bk-no">Dejar de actualizarla</button></p>':'')+
        '<label class="inline gremember"><input type="checkbox" id="bk-fija"'+(bt&&!bkMal()?'':' checked')+'> <span>Actualizarla sola<small>Al abrir la app, una vez al día</small></span></label>'+
        (n?'<label class="inline gremember"><input type="checkbox" id="bk-tk"> <span>Con las fotos de los tickets ('+n+')<small>Pesa más: se actualiza una vez por semana</small></span></label>':'')+
        '<button type="button" class="tlink" id="bk-env">Enviarla por WhatsApp o correo</button>',
      onSave:function(fm){ var tk=!!n&&fm.querySelector("#bk-tk").checked, fija=fm.querySelector("#bk-fija").checked; setTimeout(function(){ copiaGuardar(tk,fija); },0); }});
    if(bt) f.querySelector("#bk-no").addEventListener("click",function(){ state.bkTo=null; save(); sheet.close(); render(); backupMsg("Ya no se actualiza sola. El archivo sigue donde estaba."); });
    f.querySelector("#bk-env").addEventListener("click",function(){ var tk=!!n&&f.querySelector("#bk-tk").checked; sheet.close(); copiaEnviar(tk); });
  });
  function bkMal(){ var t=state.bkTo; return !!(t&&t.err&&Date.now()-t.at>3*864e5); }   // un día sin conexión no es un problema; tres, sí
  // el archivo que se eligió, al día: una vez al día (con fotos, a la semana)
  function copiaFuera(){
    var t=state.bkTo; if(!GUARDA||!started||!t||!hayDatos()||Date.now()-t.at<(t.tk?7*864e5:20*3600000)) return Promise.resolve(false);
    return copiaTexto(t.tk).then(copiaTmp).then(function(uri){ return GUARDA.reescribir({uri:uri,destino:t.u}); }).then(function(){ if(state.bkTo!==t) return true; t.at=Date.now(); t.err=false; copiaHecha(); return true; })
      .catch(function(){ if(state.bkTo===t&&!t.err){ t.err=true; save(); render(); } return false; }).then(function(ok){ tmpFuera(); return ok; });
  }
  /* Copia automática (solo APK): una al día, al entrar, en Documentos/Jxxvault. Es la misma copia cifrada, sin fotos. Sigue
     ahí aunque se desinstale la app; se guardan las 3 últimas y la última de cada mes. No sirve si se pierde el móvil: para eso está la copia fuera del móvil (copiaFuera()). */
  var C_DIR="Jxxvault", copiaErr=false;
  function copiaAuto(ya){
    var FS=plugin("Filesystem"); if(!FS||!started||!state.cAuto||!hayDatos()) return Promise.resolve(false);
    if(!ya&&state.cAt&&Date.now()-state.cAt<20*3600000) return Promise.resolve(false);
    var name="jxxvault-auto-"+dayKey(Date.now())+".json";
    return backupSeal({data:stateData()}).then(function(o){ return FS.writeFile({path:C_DIR+"/"+name,data:JSON.stringify(o),directory:"DOCUMENTS",encoding:"utf8",recursive:true}); })
      .then(function(){ copiaErr=false; state.cAt=Date.now(); save(); return FS.readdir({path:C_DIR,directory:"DOCUMENTS"}).then(function(r){
        var l=(r&&r.files||[]).map(function(f){ return typeof f==="string"?f:f.name; }).filter(function(n){ return /^jxxvault-auto-\d{4}-\d\d-\d\d\.json$/.test(n); }).sort();
        var mes={}; l=l.reverse().filter(function(n,i){ var m=n.slice(14,21), nuevo=!mes[m]; mes[m]=1; return !(i<3||(nuevo&&Object.keys(mes).length<=6)); });   // se quedan las 3 últimas y la última de cada mes (6 meses)
        l.forEach(function(n){ FS.deleteFile({path:C_DIR+"/"+n,directory:"DOCUMENTS"}).catch(function(){}); }); }).catch(function(){}).then(function(){ return true; }); })
      .catch(function(){ copiaErr=true; return false; }).then(function(ok){ if($("setv").open) renderSettings(); return ok; });
  }
  $("cAuto").addEventListener("change",function(){ state.cAuto=this.checked; save(); if(state.cAuto) copiaAuto(true); else renderSettings(); });
  $("importBtn").addEventListener("click",function(){$("importFile").click()});
  /* Gastos en CSV para Excel (en español: «;» entre columnas y coma decimal). Va sin cifrar: solo cuando lo pides. */
  function gastosCSV(){
    function q(v){ v=String(v==null?"":v); if(/^[=@+\-](?![\d.,]+$)/.test(v)) v="'"+v;   // que Excel no lo tome por una fórmula
      return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
    function n2(v){ return v==null||!isFinite(v)?"":(Math.round(v*100)/100).toFixed(2).replace(".",","); }
    var T={out:"Gasto",in:"Entrada",excl:"No cuenta"}, rows=[["Fecha","Nombre","Concepto del extracto","Descripción","Categoría","Tipo","Importe","Tu parte","Moneda","Fotos","Origen"]];
    state.gastos.slice().sort(function(a,b){ return a.d<b.d?-1:a.d>b.d?1:0; }).forEach(function(g){ var c=gCat(g), man=gManual(g);
      rows.push([g.d,gDesc(g),man?"":g.desc,g.nt||"",g.k==="in"||gInv(g)?"":gcat(c).n,gInv(g)?"Inversión: "+FCL[gInv(g)].name:c==="excl"?"No cuenta":T[g.k]||"",n2(g.k==="excl"?-g.amt:g.amt),g.k==="out"&&g.my!=null?n2(g.my):"",g.ccy==="USD"?"USD":"EUR",tkIds(g).length||"",g.t==="REC"?"Recurrente":man?"A mano":"Revolut"]); });
    return "\ufeff"+rows.map(function(r){ return r.map(q).join(";"); }).join("\r\n")+"\r\n";
  }
  $("csvBtn").addEventListener("click",function(){
    if(!state.gastos.length){ backupMsg("Aún no hay gastos que exportar."); return; }
    saveFile("jxxvault-gastos-"+new Date().toISOString().slice(0,10)+".csv",gastosCSV(),"text/csv").then(function(how){
      backupMsg(pl(state.gastos.length,"movimiento","movimientos")+(how==="shared"?" listos para guardar.":" descargados.")); })
      .catch(function(e){ backupMsg(/cancel/i.test(String(e&&(e.message||e)))?"No se han exportado los gastos.":"No se pudieron exportar. Inténtalo otra vez."); });
  });
  /* Sustituye los datos de este móvil por los de la copia (ya descifrada). Antes guarda los que había (cifrados, en
     IndexedDB, 30 días) para poder deshacerlo. Lo que es de este móvil no cambia: importes ocultos y Revolut automático. */
  var antes=null;   // {at} si se puede deshacer la última importación
  function hayDatos(){ return !!(state.gastos.length||state.pos.length||state.banks.length||state.income.length||state.flows.length||Object.keys(state.q).some(function(k){ return state.q[k]>0; })); }
  function guardaAntes(){
    if(!hayDatos()) return Promise.resolve();
    return save().then(function(){ var o={at:Date.now(),iv:REC.iv,ct:REC.ct};
      return idbReq("readwrite",function(st){ return st.put(o,"antes"); }).then(function(){ antes={at:o.at}; }); });
  }
  function pideAntes(){   // al entrar: ¿hay algo que deshacer? Pasados 30 días se borra, y con ello las fotos que ya no usa ningún gasto
    return idbReq("readonly",function(st){ return st.get("antes"); }).then(function(o){
      if(!o){ antes=null; return tkLimpia(); }
      if(Date.now()-o.at<30*864e5){ antes={at:o.at}; return; }
      antes=null; return idbReq("readwrite",function(st){ return st.delete("antes"); }).then(tkLimpia); }).catch(function(){ antes=null; });
  }
  function ponDatos(d,tickets){
    var tema=themeKey(), priv=state.priv||!hayDatos(), auto=state.auto, inbox=state.inbox, bkTo=state.bkTo;
    state.q={spx:0,gold:0,btc:0,silver:0,fiat:0,dep:0}; state.fiatCur="EUR"; state.aOrder=[]; state.days={}; state.pos=[]; state.tx=[]; state.cost={}; state.met=[]; state.imp=null; state.gastos=[]; state.gRules={}; state.gInvR={}; state.gNext={}; state.gFixR={}; state.gIco={}; state.gImp=null; state.gCats=[]; state.banks=[]; state.gBud={}; state.target={}; state.gLim=0; state.gLimM={}; state.flows=[]; state.rec=[]; state.fold={}; state.iGoal=0;
    stocks={}; metaTried={}; applySaved(d); if(!state.v41){ state.v41=true; state.theme=tema; } state.priv=priv; state.bkTo=bkTo; if(auto.on){ state.auto=auto; state.inbox=inbox; }
    if(themeOk(state.theme)) put(TH_LS,state.theme); themeApply(); recSync(); save(); lastVals={}; render(); loadStocks(); loadEU();
    return tkImport(tickets).then(function(nt){ return save().then(function(){ render(); renderSettings(); return nt; }); });
  }
  function applyBackup(d,tickets){
    backupMsg("Importando…");
    return guardaAntes().then(function(){ return true; },function(){ return confirm("No se ha podido guardar lo que tienes ahora, así que no podrás deshacerlo. ¿Importar igualmente?"); }).then(function(si){
      if(!si){ backupMsg("No se ha importado nada."); return; }
      return ponDatos(d,tickets).then(function(nt){
      var l=[pl(state.gastos.length,"gasto","gastos"),pl(state.pos.length,"posición","posiciones"),pl(state.income.length,"ingreso","ingresos")]; if(nt) l.push(pl(nt,"ticket","tickets"));
      backupMsg("Copia importada: "+l.slice(0,-1).join(", ")+" y "+l[l.length-1]+"."); }); });
  }
  // gastos que han entrado en este móvil después de t: los que apuntó Revolut (at) y los puestos a mano (el id lleva la hora)
  function trasAntes(t){ return state.gastos.filter(function(g){ return (g.t==="NOTIF"?+g.at:gManual(g)?parseInt(String(g.id).slice(1,9),36):0)>=t-60000; }); }
  $("undoImp").addEventListener("click",function(){
    if(!confirm("Vuelven los datos que tenías antes de importar la copia. ¿Continuar?")) return;
    var nuevos=[], n=0;
    idbReq("readonly",function(st){ return st.get("antes"); }).then(function(o){ nuevos=trasAntes(o.at);
      return SUB.decrypt({name:"AES-GCM",iv:unb64(o.iv)},DEK,unb64(o.ct)).then(function(pt){ return JSON.parse(new TextDecoder().decode(pt)); });
    }).then(function(d){ return guardaAntes().then(function(){
        var hay={}; d.gastos=Array.isArray(d.gastos)?d.gastos:[]; d.gastos.forEach(function(g){ hay[g.id]=1; });   // lo que entró entre medias no se pierde
        nuevos.forEach(function(g){ if(!hay[g.id]){ d.gastos.push(g); n++; } });
        return ponDatos(d,null); }); })
      .then(function(){ backupMsg("Han vuelto los datos de antes de importar"+(n?", más "+pl(n,"gasto apuntado","gastos apuntados")+" después":"")+"."); })
      .catch(function(){ backupMsg("No se ha podido deshacer. Tus datos de ahora siguen igual."); });
  });
  function askBackupPw(j){
    var f=openSheet({title:"Importar copia",saveLabel:"Importar",
      body:'<p class="muted">Está cifrada. Escribe la contraseña que tenías al hacerla. Sustituirá los datos de este móvil; podrás deshacerlo.</p>'+
        '<div class="field"><input type="password" id="bk-pw" autocomplete="current-password" aria-label="Contraseña" placeholder="Contraseña"></div>',
      onSaveAsync:function(fm){ return backupOpen(j,fm.querySelector("#bk-pw").value).then(function(o){
        if(!o||!o.data) return "Ese archivo no es una copia de Jxxvault."; applyBackup(o.data,o.tickets); return null; },
        function(e){ return e&&e.message==="pw"?"Contraseña incorrecta.":"La copia está dañada. Prueba con otra."; }); }});
    setTimeout(function(){ var i=f.querySelector("#bk-pw"); if(i) i.focus(); },80);
  }
  $("importFile").addEventListener("change",function(){
    var file=this.files&&this.files[0]; this.value=""; if(!file) return;
    file.text().then(function(txt){
      var j=JSON.parse(txt);
      if(j&&j.app==="jxxvault"&&j.enc===1&&j.key&&typeof j.ct==="string"){ askBackupPw(j); return; }   // copia cifrada (desde la versión 23)
      var d=j&&(j.app==="jxxvault"||j.app==="vaultjxxv"||j.app==="mi-cartera")?j.data:null;                // copias antiguas, sin cifrar
      if(!d) throw new Error("no");
      if(!confirm("Esto sustituirá los datos de este móvil por los de la copia. Podrás deshacerlo. ¿Continuar?")) return;
      return applyBackup(d,j.tickets);
    }).catch(function(){ backupMsg("Ese archivo no es una copia de Jxxvault."); });
  });

