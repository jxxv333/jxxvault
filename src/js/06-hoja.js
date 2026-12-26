  /* ---------- hoja inferior ---------- */
  var sheet=$("sheet");
  sheet.addEventListener("click",function(e){ if(e.target===sheet) sheet.close(); });
  function curSeg(c){return '<div class="seg" data-cur="'+c+'" role="group" aria-label="Moneda"><button type="button" data-v="EUR" aria-pressed="'+(c==="EUR")+'">€</button><button type="button" data-v="USD" aria-pressed="'+(c==="USD")+'">$</button></div>'}
  function segWire(root){
    root.querySelectorAll(".seg[data-cur],.seg[data-k]").forEach(function(seg){
      var attr=seg.hasAttribute("data-cur")?"cur":"k";
      seg.querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){
        seg.dataset[attr]=b.dataset.v; seg.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b))}); seg.dispatchEvent(new Event("change")); }) });
    });
  }
  /* Cantidad en su unidad (BTC, g, participaciones) o en dinero: un selector dentro del campo. En dinero, la cantidad se calcula
     con el precio de ahora (price(): precio de una unidad en la moneda elegida) y se enseña debajo; se guarda siempre la cantidad. */
  function qtyMoney(inp,unit,price,dec){
    var fld=inp.closest(".field"), lab=document.querySelector('label[for="'+inp.id+'"]')||inp.closest("label"), labT=lab&&lab.firstChild&&lab.firstChild.nodeType===3?lab.firstChild:null, lab0=labT?labT.textContent:"", u=fld.querySelector(".unit"), seg=document.createElement("div"), hint=document.createElement("span"), mode="u", cur=state.cur==="USD"?"$":"€";
    function fm(v){ return new Intl.NumberFormat("es-ES",{style:"currency",currency:state.cur,minimumFractionDigits:2,maximumFractionDigits:2}).format(v); }
    seg.className="seg qm"; seg.setAttribute("role","group"); seg.setAttribute("aria-label","Escribir en");
    seg.innerHTML='<button type="button" data-v="u" aria-pressed="true">'+esc(unit)+'</button><button type="button" data-v="m" aria-pressed="false">'+cur+'</button>';
    if(u) u.replaceWith(seg); else fld.appendChild(seg);
    hint.className="hintline"; hint.style.margin="0"; fld.after(hint);
    function px(){ var p=price(); return p>0?p:null; }
    function upd(){ var n=parseNum(inp.value), p=px(); hint.textContent="";
      if(n!==null&&isFinite(n)&&n>0&&p) hint.textContent=mode==="m"?"≈ "+num(n/p,dec)+" "+unit+" al precio de ahora":"≈ "+fm(n*p)+" al precio de ahora"; }
    seg.querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){
      var to=b.dataset.v, p=px(); if(to===mode) return;
      if(to==="m"&&!p){ hint.textContent="Sin precio ahora mismo: escribe la cantidad."; return; }
      var n=parseNum(inp.value); if(n!==null&&isFinite(n)&&p) inp.value=to==="m"?fmtIn(Math.round(n*p*100)/100,2):fmtIn(Math.round(n/p*Math.pow(10,dec))/Math.pow(10,dec));
      mode=to; seg.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b)); });
      if(labT) labT.textContent=mode==="m"?"Lo que vale ahora, en "+(cur==="$"?"dólares":"euros"):lab0; upd(); }); });
    inp.addEventListener("input",upd); upd();
    return { get:function(){ var n=parseNum(inp.value); if(n===null||!isFinite(n)||mode==="u") return n; var p=px(); return p?n/p:NaN; }, mode:function(){ return mode; } };
  }
  // openSheet({title|head, body, onSave(f)→mensaje de error, onSaveAsync(f)→Promise(mensaje), onDelete, saveLabel, delAsk}); con delAsk pregunta antes de borrar; sin él, borra con «Deshacer»
  function openSheet(o,body,onSave,onDelete){
    if(typeof o==="string") o={title:o,body:body,onSave:onSave,onDelete:onDelete};
    var hasSave=!!(o.onSave||o.onSaveAsync);
    sheet.innerHTML='<form class="sheet-f" novalidate><div class="grab" tabindex="-1" autofocus></div>'+(o.head||'<h2 id="sheetTitle"></h2>')+(o.body||"")+
      '<div class="err" hidden></div><div class="actions">'+(o.onDelete?'<button type="button" class="btn danger" data-del>Eliminar</button><span class="sp"></span>':'')+
      '<button type="button" class="btn" data-x>'+(hasSave?"Cancelar":"Cerrar")+'</button>'+(hasSave?'<button type="submit" class="btn primary"></button>':'')+'</div></form>';
    if(!o.head) sheet.querySelector("h2").textContent=o.title;
    var f=sheet.querySelector("form"), sb=f.querySelector("button[type=submit]"), err=f.querySelector(".err");
    if(sb) sb.textContent=o.saveLabel||"Guardar";
    segWire(f);
    function bad(m){ err.textContent=m; err.hidden=false; }
    f.addEventListener("submit",function(ev){ ev.preventDefault(); if(!hasSave){ sheet.close(); return; }
      if(o.onSaveAsync){ sb.disabled=true; var lbl=sb.textContent; sb.textContent="Comprobando…";
        o.onSaveAsync(f).then(function(m){ if(m){ bad(m); return; } sheet.close(); render(); }, function(){ bad("No se pudo completar. Inténtalo otra vez."); })
          .then(function(){ sb.disabled=false; sb.textContent=lbl; }); return; }
      var msg=o.onSave(f); if(msg){ bad(msg); return; } sheet.close(); render(); });
    f.querySelector("[data-x]").addEventListener("click",function(){sheet.close()});
    if(o.onDelete) f.querySelector("[data-del]").addEventListener("click",function(){ if(!o.delAsk){ borrar(o.onDelete); return; } if(confirm(o.delAsk)){ o.onDelete(); sheet.close(); render(); } });
    if(!sheet.open) sheet.showModal(); sheet.scrollTop=0;
    return f;
  }
  /* Borra sin preguntar, pero con «Deshacer» unos segundos. Al deshacer solo vuelve lo que se quitó: lo que haya entrado
     mientras tanto (un pago de Revolut, por ejemplo) se queda. */
  function borrar(fn){
    var KS=["gastos","pos","banks","flows","income"], antes={}; KS.forEach(function(k){ antes[k]=state[k].slice(); });
    fn(); if(sheet.open) sheet.close(); render();
    var fuera=[]; KS.forEach(function(k){ antes[k].forEach(function(x,i){ if(state[k].indexOf(x)<0) fuera.push([k,i,x]); }); });
    if(!fuera.length) return;
    toast("Borrado",function(){ fuera.forEach(function(q){ state[q[0]].splice(q[1],0,q[2]); }); sortGastos(); save(); render(); toast("Recuperado"); });
  }
  function statCell(k,v){ return '<div><span class="k">'+esc(k)+'</span><span class="v">'+v+'</span></div>'; }

  /* ficha de una acción o ETF */
  function openPos(p){
    var b=book(), it=b.items.filter(function(x){return x.type==="pos"&&x.p===p})[0]||{}, qt=it.qt, unit=p.ccy==="EUR"?"€":"$";
    var divs=txDivs().filter(function(t){return t.sym===p.sym}), dv=divs.reduce(function(s,t){return s+(t.disp||0)},0);
    var head='<div class="shead"><span class="lg"></span><div class="info"><span class="name" id="sheetTitle"></span><span class="sub"><span>'+esc(p.sym)+' · '+(p.kind==="etf"?"ETF":"Acción")+(qt&&qt.eu?" · Yahoo":"")+'</span></span></div></div>'+
      '<div class="price-l"><span class="p">'+(it.price!=null?(qt.est?"≈":"")+esc(money(it.price,2)):"—")+'</span>'+(it.dp!=null?'<span class="'+pillCls(it.dp)+'">'+esc(pct(it.dp))+' hoy</span>':'')+'</div>'+
      (qt?'<p class="srcline">Precio de '+esc(qSrc(qt).long)+'.</p>':'');
    var body='<div class="cchart" id="cchart"></div><div class="stats">'+statCell("Valor",esc(money(it.val,2)))+statCell("Peso en la cartera",b.tot>0&&it.val!=null?esc(num(it.val/b.tot*100,1))+" %":"—")+
      statCell("Invertido",it.cost!=null?esc(money(it.cost,2)):"—")+statCell("Ganancia",it.gain!=null?gainSpan(it.gain,it.gp,true):"—")+
      (divs.length?statCell("Dividendos cobrados",esc(money(dv,2))):"")+(divs.length?statCell("Pagos",String(divs.length)):"")+'</div>'+
      (p.cEur>0?'<p class="hintline" style="margin:0">El invertido en euros usa el cambio de cada compra, como Revolut.</p>':'')+
      '<div class="two"><div class="fl"><label for="e-q">Nº de '+(p.kind==="etf"?"participaciones":"acciones")+'</label><div class="field"><input id="e-q" inputmode="decimal" autocomplete="off"></div></div>'+
      '<div class="fl"><label for="e-avg">Precio medio de compra</label><div class="field"><input id="e-avg" inputmode="decimal" autocomplete="off" placeholder="Opcional"><span class="unit">'+unit+'</span></div></div></div>'+
      '<div class="fl"><span>Tipo</span><div class="seg" data-k="'+p.kind+'" role="group" aria-label="Tipo"><button type="button" data-v="stock" aria-pressed="'+(p.kind==="stock")+'">Acción</button><button type="button" data-v="etf" aria-pressed="'+(p.kind==="etf")+'">ETF</button></div></div>';
    var f=openSheet({head:head,body:body,
      onSave:function(f){
        var n=qm2.get(), a=parseNum(f.querySelector("#e-avg").value);
        if(n===null||!isFinite(n)||n<=0) return "Escribe cuántas tienes, por ejemplo 10 o 2,5.";
        if(a!==null&&(!isFinite(a)||a<=0)) return "El precio medio debe ser un número mayor que 0, o déjalo vacío.";
        n=Math.round(n*1e6)/1e6;
        if(n!==p.q||(a||null)!==(p.avg||null)) delete p.cEur;   // cambiado a mano: el coste en € se recalcula con el cambio de hoy
        var dqP=n-p.q; if(Math.abs(dqP)>1e-9) askFlow({c:f.querySelector(".seg[data-k]").dataset.k,est:posEur(p,dqP),add:dqP>0,s:p.sym,what:num(Math.abs(dqP),6)+(p.kind==="etf"?" participaciones de ":" acciones de ")+(p.name||p.sym)});
        p.q=n; if(a) p.avg=a; else delete p.avg; p.kind=f.querySelector(".seg[data-k]").dataset.k; save();
      },
      onDelete:function(){ state.pos=state.pos.filter(function(x){return x!==p}); save(); askFlow({c:p.kind,est:posEur(p,-p.q),add:false,s:p.sym,what:"todas tus "+(p.kind==="etf"?"participaciones":"acciones")+" de "+(p.name||p.sym)}); },
      delAsk:"¿Quitar "+p.sym+" de tu cartera?"});   // después puede preguntar a dónde fue el dinero (askFlow)
    f.querySelector(".lg").replaceWith(logoNode(p,true));
    f.querySelector("#sheetTitle").textContent=p.name||p.sym;
    mountChart(f.querySelector("#cchart"),function(r){return posSeries(p,r)},{key:"pos:"+p.sym,color:p.kind==="etf"?"--c-etf":"--c-stock",title:"Evolución del precio de "+(p.name||p.sym)});
    f.querySelector("#e-q").value=fmtIn(p.q); f.querySelector("#e-avg").value=p.avg?fmtIn(p.avg,p.avg<10?4:2):"";
    var qm2=qtyMoney(f.querySelector("#e-q"),p.kind==="etf"?"Part.":"Acc.",function(){ var x=book().items.filter(function(y){ return y.type==="pos"&&y.p===p; })[0]; return x&&x.price; },6);
  }

  /* añadir: buscador por nombre o símbolo */
  var sugT=0, sugSeq=0, sugList=[], sugIdx=-1, picked=null;
  function openAdd(){
    picked=null; sugList=[]; sugIdx=-1;
    var body='<div class="fl"><label for="p-sym">Busca la acción o el ETF</label><div class="field"><input type="text" id="p-sym" maxlength="40" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="Nombre o símbolo: Apple, NVDA, VUAA…" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="p-sug"></div>'+
        '<ul class="sug" id="p-sug" role="listbox" aria-label="Resultados" hidden></ul><p class="muted" id="p-msg" hidden></p></div>'+
      '<div class="two"><div class="fl"><label for="p-q">Nº de acciones</label><div class="field"><input id="p-q" inputmode="decimal" autocomplete="off" placeholder="10"></div></div>'+
      '<div class="fl"><label for="p-avg">Precio medio</label><div class="field"><input id="p-avg" inputmode="decimal" autocomplete="off" placeholder="Opcional"><span class="unit" id="p-unit">$</span></div></div></div>'+
      '<div class="fl"><span>Tipo</span><div class="seg" data-k="stock" role="group" aria-label="Tipo"><button type="button" data-v="stock" aria-pressed="true">Acción</button><button type="button" data-v="etf" aria-pressed="false">ETF</button></div></div>'+
      (usSrc()?'':'<p class="muted">Sin la clave de Finnhub solo aparecen los ETFs europeos. <button type="button" class="tlink" data-key>Poner la clave</button></p>');
    var f=openSheet({title:"Añadir acción o ETF",body:body,saveLabel:"Añadir",onSave:function(f){
      var sym=(picked&&picked.sym)||"", typed=f.querySelector("#p-sym").value.trim().toUpperCase();
      if(!sym&&(EU_CAT[typed]||EU_CAT[ALIAS[typed]])) sym=EU_CAT[typed]?typed:ALIAS[typed];
      if(!sym) return "Elige la acción o el ETF de la lista de resultados.";
      if(state.pos.some(function(p){return p.sym===sym})) return "Ya tienes "+sym+". Tócala en la lista para cambiar la cantidad.";
      var n=parseNum(f.querySelector("#p-q").value), a=parseNum(f.querySelector("#p-avg").value);
      if(n===null||!isFinite(n)||n<=0) return "Escribe cuántas tienes, por ejemplo 10 o 2,5.";
      if(a!==null&&(!isFinite(a)||a<=0)) return "El precio medio debe ser un número mayor que 0, o déjalo vacío.";
      var p={id:uid(),sym:sym,kind:f.querySelector(".seg[data-k]").dataset.k,q:Math.round(n*1e6)/1e6,name:(picked&&picked.name)||(EU_CAT[sym]&&EU_CAT[sym].n)||"",ccy:nativeCcy(sym)};
      if(a) p.avg=a; state.pos.push(p); delete stocks[sym]; save(); loadStocks();
      askFlow({c:p.kind,est:posEur(p,p.q),add:true,s:sym,what:num(p.q,6)+(p.kind==="etf"?" participaciones de ":" acciones de ")+(p.name||sym)});
      if(openKey!=="spx") togglePanel();
    }});
    var si=f.querySelector("#p-sym"), sk=f.querySelector("[data-key]");
    if(sk) sk.addEventListener("click",function(){ openKeySheet(); });
    si.addEventListener("input",function(){ picked=null; clearTimeout(sugT); var v=si.value; sugT=setTimeout(function(){ searchSym(v); },260); });
    si.addEventListener("keydown",function(ev){
      if($("p-sug").hidden||!sugList.length) return;
      if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ ev.preventDefault(); sugIdx=(sugIdx+(ev.key==="ArrowDown"?1:sugList.length-1))%sugList.length; drawSug(); }
      else if(ev.key==="Enter"&&sugIdx>=0){ ev.preventDefault(); pickSug(sugList[sugIdx]); }
      else if(ev.key==="Escape"){ ev.preventDefault(); hideSug(); }
    });
    setTimeout(function(){ si.focus(); },60);
  }
  function hideSug(){ var ul=$("p-sug"); if(!ul) return; ul.hidden=true; $("p-sym").setAttribute("aria-expanded","false"); sugIdx=-1; }
  function sugMsg(t){ var m=$("p-msg"); if(m){ m.textContent=t; m.hidden=!t; } }
  function drawSug(){
    var ul=$("p-sug"); if(!ul) return; ul.textContent="";
    sugList.forEach(function(s,i){
      var it=document.createElement("li"); it.setAttribute("role","option"); it.id="p-sug-"+i; it.setAttribute("aria-selected",String(i===sugIdx));
      it.innerHTML='<span class="lg"></span><span class="sn"></span><span class="st"></span>';
      it.querySelector(".lg").replaceWith(logoNode({sym:s.sym,kind:s.kind}));
      it.querySelector(".sn").textContent=s.name||s.sym;
      it.querySelector(".st").textContent=s.sym+" · "+(s.kind==="etf"?"ETF":"Acción")+(s.eu?" · Europa, en euros":"")+(s.have?" · ya la tienes":"");
      if(s.have) it.classList.add("have");
      it.addEventListener("pointerdown",function(ev){ ev.preventDefault(); });
      it.addEventListener("click",function(){ pickSug(s); });
      ul.appendChild(it);
    });
    ul.hidden=!sugList.length; $("p-sym").setAttribute("aria-expanded",String(!!sugList.length));
    $("p-sym").setAttribute("aria-activedescendant",sugIdx>=0?"p-sug-"+sugIdx:"");
  }
  function pickSug(s){
    if(!s) return;
    if(s.have){ var p=state.pos.filter(function(x){return x.sym===s.sym})[0]; if(p){ sheet.close(); openPos(p); } return; }
    picked=s; $("p-sym").value=s.name?s.name+" ("+s.sym+")":s.sym; hideSug(); sugMsg("");
    var seg=sheet.querySelector(".seg[data-k]"); seg.querySelector('[data-v="'+s.kind+'"]').click();
    $("p-unit").textContent=EU_CAT[s.sym]?"€":"$"; sheet.querySelector(".err").hidden=true;
    $("p-q").focus();
  }
  function searchSym(v){
    var q=String(v||"").trim(), Q=q.toUpperCase(), seq=++sugSeq;
    if(!q){ sugList=[]; drawSug(); sugMsg(""); return; }
    var have={}; state.pos.forEach(function(p){have[p.sym]=1});
    var eu=Object.keys(EU_CAT).filter(function(k){ var n=EU_CAT[k].n.toUpperCase(); return k.indexOf(Q)===0||ALIAS[Q]===k||(q.length>2&&n.indexOf(Q)>-1); })
      .map(function(k){ return {sym:k,name:EU_CAT[k].n,kind:"etf",eu:true,have:!!have[k]}; });
    function finish(us){
      if(seq!==sugSeq||!$("p-sug")) return;
      var all=eu.concat(us).filter(function(s,i,a){ return a.findIndex(function(x){return x.sym===s.sym})===i; });
      function rank(s){ return s.sym===Q?0:s.sym.indexOf(Q)===0?1:(s.name||"").toUpperCase().indexOf(Q)===0?2:3; }
      all.sort(function(a,b){ return rank(a)-rank(b)||a.sym.length-b.sym.length; });
      sugList=all.slice(0,8); sugIdx=sugList.length?0:-1; drawSug();
      sugMsg(sugList.length?"":!usSrc()?"Sin la clave de Finnhub solo puedo buscar ETFs europeos.":"No encuentro nada con «"+q+"». Prueba con el nombre de la empresa.");
    }
    if(!usSrc()){ finish([]); return; }
    if(usSrc()==="yh"){   // buscador de Yahoo: solo acciones y ETFs que cotizan en EE. UU. (en dólares)
      sugMsg("Buscando…");
      yahooGet("/v1/finance/search?q="+encodeURIComponent(q)+"&quotesCount=12&newsCount=0&listsCount=0").then(function(j){
        finish((j&&Array.isArray(j.quotes)?j.quotes:[]).filter(function(r){ return r&&/^(EQUITY|ETF)$/.test(r.quoteType||"")&&typeof r.symbol==="string"&&/^[A-Z0-9-]{1,10}$/.test(r.symbol)&&/^(NMS|NYQ|NGM|NCM|ASE|PCX|BTS|NAS|NYS|NIM)$/.test(r.exchange||""); })
          .map(function(r){ var sym=r.symbol.replace(/-/g,"."); return {sym:sym,name:nice(r.longname||r.shortname||sym),kind:r.quoteType==="ETF"?"etf":"stock",have:!!have[sym]}; }));
      }).catch(function(){ finish([]); if(seq===sugSeq) sugMsg("No se pudo buscar ahora mismo. Revisa la conexión."); });
      return;
    }
    sugMsg("Buscando…");
    fhGet("/search?q="+encodeURIComponent(q)+"&exchange=US").then(function(j){
      finish((j&&Array.isArray(j.result)?j.result:[]).filter(function(r){ return r&&isSym(r.symbol)&&!/warrant|right|unit|preferred|bond/i.test(r.type||""); })
        .map(function(r){ var s=r.symbol.toUpperCase(); return {sym:s,name:nice(r.description||s),kind:/ETP|ETF|FUND/i.test(r.type||"")||US_ETF.indexOf(s)>-1?"etf":"stock",have:!!have[s]}; }));
    }).catch(function(){ finish([]); if(seq===sugSeq) sugMsg("No se pudo buscar ahora mismo. Revisa la conexión."); });
  }

  /* oro, plata y bitcoin */
  function openCoin(k){
    var a=ASSET[k], b=book(), it=b.items.filter(function(x){return x.key===k})[0]||{}, pu=coinUSD(k), u=pu==null?null:conv(pu,"USD"), c=market&&market.by[a.id], cst=state.cost[k];
    var head='<div class="shead"><span class="mark" style="--c:var('+a.c+')">'+esc(a.sym)+'</span><div class="info"><span class="name" id="sheetTitle">'+esc(a.name)+'</span>'+
      '<span class="sub"><span>'+(a.grams?"Precio por gramo y por onza":"Precio por bitcoin")+'</span></span></div></div>'+
      '<div class="price-l"><span class="p">'+esc(u==null?"—":money(u,a.grams?2:0))+(a.grams?'<span style="font-size:.5em"> /g</span>':'')+'</span>'+
      (c&&typeof c.pct==="number"?'<span class="'+pillCls(c.pct)+'">'+esc(pct(c.pct))+' 24 h</span>':'')+(a.grams&&u!=null?'<span class="muted">'+esc(money(u*OZ,0))+' /oz</span>':'')+'</div>'+
      (c?'<p class="srcline">CoinGecko ('+esc(COIN_SRC[k])+') · '+esc(hm(c.t||market.at))+'</p>':'');
    var body='<div class="cchart" id="cchart"></div>'+(it.val!=null?'<div class="stats">'+statCell("Valor",esc(money(it.val,2)))+statCell("Peso en la cartera",b.tot>0?esc(num(it.val/b.tot*100,1))+" %":"—")+
        statCell("Invertido",it.cost!=null?esc(money(it.cost,2)):"—")+statCell("Ganancia",it.gain!=null?gainSpan(it.gain,it.gp,true):"—")+'</div>':'')+
      '<div class="fl"><label for="c-q">Cantidad ('+a.unitLabel+')</label><div class="field"><input id="c-q" inputmode="decimal" autocomplete="off"><span class="unit">'+a.unit+'</span></div></div>'+
      '<div class="fl"><label for="c-cost">Lo que pagaste en total (opcional)</label><div class="inline"><div class="field"><input id="c-cost" inputmode="decimal" autocomplete="off" placeholder="Para ver la ganancia"></div>'+curSeg(cst?cst.cur:"EUR")+'</div></div>';
    var f=openSheet({head:head,body:body,onSave:function(f){
      var n=qm.get(), co=parseNum(f.querySelector("#c-cost").value);
      if(n===null) n=0; if(!isFinite(n)||n<0) return "Escribe un número igual o mayor que 0, por ejemplo 12,5.";
      if(co!==null&&(!isFinite(co)||co<0)) return "Escribe lo que pagaste, por ejemplo 1.250, o déjalo vacío.";
      var oldQ=state.q[k]||0; state.q[k]=Math.round(n*1e8)/1e8;
      var dq=state.q[k]-oldQ, puF=coinUSD(k); if(Math.abs(dq)>1e-9) askFlow({c:k,est:puF!=null?eur(dq*puF,"USD"):null,add:dq>0,what:num(Math.abs(dq),a.grams?2:8)+" "+a.unit+" de "+a.name.toLowerCase()});
      if(co) state.cost[k]={v:Math.round(co*100)/100,cur:f.querySelector(".seg[data-cur]").dataset.cur}; else delete state.cost[k];
      save(); }});
    f.querySelector("#c-q").value=state.q[k]?fmtIn(state.q[k]):""; f.querySelector("#c-cost").value=cst?fmtIn(cst.v,2):"";
    var qm=qtyMoney(f.querySelector("#c-q"),a.unit,function(){ var pu=coinUSD(k); return pu==null?null:conv(pu,"USD"); },a.grams?2:8);
    mountChart(f.querySelector("#cchart"),function(r){return coinSeries(k,r)},{key:k,color:a.c,title:"Evolución del precio de "+a.name,
      fmt:function(v){return money(v,a.grams?2:(v>=1000?0:2))+(a.grams?" /g":"")}});
  }
  function openBank(bk){
    var isNew=!bk, cur=bk?bk.cur:"EUR";
    var f=openSheet({title:isNew?"Añadir banco o cuenta":bk.name,
      body:
        '<div class="fl"><label for="b-n">Nombre del banco o cuenta</label><div class="field"><input type="text" id="b-n" maxlength="40" autocomplete="off" placeholder="Por ejemplo: Santander, Revolut, hucha"></div></div>'+
        '<div class="fl"><label for="b-q">Saldo</label><div class="inline"><div class="field"><input id="b-q" inputmode="decimal" autocomplete="off" placeholder="0"></div>'+curSeg(cur)+'</div></div>',
      saveLabel:isNew?"Añadir":"Guardar",
      onSave:function(f){
        var name=f.querySelector("#b-n").value.trim().slice(0,40), n=parseNum(f.querySelector("#b-q").value);
        if(!name) return "Ponle un nombre, por ejemplo el del banco.";
        if(n===null) n=0; if(!isFinite(n)||n<0) return "Escribe un número igual o mayor que 0, por ejemplo 2.500.";
        var o=bk||{id:uid()}, before=bk?eur(bk.amount,bk.cur):0; o.name=name; o.amount=Math.round(n*100)/100; o.cur=f.querySelector(".seg[data-cur]").dataset.cur;
        var dB=eur(o.amount,o.cur)-before; if(isFinite(dB)&&Math.abs(dB)>=1) askFlow({c:"fiat",est:dB,what:money(Math.abs(dB),2,"EUR")+(dB>0?" en ":" de ")+name});
        if(isNew) state.banks.push(o);
        save(); },
      onDelete:isNew?null:function(){ state.banks=state.banks.filter(function(x){return x!==bk}); save(); var dD=eur(bk.amount,bk.cur); if(dD>=1) askFlow({c:"fiat",est:-dD,what:money(dD,2,"EUR")+" de "+bk.name}); },
      delAsk:bk?"¿Quitar "+bk.name+" del efectivo?":""});
    f.querySelector("#b-n").value=bk?bk.name:""; f.querySelector("#b-q").value=bk&&bk.amount?fmtIn(bk.amount,2):"";
  }
  function openDep(){
    var f=openSheet({title:"Fianza alquiler",body:'<p class="muted">El depósito del alquiler: cuenta como dinero tuyo, sin ganancia ni pérdida.</p>'+
      '<div class="fl"><label for="d-q">Importe de la fianza</label><div class="field"><input id="d-q" inputmode="decimal" autocomplete="off" placeholder="0"><span class="unit">€</span></div></div>',
      onSave:function(f){ var n=parseNum(f.querySelector("#d-q").value); if(n===null) n=0;
        if(!isFinite(n)||n<0) return "Escribe un número igual o mayor que 0, por ejemplo 1.200.";
        state.q.dep=Math.round(n*100)/100; save(); }});
    f.querySelector("#d-q").value=state.q.dep?fmtIn(state.q.dep,2):"";
  }
  function openKeySheet(){
    var f=openSheet({title:"Clave de Finnhub",saveLabel:"Guardar clave",
      body:'<p class="lead">'+(NATIVE?"Opcional: sin clave, los precios de EE. UU. salen de Yahoo.":"Necesaria para los precios de EE. UU. Es gratuita.")+'</p>'+
        '<ol class="muted" style="padding-left:20px;margin:0;display:flex;flex-direction:column;gap:4px"><li>Regístrate gratis en <a href="https://finnhub.io/register" target="_blank" rel="noopener" style="color:var(--brass);font-weight:600">finnhub.io</a>.</li><li>En el panel (Dashboard) copia tu «API key» y pégala aquí.</li></ol>'+
        '<div class="field"><input type="text" id="k-in" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Pega aquí tu clave" aria-label="Clave de Finnhub"></div>',
      onSaveAsync:function(f){
        var k=f.querySelector("#k-in").value.trim();
        if(!/^[A-Za-z0-9_\-]{10,80}$/.test(k)) return Promise.resolve("Esa clave no parece completa. Cópiala entera desde tu panel de Finnhub.");
        return fhGet("/quote?symbol=AAPL",k).then(function(j){
          if(!(j&&j.c>0)) return "Finnhub no ha devuelto precios con esa clave. Revisa que la has copiado entera.";
          state.fh=k; stkErr=""; stocks={}; metaTried={}; save(); loadStocks(); return null;
        }).catch(function(e){ return e&&e.key?"Finnhub no acepta esta clave. Revisa que la has copiado entera.":"No se pudo comprobar la clave. Revisa la conexión e inténtalo otra vez."; });
      }});
    f.querySelector("#k-in").value=state.fh?state.fh:"";
  }
  
