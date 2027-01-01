  /* ---------- fotos de tickets ----------
     Cada foto se reduce (lado mayor de 1600 px, JPEG) y se guarda cifrada con la clave de datos (AES-GCM; el id va como
     dato adicional) en IndexedDB («jxxvault-tickets»): en localStorage no caben. El gasto solo guarda los ids (g.tk).
     En la APK, la cámara deja una copia sin cifrar en Android/data/…/files/Pictures: tkCleanTmp() la borra. */
  var TK_DB="jxxvault-tickets", TK_MAX=10, TK_SIDE=1600, TK_THUMB=240, tkDirty=false;
  function tkIds(g){ return g&&Array.isArray(g.tk)?g.tk:[]; }
  function tkIcon(){ return '<svg class="tki" role="img" aria-label="Con ticket"><use href="#i-receipt"/></svg>'; }
  function tkStore(mode,fn){ return new Promise(function(res,rej){
    var o=indexedDB.open(TK_DB,1); o.onupgradeneeded=function(){ o.result.createObjectStore("t"); };
    o.onerror=function(){ rej(o.error); };
    o.onsuccess=function(){ var db=o.result, tx=db.transaction("t",mode), q=fn(tx.objectStore("t"));
      tx.oncomplete=function(){ db.close(); res(q&&q.result); }; tx.onerror=tx.onabort=function(){ db.close(); rej(tx.error); }; };
  }); }
  function tkAad(id,part){ return new TextEncoder().encode("ticket:"+id+":"+part); }
  function tkSeal(id,part,buf){ var iv=rnd(12);
    return SUB.encrypt({name:"AES-GCM",iv:iv,additionalData:tkAad(id,part)},DEK,buf).then(function(ct){ return {iv:iv,ct:ct}; }); }
  function tkBlob(id,part){   // part: "f" (foto) o "t" (miniatura)
    return tkStore("readonly",function(st){ return st.get(id); }).then(function(r){ if(!r||!r[part]) throw new Error("no está");
      return SUB.decrypt({name:"AES-GCM",iv:r[part].iv,additionalData:tkAad(id,part)},DEK,r[part].ct); })
      .then(function(buf){ return new Blob([buf],{type:"image/jpeg"}); }); }
  function tkDel(ids){ ids=[].concat(ids||[]); if(!ids.length) return Promise.resolve();
    return tkStore("readwrite",function(st){ ids.forEach(function(id){ st.delete(id); }); }).catch(function(){}); }
  function tkDecode(file){
    function viaImg(){ return new Promise(function(res,rej){ var u=URL.createObjectURL(file), im=new Image();
      im.onload=function(){ URL.revokeObjectURL(u); res(im); }; im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error("imagen")); }; im.src=u; }); }
    return window.createImageBitmap?createImageBitmap(file,{imageOrientation:"from-image"}).catch(viaImg):viaImg(); }
  function tkJpeg(src,side,q){
    var w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, k=Math.min(1,side/Math.max(w,h)), c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(h*k));
    var x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.imageSmoothingQuality="high"; x.drawImage(src,0,0,c.width,c.height);
    return new Promise(function(res,rej){ c.toBlob(function(b){ if(b) res(b); else rej(new Error("jpeg")); },"image/jpeg",q); }); }
  // foto (archivo o blob) → reducida, cifrada y guardada; devuelve su id
  function tkPut(file,id){ id=id||uid();
    return tkDecode(file).then(function(img){ return Promise.all([tkJpeg(img,TK_SIDE,0.75),tkJpeg(img,TK_THUMB,0.7)]).then(function(r){ if(img.close) img.close(); return r; }); })
      .then(function(r){ return Promise.all([r[0].arrayBuffer(),r[1].arrayBuffer()]); })
      .then(function(r){ return Promise.all([tkSeal(id,"f",r[0]),tkSeal(id,"t",r[1])]).then(function(x){ return {f:x[0],t:x[1],sz:r[0].byteLength,at:Date.now()}; }); })
      .then(function(rec){ return tkStore("readwrite",function(st){ return st.put(rec,id); }); })
      .then(function(){ try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){} return id; }); }
  function tkCleanTmp(camOnly){   // camOnly: tras una foto, solo la de la cámara (una foto compartida puede estar aún enviándose)
    var FS=plugin("Filesystem"); if(!FS) return;
    [["Pictures","EXTERNAL",/^JPEG_.*\.jpg$/i]].concat(camOnly?[]:[["","CACHE",/^ticket-.*\.jpg$/i]]).forEach(function(p){
      FS.readdir({path:p[0],directory:p[1]}).then(function(r){ (r&&r.files||[]).forEach(function(f){ var n=typeof f==="string"?f:f&&f.name;
        if(n&&p[2].test(n)) FS.deleteFile({path:(p[0]?p[0]+"/":"")+n,directory:p[1]}).catch(function(){}); }); }).catch(function(){}); }); }
  // miniaturas + «Foto» y «Galería». o: {ids(), set(ids), title(), day, reopen(i), noBlur}
  function tkWire(host,o){
    var urls=[], busy=0, form=host.closest("form");
    function err(m){ var e=form&&form.querySelector(".err"); if(e){ e.textContent=m; e.hidden=!m; } }
    function draw(){
      urls.forEach(function(u){ URL.revokeObjectURL(u); }); urls=[];
      var ids=o.ids(), pv=state.priv&&!o.noBlur, room=TK_MAX-ids.length-busy;
      host.innerHTML=ids.map(function(id,i){ return '<button type="button" class="tk'+(pv?' blur':'')+'" data-i="'+i+'" aria-label="'+(pv?"Ver los importes para abrir el ticket ":"Ver el ticket ")+(i+1)+'"><img alt=""><span class="lk"><svg aria-hidden="true"><use href="#i-eyeoff"/></svg></span></button>'; }).join("")+
        (busy?'<span class="tk tkbusy" role="status">Guardando…</span>':'')+
        (room>0?'<button type="button" class="tkadd" data-src="cam"><svg aria-hidden="true"><use href="#i-camera"/></svg>Foto</button>'+
          '<button type="button" class="tkadd" data-src="gal"><svg aria-hidden="true"><use href="#i-imgplus"/></svg>Galería</button>':'')+
        '<input type="file" accept="image/*" capture="environment" hidden data-in="cam"><input type="file" accept="image/*" multiple hidden data-in="gal">';
      host.querySelectorAll(".tk[data-i]").forEach(function(b){ var i=+b.dataset.i;
        tkBlob(ids[i],"t").then(function(bl){ var u=URL.createObjectURL(bl); urls.push(u); b.querySelector("img").src=u; }).catch(function(){ b.querySelector("img").alt="No se puede abrir"; });
        b.addEventListener("click",function(){
          function go(){ tkView(o,i,draw); }
          if(!state.priv||o.noBlur){ go(); return; }
          revealAmounts(function(){ if(sheet.open&&sheet.contains(host)){ draw(); go(); } else if(o.reopen) o.reopen(i); }); }); });
      host.querySelectorAll("[data-src]").forEach(function(b){ b.addEventListener("click",function(){ err(""); host.querySelector('[data-in="'+b.dataset.src+'"]').click(); }); });
      host.querySelectorAll("[data-in]").forEach(function(inp){ inp.addEventListener("change",function(){ add([].slice.call(inp.files||[]),inp.dataset.in==="cam"); inp.value=""; }); });
    }
    function add(files,cam){
      files=files.slice(0,Math.max(0,TK_MAX-o.ids().length-busy)); if(!files.length) return;
      busy+=files.length; draw(); var bad=0;
      files.reduce(function(p,file){ return p.then(function(){
        return tkPut(file).then(function(id){ busy--; o.set(o.ids().concat([id])); }, function(){ busy--; bad++; }).then(draw); }); },Promise.resolve())
        .then(function(){ if(cam) tkCleanTmp(true); if(bad) err(bad>1?"No se pudieron leer "+bad+" imágenes. Usa fotos en JPG o PNG.":"No se pudo leer la imagen. Usa una foto en JPG o PNG."); });
    }
    sheet.addEventListener("close",function off(){ sheet.removeEventListener("close",off); urls.forEach(function(u){ URL.revokeObjectURL(u); }); urls=[];
      if(tkDirty){ tkDirty=false; render(); } });
    draw();
    return {view:function(i){ tkView(o,i,draw); }};
  }
  // visor a pantalla completa: tocar la foto la amplía (y se mueve con el dedo); «Guardar» la comparte o la descarga
  var tkv=$("tkv"), tkvAt=null;
  function tkView(o,i,redraw){
    var ids=o.ids(); if(!ids.length) return;
    i=Math.max(0,Math.min(i,ids.length-1));
    tkvAt={o:o,i:i,redraw:redraw};
    $("tkvT").innerHTML=esc(o.title())+'<small>'+(ids.length>1?"Ticket "+(i+1)+" de "+ids.length+", ":"")+esc(dLabel(o.day,true))+'</small>';
    $("tkvP").hidden=$("tkvN").hidden=ids.length<2; $("tkvP").disabled=i===0; $("tkvN").disabled=i===ids.length-1;
    $("tkvBox").classList.remove("zoom"); var img=$("tkvImg"); img.removeAttribute("src"); img.alt="Foto del ticket";
    var at=tkvAt;
    tkBlob(ids[i],"f").then(function(bl){ if(tkvAt!==at) return; at.url=URL.createObjectURL(bl); at.blob=bl; img.src=at.url; })
      .catch(function(){ img.alt="No se pudo abrir la foto."; });
    if(!tkv.open) tkv.showModal();
  }
  function tkvFree(){ if(tkvAt&&tkvAt.url){ URL.revokeObjectURL(tkvAt.url); tkvAt.url=null; } }
  tkv.addEventListener("close",function(){ tkvFree(); tkvAt=null; $("tkvImg").removeAttribute("src"); linesTick(); });
  $("tkvX").addEventListener("click",function(){ tkv.close(); });
  $("tkvImg").addEventListener("click",function(){ $("tkvBox").classList.toggle("zoom"); });
  $("tkvP").addEventListener("click",function(){ var a=tkvAt; if(a){ tkvFree(); tkView(a.o,a.i-1,a.redraw); } });
  $("tkvN").addEventListener("click",function(){ var a=tkvAt; if(a){ tkvFree(); tkView(a.o,a.i+1,a.redraw); } });
  $("tkvS").addEventListener("click",function(){ var a=tkvAt; if(!a||!a.blob) return;
    saveFile("ticket-"+a.o.day+"-"+(a.i+1)+".jpg",a.blob,"image/jpeg").catch(function(){}); });
  $("tkvD").addEventListener("click",function(){ var a=tkvAt; if(!a||!confirm("¿Borrar esta foto del ticket?")) return;
    var ids=a.o.ids(), id=ids[a.i]; a.o.set(ids.filter(function(x){ return x!==id; })); tkDel(id); a.redraw();
    if(a.o.ids().length){ tkvFree(); tkView(a.o,Math.min(a.i,a.o.ids().length-1),a.redraw); } else tkv.close(); });
  // copia de seguridad: las fotos van aparte del resto de datos, en «tickets» ({id: {f, t}} en base64)
  function tkAll(){ var ids=[]; state.gastos.forEach(function(g){ ids=ids.concat(tkIds(g)); }); return ids; }
  function tkBackupRow(){ var n=tkAll().length; $("bkTkRow").hidden=!n||!!GUARDA;   /* en la APK se elige al guardar */ if(n) $("bkTkTxt").textContent="Incluir las fotos de los tickets ("+n+")"; }
  function tkExport(){
    var out={};
    return tkAll().reduce(function(p,id){ return p.then(function(){
      return Promise.all([tkBlob(id,"f"),tkBlob(id,"t")]).then(function(b){ return Promise.all([b[0].arrayBuffer(),b[1].arrayBuffer()]); })
        .then(function(a){ out[id]={f:b64(new Uint8Array(a[0])),t:b64(new Uint8Array(a[1]))}; },function(){}); }); },Promise.resolve()).then(function(){ return out; }); }
  /* Fotos de una copia: se añaden a las de este móvil. Un gasto conserva su foto si viene en la copia o si ya está aquí
     (una copia hecha sin fotos no borra nada). */
  function tkImport(tk){
    tk=tk&&typeof tk==="object"?tk:{};
    return tkStore("readonly",function(st){ return st.getAllKeys(); }).catch(function(){ return []; }).then(function(keys){
      var have={}; (keys||[]).forEach(function(k){ have[k]=1; });
      return tkAll().reduce(function(p,id){ return p.then(function(){ var x=tk[id];
        if(!x||typeof x.f!=="string"||x.f.length>12e6) return;
        var f, t;
        try{ f=unb64(x.f); t=typeof x.t==="string"&&x.t.length<4e5?unb64(x.t):null; }catch(e){ return; }
        return (t?Promise.all([tkSeal(id,"f",f),tkSeal(id,"t",t)]).then(function(s){ return tkStore("readwrite",function(st){ return st.put({f:s[0],t:s[1],sz:f.byteLength,at:Date.now()},id); }); })
                 :tkPut(new Blob([f],{type:"image/jpeg"}),id)).then(function(){ have[id]=1; },function(){}); }); },Promise.resolve())
        .then(function(){ var n=0; state.gastos.forEach(function(g){ if(!g.tk) return; g.tk=g.tk.filter(function(id){ return have[id]; }); n+=g.tk.length; if(!g.tk.length) delete g.tk; }); return n; });
    });
  }
  function tkLimpia(){   // borra las fotos que no son de ningún gasto
    var use={}; tkAll().forEach(function(id){ use[id]=1; });
    return tkStore("readonly",function(st){ return st.getAllKeys(); }).then(function(ks){ return tkDel((ks||[]).filter(function(k){ return !use[k]; })); }).catch(function(){}); }

  // color de la barra del límite: verde → amarillo → naranja → rojo según te acercas
  function limColor(r){ return r>1?"var(--down)":r>=0.85?"var(--near)":r>=0.6?"var(--warn)":"var(--up)"; }
  // «Tu mes»: lo que ha entrado (también lo sacado de una inversión) y a dónde ha ido: gastado, invertido y libre
  function renderMes(M){
    var m=gMonth, inc=monthIncome(m)||0, sp=M.out||0, fl=monthFlows(m), S=sumFlows(fl), inv=S.in, hay=inc+S.out, free=hay-sp-inv, el=$("mSum"), base=Math.max(hay,sp+inv);
    function row(c,l,go,v,neg){ return '<button type="button" class="mt '+c+'" data-go="'+go+'"><i></i><span class="l">'+l+'</span><small>'+(inc>0&&v>0&&c!=="en"?num(v/hay*100,0)+" %":"")+'</small><b'+(neg?' class="neg"':'')+'>'+esc(money(v,0))+'</b></button>'; }
    var h='<div class="card-h"><h2>Tu mes</h2><span class="fsum">'+(inc>0?esc(money(inc,0)):"")+'</span></div>';
    if(inc>0) h+='<div class="mrows">'+row("en","Ha entrado","ingresos",inc)+(S.out>0?row("en","Sacado de inversión","iSec",S.out):"")+'</div>'+
      '<div class="mbar" role="img" aria-label="Gastado '+esc(money(sp,0))+', invertido y ahorrado '+esc(money(inv,0))+'"><i class="sp" style="width:'+(sp/base*100).toFixed(1)+'%"></i><i class="iv" style="width:'+(inv/base*100).toFixed(1)+'%"></i></div>';
    h+='<div class="mrows">'+row("sp","Gastado","gMain",sp)+row("iv","Invertido","iSec",inv)+(inc>0?row("fr","Libre","ingresos",free,free<0):S.out>0?row("fr","Sacado de inversión","iSec",S.out):"")+'</div>';
    if(inc>0&&free<-0.5) h+='<p class="muted">Has usado '+esc(money(-free,0))+' más de lo que ha entrado: ha salido de tus ahorros.</p>';
    var ar=inc>0?[]:aRepetir(addMonths(m,-1)); if(!(inc>0)) h+='<p class="muted">Apunta lo que ha entrado en '+MONTHS[+m.slice(5)-1]+' para ver qué parte gastas e inviertes.</p><div class="cfoot">'+(ar.length?'<button type="button" class="btn primary" id="mRep">Repetir lo de '+MONTHS[+addMonths(m,-1).slice(5)-1]+'</button>':'')+'<button type="button" class="btn" id="mInc"><svg aria-hidden="true"><use href="#i-plus"/></svg>Ingreso</button></div>';
    el.innerHTML=h; el.hidden=!(inc>0||sp||inv||S.out||ar.length)&&m===ym()&&DIA&&!!state.gastos.length;   // el mes que empieza, sin nada todavía: no se enseñan ceros
    if($("mRep")) $("mRep").addEventListener("click",function(){ repiteIngresos(m); });
    if($("mInc")) $("mInc").addEventListener("click",function(){ incMonth=m; openApuntar("inc"); });
    el.querySelectorAll("[data-go]").forEach(function(b){ b.addEventListener("click",function(){
      if(b.dataset.go==="ingresos"){ incMonth=m; showTab("ingresos"); return; }
      if(b.dataset.go==="iSec"){ if(state.iv!=="mes"){ state.iv="mes"; save(); } ivPinta(fl,S,ivTotal()); abreFila("iSec"); return; }   // del número del mes, a su detalle
      var t=$(b.dataset.go); if(t&&t.closest("[hidden]")) t=$("gEmpty"); if(t) t.scrollIntoView({behavior:REDUCED?"auto":"smooth",block:"start"}); }); });
    renderFlows(fl,S);
  }
  // límite de gasto mensual: para todos los meses o solo para uno
  function openLimit(){
    var m=gMonth, ml=ymLabel(m), own=state.gLimM[m]!=null, cur=own?state.gLimM[m]:state.gLim, avg=0;
    [1,2,3].forEach(function(i){ avg+=gMonthData(addMonths(ym(),-i)).out/3; });
    var f=openSheet({title:"Límite de gasto mensual",saveLabel:"Guardar",
      body:'<div class="fl"><label for="l-amt">Lo máximo que quieres gastar en un mes</label><div class="field"><input id="l-amt" inputmode="decimal" autocomplete="off" placeholder="1200"><span class="unit">€</span></div>'+
        (avg>0?'<span class="hint2">En los 3 últimos meses has gastado '+esc(money(avg,0))+' de media.</span>':'')+'</div>'+
        '<div class="fl"><span>Se aplica a</span><div class="seg" data-k="'+(own?"one":"all")+'" role="group" aria-label="Se aplica a"><button type="button" data-v="all" aria-pressed="'+(!own)+'">Todos los meses</button><button type="button" data-v="one" aria-pressed="'+own+'">Solo '+esc(ml)+'</button></div></div>'+
        (state.gLim>0||own?'<button type="button" class="tlink" id="l-del">Quitar el límite'+(own?" de "+esc(ml):"")+'</button>':''),
      onSave:function(fm){
        var v=parseNum(fm.querySelector("#l-amt").value), scope=fm.querySelector(".seg[data-k]").dataset.k;
        if(v===null||!isFinite(v)||v<=0) return "Escribe el límite, por ejemplo 1200.";
        v=Math.round(v*100)/100;
        if(scope==="one") state.gLimM[m]=v; else { state.gLim=v; delete state.gLimM[m]; }
        save();
      }});
    if(cur>0) f.querySelector("#l-amt").value=fmtIn(cur,cur%1?2:0);
    var del=f.querySelector("#l-del");
    if(del) del.addEventListener("click",function(){ if(own) delete state.gLimM[m]; else state.gLim=0; save(); sheet.close(); render(); });
    setTimeout(function(){ f.querySelector("#l-amt").focus(); },60);
  }
  // presupuesto mensual por categoría, con la media de los últimos 3 meses como guía
  function openBudgets(k){   // k: la categoría que se va a cambiar
    var cats=gCats(), avg={}, ms=[1,2,3].map(function(i){return addMonths(ym(),-i)});
    ms.forEach(function(m){ var D=gMonthData(m); Object.keys(D.byC).forEach(function(c){ avg[c]=(avg[c]||0)+D.byC[c]/3; }); });
    var f=openSheet({title:"Presupuestos",saveLabel:"Guardar",
      body:'<p class="muted">Lo máximo al mes en cada categoría.</p><div class="gbud">'+
        cats.map(function(c){ return '<label class="gb">'+gChip(c)+'<span class="n">'+esc(c.n)+'</span><span class="x">'+(avg[c.k]>0?'Sueles gastar '+esc(money(avg[c.k],0)):'')+'</span><span class="field"><input inputmode="decimal" data-k="'+c.k+'" placeholder="—" autocomplete="off" aria-label="Presupuesto de '+esc(c.n)+'"><span class="unit">€</span></span></label>'; }).join("")+'</div>',
      onSave:function(fm){
        var out={}, bad=null;
        fm.querySelectorAll(".gbud input").forEach(function(inp){ var v=parseNum(inp.value); if(v===null) return; if(!isFinite(v)||v<0){ bad=inp; return; } if(v>0) out[inp.dataset.k]=Math.round(v*100)/100; });
        if(bad) return "Revisa los importes: escribe un número, por ejemplo 200, o déjalo vacío.";
        state.gBud=out; save();
      }});
    f.querySelectorAll(".gbud input").forEach(function(inp){ var v=state.gBud[inp.dataset.k]; if(v>0) inp.value=fmtIn(v,v%1?2:0); if(inp.dataset.k===k) setTimeout(function(){ inp.scrollIntoView({block:"center"}); inp.focus(); inp.select(); },80); });
  }
  /* Gastos fijos: lo que se cobra casi todos los meses, una vez, con un importe parecido y por las mismas fechas (alquiler, seguro,
     suscripciones). En suscripciones y facturas basta con que se repita: la fecha y el importe bailan más. Así el cine de cada mes no cuenta.
     A una suscripción conocida (MARCAS) le bastan dos meses, y la persona puede decir que algo lo es o que no (state.gFixR: importe o "no"). */
  var GFIJA={subs:1,hogar:1}, GLIBRE={rest:1,super:1,ocio:1,compras:1,viajes:1,efectivo:1};   // en estas se elige gastar: solo si es siempre el mismo importe (un abono, una clase)
  function casi(a,z){ return Math.abs(a-z)<=Math.max(0.02,z*0.005); }
  function gFixed(m){
    var ms=[0,1,2,3].map(function(i){return addMonths(m,-i)}), by={};
    ms.forEach(function(mm){ delMes(mm).forEach(function(g){ if(g.k!=="out"||gInv(g)) return; var c=gCat(g); if(c==="excl") return;
      var k=gKey(g.desc)||g.desc; if(state.gFixR[k]==="no") return;
      (by[k]||(by[k]=[])).push({g:g,c:c,m:mm,d:+g.d.slice(8),v:gVal(g)}); }); });
    var out=[];
    Object.keys(by).forEach(function(k){ var l=by[k].sort(function(a,z){ return a.g.d<z.g.d?1:a.g.d>z.g.d?-1:0; }), r=state.gFixR[k], o=l[0], mk=gMarca(o.g), sus=!!(mk&&mk[3]), fija=GFIJA[o.c]||sus;   // de lo más nuevo a lo más viejo
      if(r>0&&(MULTI.test(k)||l.some(function(x,i){ return i&&l[i-1].m===x.m; }))) l=l.filter(function(x){ return Math.abs(x.v-r)<=r*0.25; });   // «Amazon» es muchas cosas: solo lo de ese importe
      var tot={}; l.forEach(function(x){ tot[x.m]=(tot[x.m]||0)+x.v; });
      var months=ms.filter(function(x){ return tot[x]>0; }); if(!months.length||ms.indexOf(months[0])>1) return;
      var am=l.map(function(x){ return x.v; }), mn=Math.min.apply(null,am), mx=Math.max.apply(null,am), here=l.filter(function(x){ return x.m===m; }), paid=here.length?here[0].d:0;
      var ds=l.filter(function(x){ return x.m!==m; }).map(function(x){ return x.d; }).sort(function(a,z){return a-z}), day=ds.length?ds[Math.floor(ds.length/2)]:paid;
      if(!(r>0)){
        if(months.length<(sus?2:3)||l.length/months.length>(fija?2:1.34)) return;
        if(!(mn>0)||mx/mn>(fija?1.8:1.3)||(!fija&&GLIBRE[o.c]&&!casi(mx,mn))) return;
        if(!fija&&ds.concat(paid||[]).some(function(d){ var x=Math.abs(d-day); return Math.min(x,31-x)>4; })) return; }
      // con un precio fijo, el de ahora (y el de antes, si ha subido); si baila cada mes, el del medio
      var a=months.map(function(x){ return tot[x]; }), i=1; while(i<a.length&&casi(a[i],a[0])) i++;
      var antes=a.slice(i), plano=antes.every(function(x){ return casi(x,antes[0]); }), v=plano?a[0]:a.slice().sort(function(x,z){return x-z})[Math.floor(a.length/2)];
      out.push({k:k,g:o.g,n:gDesc(o.g),c:o.c,v:v,last:tot[m]>0,day:day,paid:paid,sub:o.c==="subs"||(sus&&o.c!=="hogar"),
        antes:plano&&antes.length&&(i>1||antes.length>1)&&a[0]>antes[0]?antes[0]:0}); });
    return conRec(out,m);
  }
  function ponFijo(k,v,n){ var o=state.gFixR[k]; function vuelve(){ if(o==null) delete state.gFixR[k]; else state.gFixR[k]=o; save(); render(); }
    state.gFixR[k]=v; save(); sheet.close(); render(); toast(v==="no"?n+" ya no sale en los fijos":n+" ya sale en los fijos",vuelve); }
  $("gPrev").addEventListener("click",function(){ gMonth=addMonths(gMonth,-1); gFilter=null; renderGastos(); foldAll(); });
  $("gNext").addEventListener("click",function(){ gMonth=addMonths(gMonth,1); gFilter=null; renderGastos(); foldAll(); });
  $("gClear").addEventListener("click",function(){ gFilter=null; listaPon(); });
  $("gExcl").addEventListener("click",function(){ gFilter="excl"; listaPon(); });
  $("gPendBtn").addEventListener("click",openWizard);
  $("gEditCats").addEventListener("click",openCatManager);
  $("gBudBtn").addEventListener("click",openBudgets);
  document.querySelectorAll("[data-gadd]").forEach(function(b){ b.addEventListener("click",function(){ openApuntar("gas"); }); });
  document.querySelectorAll("[data-gimp]").forEach(function(b){ b.addEventListener("click",function(){ $("gasFile").click(); }); });
