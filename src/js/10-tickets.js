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
    $("tkvT").innerHTML=esc(o.title())+'<small>'+(ids.length>1?"Ticket "+(i+1)+" de "+ids.length+" · ":"")+esc(dLabel(o.day,true))+'</small>';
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
  function tkBackupRow(){ var n=tkAll().length; $("bkTkRow").hidden=!n; if(n) $("bkTkTxt").textContent="Incluir las fotos de los tickets ("+n+")"; }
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
  function limColor(r){ return r>1?"var(--down)":r>=0.85?"var(--near)":r>=0.6?"var(--chart)":"var(--up)"; }
  // «Tu mes»: lo que entra y a dónde va (gastado, invertido y ahorrado, sin asignar)
  function renderMes(M){
    var m=gMonth, inc=monthIncome(m)||0, sp=M.out||0, fl=monthFlows(m), inv=fl.reduce(function(s,x){return s+x.v},0), free=inc-sp-inv, el=$("mSum");
    function pc(v){ return inc>0&&v>0?num(v/inc*100,0)+" %":""; }
    var h='<div class="card-h"><h2 class="sech inc">Tu mes</h2><span class="hv'+(inc>0?'':' dim')+'">'+(inc>0?esc(money(inc,0)):"—")+'</span></div>';
    if(inc>0){ var base=Math.max(inc,sp+Math.max(inv,0));
      h+='<p class="mcap">Así repartes tus ingresos de '+esc(MONTHS[+m.slice(5)-1])+'</p>'+
        '<div class="mbar" role="img" aria-label="Gastado '+esc(money(sp,0))+', invertido y ahorrado '+esc(money(Math.max(inv,0),0))+'"><i class="sp" style="width:'+(sp/base*100).toFixed(1)+'%"></i><i class="iv" style="width:'+(Math.max(inv,0)/base*100).toFixed(1)+'%"></i></div>'; }
    else h+='<p class="muted" style="margin:0">Apunta tus ingresos de '+esc(ymLabel(m))+' para ver qué parte gastas e inviertes.</p>';
    h+='<div class="mtiles">'+
      '<button type="button" class="mt sp" data-go="gMain"><span class="l"><i></i>Gastado</span><b>'+esc(money(sp,0))+'</b><small>'+pc(sp)+'</small></button>'+
      '<button type="button" class="mt iv" data-go="iSec"><span class="l"><i></i>Invertido</span><b>'+esc(money(inv,0))+'</b><small>'+esc(fDest(fl,2).replace(/^en /,""))+(fl.length&&pc(inv)?" · ":"")+pc(inv)+'</small></button>'+
      '<button type="button" class="mt fr" data-go="mSum"><span class="l"><i></i>Libre</span><b class="'+(inc>0&&free<0?"neg":"")+'">'+(inc>0?esc(money(free,0)):"—")+'</b><small>'+pc(free)+'</small></button></div>';
    if(inc>0&&free<-0.5) h+='<p class="muted" style="margin:0">Has usado <b class="down">'+esc(money(-free,0))+'</b> más de lo que has ingresado: ha salido de tus ahorros.</p>';
    h+='<div class="cfoot"><button type="button" class="btn" id="mInc"><svg aria-hidden="true"><use href="#'+(inc>0?"i-coins":"i-plus")+'"/></svg>'+(inc>0?"Ver ingresos":"Ingreso")+'</button></div>';
    el.innerHTML=h;
    $("mInc").addEventListener("click",function(){ incMonth=m; if(inc>0) showTab("ingresos"); else openIncome(null); });
    el.querySelectorAll("[data-go]").forEach(function(b){ b.addEventListener("click",function(){ var t=$(b.dataset.go); if(t&&t.closest("[hidden]")) t=$("gEmpty"); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); }); });
    renderFlows(fl,inv,inc);
  }
  var FSRC={revolut:"extracto de Revolut",cartera:"desde Cartera",manual:"a mano",cuenta:"de tu cuenta"};
  // «en ETFs», «en oro y bitcoin», «en acciones, ETFs y plata»: a dónde ha ido el dinero (o de dónde ha salido)
  function fDest(fl,max){
    var by={}; fl.forEach(function(x){ by[x.c]=(by[x.c]||0)+x.v; });
    var tot=Object.keys(by).reduce(function(s,k){return s+by[k]},0), sign=tot<0?-1:1;
    var ks=Object.keys(by).filter(function(k){return by[k]*sign>0}).sort(function(a,z){return Math.abs(by[z])-Math.abs(by[a])});
    var names=ks.map(function(k){ var n=FCL[k].name; return k==="etf"?n:n.charAt(0).toLowerCase()+n.slice(1); });
    if(max&&names.length>max) names=names.slice(0,max).concat(["más"]);
    var txt=names.length<2?names.join(""):names.slice(0,-1).join(", ")+" y "+names[names.length-1];
    return txt?(sign<0?"sacado de ":"en ")+txt:"";
  }
  function renderFlows(fl,inv,inc){
    var box=$("iBody"), by={};
    fl.forEach(function(x){ by[x.c]=(by[x.c]||0)+x.v; });
    var h='', tv=$("iTot");
    tv.textContent=fl.length?signed(inv,0):money(0,0); tv.className="hv"+(!fl.length?" dim":inv<0?" neg":" up");
    if(!fl.length){ box.innerHTML='<p class="muted" style="margin:0">Aún nada este mes.</p>'; return; }
    var ks=FCLS.filter(function(c){return by[c.k]}), mx=Math.max.apply(null,ks.map(function(c){return Math.abs(by[c.k])}).concat([1]));
    var ex=inc>0&&inv>0?num(inv/inc*100,0)+" % de lo que ingresas":inv<0?"has sacado más de lo que has metido":"";
    h+='<p class="mcap">'+esc(fDest(fl).replace(/^./,function(c){ return c.toUpperCase(); }))+(ex?' · '+esc(ex):'')+'</p>'+
      (ks.length<2?'':'<div class="hbars">'+ks.map(function(c){ var v=by[c.k];
        return '<div class="hb"><span class="n" style="display:flex;align-items:center;gap:8px">'+fChip(c.k,"sm")+esc(c.name)+'</span><span class="p '+(v<0?"down":"")+'">'+esc(signed(v,0))+'</span>'+
          '<span class="trk"><i style="width:'+(Math.abs(v)/mx*100).toFixed(1)+'%;background:var('+c.c+')"></i></span></div>'; }).join("")+'</div>')+
      '<ul class="flist">'+fl.slice(0,40).map(function(x,i){ return '<li><button type="button" class="frow" data-i="'+i+'">'+fChip(x.c)+'<span class="info"><span class="n"></span><span class="s">'+esc(dLabel(x.d).replace(/ de \d{4}$/,""))+' · '+esc(FSRC[x.src]||"")+'</span></span><span class="a '+(x.v<0?"down":"up")+'">'+esc(signed(x.v,2))+'</span></button></li>'; }).join("")+'</ul>';
    box.innerHTML=h;
    box.querySelectorAll(".frow").forEach(function(b){ var x=fl[+b.dataset.i]; b.querySelector(".n").textContent=x.n||FCL[x.c].name; b.addEventListener("click",function(){ openFlow(x); }); });
  }
  // límite de gasto mensual: para todos los meses o solo para uno
  function openLimit(){
    var m=gMonth, ml=ymLabel(m), own=state.gLimM[m]!=null, cur=own?state.gLimM[m]:state.gLim, avg=0;
    [1,2,3].forEach(function(i){ avg+=gMonthData(addMonths(ym(),-i)).out/3; });
    var f=openSheet({title:"Límite de gasto mensual",saveLabel:"Guardar",
      body:'<p class="muted" style="margin:0">Lo máximo que quieres gastar en un mes.</p>'+
        '<div class="fl"><label for="l-amt">Límite</label><div class="field"><input id="l-amt" inputmode="decimal" autocomplete="off" placeholder="1.200"><span class="unit">€</span></div>'+
        (avg>0?'<span class="hintline" style="margin:0">Has gastado de media '+esc(money(avg,0))+' al mes en los últimos 3 meses.</span>':'')+'</div>'+
        '<div class="fl"><span>Se aplica a</span><div class="seg" data-k="'+(own?"one":"all")+'" role="group" aria-label="Se aplica a"><button type="button" data-v="all" aria-pressed="'+(!own)+'">Todos los meses</button><button type="button" data-v="one" aria-pressed="'+own+'">Solo '+esc(ml)+'</button></div></div>'+
        (state.gLim>0||own?'<button type="button" class="tlink" id="l-del" style="font-size:var(--fs-base);text-align:left">Quitar el límite'+(own?" de "+esc(ml):"")+'</button>':''),
      onSave:function(fm){
        var v=parseNum(fm.querySelector("#l-amt").value), scope=fm.querySelector(".seg[data-k]").dataset.k;
        if(v===null||!isFinite(v)||v<=0) return "Escribe el límite, por ejemplo 1.200.";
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
  function openBudgets(){
    var cats=gCats(), avg={}, ms=[1,2,3].map(function(i){return addMonths(ym(),-i)});
    ms.forEach(function(m){ var D=gMonthData(m); Object.keys(D.byC).forEach(function(c){ avg[c]=(avg[c]||0)+D.byC[c]/3; }); });
    var f=openSheet({title:"Presupuestos",saveLabel:"Guardar",
      body:'<p class="muted" style="margin:0">Máximo al mes por categoría. Vacío, sin límite.</p><div class="gbud">'+
        cats.map(function(c){ return '<label class="gb"><span class="n">'+gChip(c,"sm")+esc(c.n)+'</span><span class="field"><input inputmode="decimal" data-k="'+c.k+'" placeholder="Sin límite" autocomplete="off" aria-label="Presupuesto de '+esc(c.n)+'"><span class="unit">€</span></span>'+
          (avg[c.k]>0?'<span class="x">Media de los últimos 3 meses: '+esc(money(avg[c.k],0))+'</span>':'')+'</label>'; }).join("")+'</div>',
      onSave:function(fm){
        var out={}, bad=null;
        fm.querySelectorAll(".gbud input").forEach(function(inp){ var v=parseNum(inp.value); if(v===null) return; if(!isFinite(v)||v<0){ bad=inp; return; } if(v>0) out[inp.dataset.k]=Math.round(v*100)/100; });
        if(bad) return "Revisa los importes: escribe un número, por ejemplo 200, o déjalo vacío.";
        state.gBud=out; save();
      }});
    f.querySelectorAll(".gbud input").forEach(function(inp){ var v=state.gBud[inp.dataset.k]; if(v>0) inp.value=fmtIn(v,v%1?2:0); });
  }
  // gastos fijos: comercios que se repiten casi todos los meses con un importe parecido (suscripciones, alquiler, facturas…)
  function gFixed(m){
    var ms=[0,1,2,3].map(function(i){return addMonths(m,-i)}), by={};
    state.gastos.forEach(function(g){ var mm=g.d.slice(0,7); if(ms.indexOf(mm)<0||g.k!=="out"||gInv(g)) return; var c=gCat(g); if(c==="excl") return;
      var k=gKey(g.desc)||g.desc, o=by[k]||(by[k]={n:gDesc(g),c:c,m:{},amts:[],days:[],paid:0}); o.m[mm]=(o.m[mm]||0)+gVal(g); o.amts.push(gVal(g)); if(g.n) o.n=g.n;
      if(mm===m) o.paid=+g.d.slice(8); else o.days.push(+g.d.slice(8)); });
    var out=[];
    Object.keys(by).forEach(function(k){ var o=by[k], months=Object.keys(o.m), per=o.amts.length/months.length;
      if(months.length<3||per>2) return;
      var mn=Math.min.apply(null,o.amts), mx=Math.max.apply(null,o.amts); if(!(mn>0)||mx/mn>1.3) return;
      var v=months.map(function(x){return o.m[x]}).sort(function(a,z){return a-z}), med=v[Math.floor(v.length/2)];
      var ds=o.days.sort(function(a,z){return a-z});
      out.push({n:o.n,c:o.c,v:med,last:o.m[m]>0,day:ds.length?ds[Math.floor(ds.length/2)]:o.paid,paid:o.paid}); });
    return out.sort(function(a,z){return z.v-a.v});
  }
  $("gPrev").addEventListener("click",function(){ gMonth=addMonths(gMonth,-1); gFilter=null; renderGastos(); foldAll(); });
  $("gNext").addEventListener("click",function(){ gMonth=addMonths(gMonth,1); gFilter=null; renderGastos(); foldAll(); });
  $("gClear").addEventListener("click",function(){ gFilter=null; renderGastos(); });
  $("gExcl").addEventListener("click",function(){ gFilter="excl"; renderGastos(); });
  $("gPendBtn").addEventListener("click",openWizard);
  $("gEditCats").addEventListener("click",openCatManager);
  $("gBudBtn").addEventListener("click",openBudgets);
  $("fAdd").addEventListener("click",function(){ openFlow(null); });
  document.querySelectorAll("[data-gadd]").forEach(function(b){ b.addEventListener("click",openNewGasto); });
  document.querySelectorAll("[data-gimp]").forEach(function(b){ b.addEventListener("click",function(){ $("gasFile").click(); }); });
