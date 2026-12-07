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
  $("exportBtn").addEventListener("click",function(){
    var payload={data:stateData()}, withTk=!$("bkTkRow").hidden&&$("bkTk").checked;
    backupMsg(withTk?"Preparando la copia con las fotos…":"Preparando la copia…");
    (withTk?tkExport().then(function(t){ payload.tickets=t; }):Promise.resolve()).then(function(){ return backupSeal(payload); })
      .then(function(o){ return saveFile("jxxvault-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify(o),"application/json"); }).then(function(how){
      state.bkAt=Date.now(); save(); render(); notifSync();
      backupMsg((how==="shared"?"Copia cifrada lista.":"Copia cifrada descargada.")+" Para importarla te pedirá tu contraseña.");
    }).catch(function(e){ backupMsg(/cancel/i.test(String(e&&(e.message||e)))?"No se ha guardado la copia.":"No se pudo preparar la copia. Inténtalo otra vez."); });
  });
  $("importBtn").addEventListener("click",function(){$("importFile").click()});
  /* Gastos en CSV para Excel (en español: «;» entre columnas y coma decimal). Va sin cifrar: solo cuando lo pides. */
  function gastosCSV(){
    function q(v){ v=String(v==null?"":v); return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
    function n2(v){ return v==null||!isFinite(v)?"":(Math.round(v*100)/100).toFixed(2).replace(".",","); }
    var T={out:"Gasto",in:"Entrada",excl:"No cuenta"}, rows=[["Fecha","Nombre","Concepto del extracto","Descripción","Categoría","Tipo","Importe","Tu parte","Moneda","Fotos","Origen"]];
    state.gastos.slice().sort(function(a,b){ return a.d<b.d?-1:a.d>b.d?1:0; }).forEach(function(g){ var c=gCat(g), man=gManual(g);
      rows.push([g.d,gDesc(g),man?"":g.desc,g.nt||"",g.k==="in"||gInv(g)?"":gcat(c).n,gInv(g)?"Inversión: "+FCL[gInv(g)].name:c==="excl"?"No cuenta":T[g.k]||"",n2(g.k==="excl"?-g.amt:g.amt),g.k==="out"&&g.my!=null?n2(g.my):"",g.ccy==="USD"?"USD":"EUR",tkIds(g).length||"",man?"A mano":"Revolut"]); });
    return "\ufeff"+rows.map(function(r){ return r.map(q).join(";"); }).join("\r\n")+"\r\n";
  }
  $("csvBtn").addEventListener("click",function(){
    if(!state.gastos.length){ backupMsg("Aún no hay gastos que exportar."); return; }
    saveFile("jxxvault-gastos-"+new Date().toISOString().slice(0,10)+".csv",gastosCSV(),"text/csv").then(function(how){
      backupMsg(pl(state.gastos.length,"movimiento","movimientos")+(how==="shared"?" listos para guardar.":" descargados.")); })
      .catch(function(e){ backupMsg(/cancel/i.test(String(e&&(e.message||e)))?"No se han exportado los gastos.":"No se pudieron exportar. Inténtalo otra vez."); });
  });
  // sustituye los datos de este móvil por los de la copia (ya descifrada)
  function applyBackup(d,tickets){
    state.q={spx:0,gold:0,btc:0,silver:0,fiat:0,dep:0}; state.fiatCur="EUR"; state.aOrder=[]; state.days={}; state.pos=[]; state.tx=[]; state.cost={}; state.imp=null; state.gastos=[]; state.gRules={}; state.gInvR={}; state.gNext={}; state.gImp=null; state.gCats=[]; state.banks=[]; state.gBud={}; state.target={}; state.gLim=0; state.gLimM={}; state.flows=[]; state.fold={};
    stocks={}; metaTried={}; applySaved(d); if(themeOk(state.theme)) put(TH_LS,state.theme); themeApply(); save(); lastVals={}; render(); loadStocks(); loadEU();
    backupMsg("Importando…");
    return tkImport(tickets).then(function(nt){ save(); render();
      backupMsg("Copia importada: "+state.pos.length+" acciones y ETFs, "+state.income.length+" ingresos, "+Object.keys(state.snaps).length+" meses y "+Object.keys(state.days).length+" días con foto."+(nt?" Incluye "+pl(nt,"ticket","tickets")+".":"")); });
  }
  function askBackupPw(j){
    var f=openSheet({title:"Importar copia",saveLabel:"Importar",
      body:'<p class="muted" style="margin:0">Está cifrada. Escribe la contraseña que tenías al hacerla. Sustituirá los datos de este móvil.</p>'+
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
      if(!confirm("Esto sustituirá los datos de este móvil por los de la copia. ¿Continuar?")) return;
      return applyBackup(d,j.tickets);
    }).catch(function(){ backupMsg("Ese archivo no es una copia de Jxxvault."); });
  });

