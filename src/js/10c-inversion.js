
  /* ---------- Inversión ----------
     En Mi mes es una fila: lo que vale, lo que ganas y lo metido en el mes. Al tocarla se abre su página (abreFila) con tres vistas del
     mismo dinero, por tipo (acciones, ETFs, oro, plata, bitcoin):
     «Total»: lo que vale, lo que costó y la ganancia. «2026»: lo metido y lo sacado cada mes. «Diciembre»: a dónde ha ido lo del mes.
     Metido y sacado no se restan: sacar dinero de una inversión es dinero que vuelve. El efectivo es ahorro: cuenta en el mes, no en el total. */
  var IV_CLS=["stock","etf","gold","silver","btc"], ivOpen=null, ivAll=false;   // ivOpen: tipo desplegado
  function ivTotal(){   // por tipo: valor, lo pagado y la ganancia de lo que tiene precio de compra
    var by={}, S={val:0,cost:0,gain:0,falta:[],hay:false};
    book().items.forEach(function(it){ if(IV_CLS.indexOf(it.cls)<0) return; var x=by[it.cls]=by[it.cls]||{c:it.cls,val:null,cost:null,gain:null,part:false,key:it.type==="pos"?"spx":it.key}; S.hay=true;
      if(it.val!=null) x.val=(x.val||0)+it.val; if(it.cost!=null&&it.gain!=null){ x.cost=(x.cost||0)+it.cost; x.gain=(x.gain||0)+it.gain; if(it.part<1) x.part=true; } else if(it.val==null) x.sp=true; else x.part=true; });
    S.l=Object.keys(by).map(function(k){ return by[k]; }).sort(function(a,z){ return (z.val||0)-(a.val||0); });
    S.l.forEach(function(x){ S.val+=x.val||0; if(x.cost!=null){ S.cost+=x.cost; S.gain+=x.gain; } if(x.part) S.falta.push(low1(FCL[x.c].name)); });
    return S;
  }
  function yLista(l){ return l.length<2?l.join(""):l.slice(0,-1).join(", ")+" y "+l[l.length-1]; }
  // abre un activo en Cartera, desplegado
  function verActivo(k){ showTab("cartera"); if(k==="spx"){ if(openKey!=="spx") togglePanel(); } else if(METALS.indexOf(k)>-1){ if(!metOpen[k]) toggleMet(k); } else if(k==="btc"){ openCoin(k); return; }
    var li=$("a-"+k); if(li) window.scrollBy(0,li.getBoundingClientRect().top-90); }
  function ivRow(c,v,sub,w,d){ return '<button type="button" class="gc" data-iv="'+c+'"'+(d.exp==null?'':' aria-expanded="'+d.exp+'"')+'>'+fChip(c)+'<span class="n">'+esc(FCL[c].name)+'</span><span class="p">'+v+'</span>'+
    '<span class="x">'+sub+'</span>'+(w==null?'':'<span class="trk"><i style="width:'+w.toFixed(1)+'%;background:var('+FCL[c].c+')"></i></span>')+'</button>'; }
  function renderFlows(fl,S){
    var has=ivTotal(), cur=gMonth===ym(), v=has.hay?has.val:S.in;
    $("iTot").className="hv"+(v?"":" dim"); $("iTot").textContent=money(v||0,0);
    $("iSub").innerHTML='<span>'+esc(S.in>0?(cur?"Este mes has metido ":"En "+MONTHS[+gMonth.slice(5)-1]+" metiste ")+money(S.in,0):cur?"Este mes, nada de momento":"Nada en "+MONTHS[+gMonth.slice(5)-1])+'</span>'+(has.cost>0?gainSpan(has.gain,has.gain/has.cost*100,true,true):"");
    ivPinta(fl,S,has); if(pg.contains($("iBody"))) pgDraw();
  }
  function ivPinta(fl,S,has){
    var box=$("iBody"), m=gMonth, vw=state.iv, y=m.slice(0,4), mn=MONTHS[+m.slice(5)-1];
    function cab(k,v,h){ DICE.iSec={t:{i:"acc",k:k,v:money(v||0,0),h:h||""}}; }   // la cabecera de la página
    var lab={todo:"Total",ano:y,mes:mn.charAt(0).toUpperCase()+mn.slice(1)};
    $("iSeg").querySelectorAll("button").forEach(function(b){ b.textContent=lab[b.dataset.v]; b.setAttribute("aria-pressed",String(b.dataset.v===vw)); });
    $("iGoal").textContent=state.iGoal>0?"Objetivo":"Poner un objetivo al mes"; $("iGoal").hidden=vw!=="mes";
    if(vw==="todo"){ cab("Lo que vale hoy",has.val,has.cost>0?'<b class="'+cls(has.gain)+'">'+esc(signed(has.gain,0))+'</b> sobre los '+esc(money(has.cost,0))+' que pagaste':"");
      if(!has.hay){ box.innerHTML='<p class="muted">Cuando añadas en Cartera acciones, ETFs, bitcoin, oro o plata, verás aquí lo que vale todo y lo que ganas.</p>'; return; }
      box.innerHTML='<div class="gcats">'+has.l.map(function(x){ var g=x.gain!=null&&x.cost>0?x.gain/x.cost*100:null;
          return ivRow(x.c,x.val==null?"—":esc(money(x.val,0))+(g!=null?' <small class="'+cls(g)+'">'+esc(pct(g,1))+'</small>':''),
            x.cost!=null?"Pagaste "+esc(money(x.cost,0))+(has.val>0&&x.val?", "+esc(peso(x.val/has.val*100))+" del total":""):x.sp&&!x.part?"Sin precio ahora":"Falta lo que pagaste",has.val>0?(x.val||0)/has.l[0].val*100:0,{}); }).join("")+'</div>'+
        (has.falta.length&&has.cost>0?'<p class="muted">Falta lo que pagaste por parte de '+esc(yLista(has.falta))+': la ganancia no lo cuenta.</p>':'');
      box.querySelectorAll("[data-iv]").forEach(function(b){ var x=has.l.filter(function(z){ return z.c===b.dataset.iv; })[0]; b.addEventListener("click",function(){ verActivo(x.key); }); });
      return; }
    if(vw==="ano"){ ivAno(box,cab,y); return; }
    // el mes: por tipo, y al tocar uno, sus movimientos
    var ks=Object.keys(S.by).sort(function(a,z){ return S.by[z].in-S.by[a].in||S.by[z].out-S.by[a].out; }), mx=Math.max.apply(null,ks.map(function(k){ return S.by[k].in; }).concat([1])), h="";
    var prev=[1,2,3].map(function(i){ return sumFlows(monthFlows(addMonths(m,-i))).in; }), med=prev.reduce(function(s,v){ return s+v; },0)/3, og=conv(state.iGoal,"EUR"), qda=has.l.map(function(x){ return x.c; }).filter(function(c){ return !S.by[c]; });
    if(og>0){ var ya=S.in>=og-0.5; h+='<div class="igoal"><span class="trk"><i style="width:'+Math.min(100,S.in/og*100).toFixed(1)+'%"></i></span><span><b>'+esc(money(S.in,0))+'</b> de '+esc(money(og,0))+'</span><span>'+(ya?"Objetivo cumplido":"Faltan "+esc(money(og-S.in,0)))+'</span></div>'; }
    var sal=ks.filter(function(k){ return S.by[k].out>0; }), nt=[];
    if(sal.length) nt.push((m===ym()?"Has sacado ":"Sacaste ")+money(S.out,0)+" de "+yLista(sal.map(function(k){ return low1(FCL[k].name); }))+".");
    if(!(og>0)&&prev.filter(function(v){ return v>0; }).length>1) nt.push("Sueles meter "+money(med,0)+" al mes.");
    cab("Metido en "+mn,S.in,esc(nt.join(" ")));
    h+=ks.length?'<div class="gcats">'+ks.map(function(k){ var b=S.by[k], n=b.fl.reduce(function(s,x){ return s+(x.gs?x.gs.length:1); },0), op=ivOpen===k, l=b.fl;
      return '<div class="gcw">'+ivRow(k,b.in>0?esc(money(b.in,0)):'<small>sacado</small> '+esc(money(b.out,0)),pl(n,"movimiento","movimientos")+(b.in>0&&b.out>0?", sacado "+esc(money(b.out,0)):""),b.in/mx*100,{exp:op})+
        (op?'<ul class="gcl">'+l.slice(0,ivAll?l.length:6).map(function(x,i){ return '<li><button type="button" data-fi="'+i+'"><span class="info"><span class="n"></span><span class="s">'+esc(x.gs&&x.gs.length>1?String(x.gs.length)+" movimientos":dShort(x.d))+'</span></span><span class="a">'+esc((x.v<0?"−":"+")+money(Math.abs(x.v),2))+'</span></button></li>'; }).join("")+
          (!ivAll&&l.length>6?'<li><button type="button" class="more" data-more>Ver los '+l.length+' movimientos</button></li>':'')+'</ul>':'')+'</div>'; }).join("")+'</div>'
      :'<p class="muted">'+(m===ym()?"Aún no has metido nada este mes.":"No metiste nada ese mes.")+'</p>';
    if(ks.length&&qda.length) h+='<p class="muted">Nada en '+esc(yLista(qda.map(function(c){ return low1(FCL[c].name); })))+'.</p>';
    box.innerHTML=h;
    box.querySelectorAll(".gcw").forEach(function(w){ var k=w.querySelector(".gc").dataset.iv, l=S.by[k].fl;
      w.querySelector(".gc").addEventListener("click",function(){ ivOpen=ivOpen===k?null:k; ivAll=false; renderFlows(fl,S); foldAll(); });
      var mb=w.querySelector("[data-more]"); if(mb) mb.addEventListener("click",function(){ ivAll=true; renderFlows(fl,S); });
      w.querySelectorAll("[data-fi]").forEach(function(b){ var x=l[+b.dataset.fi]; b.querySelector(".n").textContent=x.n||FCL[x.c].name; b.addEventListener("click",function(){ openFlow(x); }); }); });
  }
  // el año, mes a mes: hacia arriba lo metido y hacia abajo lo sacado; tocar un mes lo abre
  function ivAno(box,cab,y){
    var act=ym(), ms=[], tot={in:0,out:0,by:{}}, i;
    for(i=1;i<=12;i++){ var mm=y+"-"+String(i).padStart(2,"0"), s=mm>act?null:sumFlows(monthFlows(mm)); ms.push({m:mm,s:s}); if(!s) continue; tot.in+=s.in; tot.out+=s.out;
      Object.keys(s.by).forEach(function(k){ var b=tot.by[k]=tot.by[k]||{in:0,out:0}; b.in+=s.by[k].in; b.out+=s.by[k].out; }); }
    cab("Metido en "+y,tot.in);
    if(!(tot.in>0||tot.out>0)){ box.innerHTML='<p class="muted">Nada apuntado en '+y+'.</p>'; return; }
    var up=Math.max.apply(null,ms.map(function(x){ return x.s?x.s.in:0; })), dn=Math.max.apply(null,ms.map(function(x){ return x.s?x.s.out:0; })), T=up+dn, H=112, hu=Math.round(H*up/T), hd=dn>0?Math.max(6,H-hu):0;
    var con=ms.filter(function(x){ return x.s&&(x.s.in>0||x.s.out>0); }), pri=ms.indexOf(con[0]), n=ms.filter(function(x,j){ return x.s&&j>=pri; }).length;
    cab("Metido en "+y,tot.in,"De media, "+esc(money(tot.in/n,0))+" al mes"+(tot.out>0?". Has sacado "+esc(money(tot.out,0)):""));
    box.innerHTML=(tot.out>0?'<div class="keyrow"><span><i style="background:var(--save)"></i>Metido</span><span><i style="background:var(--free)"></i>Sacado</span></div>':'')+
      '<div class="iyear" style="--hu:'+hu+'px;--hd:'+hd+'px">'+ms.map(function(x){ var nm=MONTHS[+x.m.slice(5)-1], s=x.s;
        return '<button type="button" data-ym="'+x.m+'"'+(s?'':' disabled')+(x.m===gMonth?' aria-current="true"':'')+' aria-label="'+esc(nm+(s?": metido "+money(s.in,0)+(s.out>0?", sacado "+money(s.out,0):""):""))+'"><span class="u"><i style="height:'+(s&&s.in>0?Math.max(2,s.in/up*hu).toFixed(1):0)+'px"></i></span><span class="d"><i style="height:'+(s&&s.out>0?Math.max(2,s.out/dn*hd).toFixed(1):0)+'px"></i></span><small>'+nm.charAt(0).toUpperCase()+'</small></button>'; }).join("")+'</div>'+
      '<div class="gcats">'+Object.keys(tot.by).sort(function(a,z){ return tot.by[z].in-tot.by[a].in||tot.by[z].out-tot.by[a].out; }).map(function(k,j,l){ var b=tot.by[k];
        return '<div class="gc st">'+fChip(k)+'<span class="n">'+esc(FCL[k].name)+'</span><span class="p">'+(b.in>0?esc(money(b.in,0)):'<small>sacado</small> '+esc(money(b.out,0)))+'</span>'+(b.in>0&&b.out>0?'<span class="x">Sacado '+esc(money(b.out,0))+'</span>':'')+
          '<span class="trk"><i style="width:'+(b.in/Math.max(1,tot.by[l[0]].in)*100).toFixed(1)+'%;background:var('+FCL[k].c+')"></i></span></div>'; }).join("")+'</div>';
    box.querySelectorAll("[data-ym]").forEach(function(b){ b.addEventListener("click",function(){ gMonth=b.dataset.ym; state.iv="mes"; ivOpen=null; save(); renderGastos(); }); });
  }
  $("iSeg").querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){ if(state.iv===b.dataset.v) return; state.iv=b.dataset.v; ivOpen=null; save(); renderGastos(); }); });
  $("iGoal").addEventListener("click",function(){
    var med=[1,2,3].reduce(function(s,i){ return s+sumFlows(monthFlows(addMonths(ym(),-i))).in/3; },0);
    var f=openSheet({title:"Objetivo de inversión",saveLabel:"Guardar",
      body:'<div class="fl"><label for="ig-v">Cuánto quieres meter cada mes</label><div class="field"><input id="ig-v" inputmode="decimal" autocomplete="off" placeholder="200"><span class="unit">€</span></div>'+
        (med>0?'<span class="hint2">En los 3 últimos meses has metido '+esc(money(med,0))+' de media.</span>':'')+'</div>'+(state.iGoal>0?'<button type="button" class="tlink" id="ig-del">Quitar el objetivo</button>':''),
      onSave:function(fm){ var v=parseNum(fm.querySelector("#ig-v").value); if(v===null||!isFinite(v)||v<=0) return "Escribe el importe, por ejemplo 200."; state.iGoal=Math.round(v*100)/100; save(); }});
    if(state.iGoal>0){ f.querySelector("#ig-v").value=fmtIn(state.iGoal,2); f.querySelector("#ig-del").addEventListener("click",function(){ state.iGoal=0; save(); sheet.close(); render(); }); }
    setTimeout(function(){ f.querySelector("#ig-v").focus(); },60);
  });
