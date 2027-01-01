  /* ---------- páginas ----------
     Entran desde la derecha y ocupan toda la pantalla: Efectivo, Presupuestos, Gasto por meses, Recurrentes, y las tarjetas de
     Análisis en grande. openPg({k, t: título, draw(caja, primera), add: {l, f}, cards: [ids], top: cabecera, fin: al cerrar}). Se repintan con cada render(). Con «cards», las
     tarjetas de la pestaña se traen a la página y al cerrar vuelven a su sitio. «Atrás» las cierra como a cualquier ventana.
     La cabecera es {k: qué es, v: la cifra, s: una línea, c: su color}. */
  var PG=null, pg=$("pg");
  function openPg(o){
    if(pg.open) pgFuera(); PG=o; $("pgT").textContent=o.t; pg.dataset.k=o.k; var a=$("pgA"); a.hidden=!o.add; if(o.add) a.setAttribute("aria-label",o.add.l);
    $("pgB").textContent=""; PG.sitio=(o.cards||[]).map(function(id){ var c=$(id), h=document.createComment(id), f=c.classList.contains("folded"); c.replaceWith(h); $("pgB").appendChild(c); c.hidden=false; c.classList.remove("folded"); return {c:c,h:h}; });
    if(!pg.open) pg.showModal(); pg.scrollTop=0; pgDraw(true); linesTick();
  }
  function pgDraw(primera){ if(!pg.open||!PG) return; if(PG.top){ var c=$("pgCab")||document.createElement("div"), t=PG.top(); c.id="pgCab"; c.innerHTML=t?'<div class="pg-fig"><p class="hl">'+esc(t.k)+'</p><div class="big'+(t.c?" "+t.c:"")+'">'+esc(t.v)+'</div><p class="chg">'+(t.h||esc(t.s))+'</p></div>':""; if(!c.parentNode) $("pgB").prepend(c); }
    if(PG.draw) PG.draw($("pgB"),!!primera); }
  function pgFuera(){ var o=PG; if(o&&o.sitio) o.sitio.forEach(function(s){ s.h.replaceWith(s.c); }); PG=null; if(o&&o.fin) o.fin(); }
  function pgCierra(){ if(!pg.open) return; pgFuera(); pg.close(); }   // lo de la pestaña vuelve a su sitio ya, sin esperar al «close»

  /* Filas: una sección que se ve en una línea (su título, lo que dice y una flecha) y se abre entera en su página. Así van las de Análisis
     e «Inversión», en Mi mes. DICE[id]={f: lo que dice la fila, c: su color, t: la cabecera de la página} */
  var DICE={};
  function fila(c,hd){   // cada sección con data-fila, desde foldAll()
    var d=DICE[c.id], b=hd.querySelector(":scope>.fold"), v=hd.querySelector(":scope>.fv");
    if(!b){ b=document.createElement("button"); b.type="button"; b.className="fold"; b.innerHTML='<svg aria-hidden="true"><use href="#i-chev"/></svg>'; hd.appendChild(b); }
    b.setAttribute("aria-label","Ver "+hd.querySelector("h2").textContent);
    if(!v&&d){ v=document.createElement("span"); hd.insertBefore(v,b); } if(v){ v.className="fv"+(d&&d.c?" "+d.c:""); v.textContent=d?d.f:""; }
  }
  function abreFila(id){ var c=$(id), inv=id==="iSec";
    openPg({k:"fila",t:c.querySelector("h2").textContent,cards:id==="cHist"?["cHist","cmpCard"]:[id],top:function(){ return DICE[id]&&DICE[id].t; },add:inv?{l:"Apuntar una inversión",f:function(){ openApuntar("inv"); }}:null,fin:inv?function(){ setTimeout(renderGastos); }:null}); }
  var deFuera=false;   // tocar algo de una página que la cierra devuelve la sección a su sitio antes de que el toque llegue aquí: no es un toque en la fila
  document.addEventListener("click",function(e){ deFuera=!pg.contains(e.target); },true);
  document.addEventListener("click",function(e){ var c=deFuera&&e.target.closest&&e.target.closest(".secs>.card[data-fila]"); if(c) abreFila(c.id); });
  pg.addEventListener("close",function(){ if(pg.open) return; if(PG) pgFuera(); $("pgB").textContent=""; linesTick(); toastCasa(); renderAnalisis(); });
  $("pgX").addEventListener("click",pgCierra);
  $("pgA").addEventListener("click",function(){ if(PG&&PG.add) PG.add.f(); });
  sheet.addEventListener("close",function(){ document.querySelectorAll(".tj.out").forEach(function(x){ x.classList.remove("out"); }); });

  // anillo con el icono dentro: cuánto llevas de un presupuesto
  function anillo(p,c,ico){ var L=2*Math.PI*20, v=Math.max(0,Math.min(1,p));
    return '<span class="ani"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="20" class="f"/>'+(v>0?'<circle cx="23" cy="23" r="20" stroke="'+c+'" stroke-dasharray="'+(v*L).toFixed(1)+' '+L.toFixed(1)+'" transform="rotate(-90 23 23)"/>':'')+'</svg>'+ico+'</span>'; }

  /* presupuestos: lo gastado sobre el total, con la marca de por dónde va el mes */
  function presu(m){ var M=gMonthData(m), t=0, g=0, l=[];
    gCats().forEach(function(c){ var b=gBudOf(c.k); if(!b) return; var v=M.byC[c.k]||0; t+=b; g+=v; l.push({c:c,b:b,v:v,r:v/b}); });
    return {t:t,g:g,l:l.sort(function(a,z){ return z.r-a.r; }),mal:l.filter(function(x){ return x.v>x.b; })}; }
  function mesTxt(m){ var s=m.slice(0,4)===ym().slice(0,4)?MONTHS[+m.slice(5)-1]:ymLabel(m); return s; }
  function pgPresu(m){ m=m||ym(); openPg({k:"presu",t:"Presupuestos",draw:function(box){
    var P=presu(m), q=P.t-P.g, h='<div class="pg-fig"><p class="hl"></p><div class="big'+(q<0?' neg':'')+'"></div><p class="chg"></p></div>'+(P.l.length?'<div class="balw" aria-hidden="true">'+(state.priv?gxBala(0,null):gxBala(P.g/P.t,m===ym()?new Date().getDate()/daysIn(m):null,limColor(P.g/P.t)))+(m===ym()?'<small style="left:'+(new Date().getDate()/daysIn(m)*100).toFixed(1)+'%">hoy</small>':'')+'</div>':'');
    if(P.l.length) h+='<ul class="flist">'+P.l.map(function(x,i){ var o=x.v>x.b;
        return '<li><button type="button" class="frow pr" data-i="'+i+'">'+anillo(x.r,o?"var(--down)":x.c.c,gChip(x.c))+'<span class="info"><span class="n">'+esc(x.c.n)+'</span><span class="s'+(o?' down':'')+'">'+(o?"Te has pasado "+esc(money(x.v-x.b,0)):x.b-x.v<0.5?"Justo en el tope":(m===ym()?"Quedan ":"Sobraron ")+esc(money(x.b-x.v,0)))+'</span></span><span class="a">'+esc(money(x.v,0))+'<small>de '+esc(money(x.b,0))+'</small></span></button></li>'; }).join("")+'</ul>';
    else h+='<p class="lead">Pon un máximo al mes en las categorías que quieras y aquí verás cuánto te queda en cada una.</p>';
    box.innerHTML=h+'<div class="actions"><button type="button" class="btn'+(P.l.length?'':' primary')+'" data-ed>'+(P.l.length?"Cambiar presupuestos":"Poner presupuestos")+'</button></div>';
    box.querySelector(".hl").textContent=P.l.length?(q<0?"Te has pasado":m===ym()?"Te quedan":"Sobraron")+" en "+mesTxt(m):"Al mes";
    bigMoney(box.querySelector(".big"),P.l.length?Math.abs(q):0); if(P.l.length) box.querySelector(".chg").textContent="Llevas "+money(P.g,0)+" de "+money(P.t,0);
    box.querySelector("[data-ed]").addEventListener("click",function(){ openBudgets(); });
    box.querySelectorAll("[data-i]").forEach(function(b){ b.addEventListener("click",function(){ openBudgets(P.l[+b.dataset.i].c.k); }); });
  }}); }

  /* gasto por meses: una columna por mes, con su escala y la media; tocar un mes enseña en qué se fue */
  var mesesFin=null, mesSel=null;
  function pgMeses(){ mesesFin=null; mesSel=null; openPg({k:"meses",t:"Gasto por meses",draw:drawMeses}); }
  function drawMeses(box,primera){
    var cur=ym(), fin=mesesFin||cur, ms=[], i; for(i=5;i>=0;i--) ms.push(addMonths(fin,-i));
    var D=ms.map(function(x){ return gMonthData(x); }), v=D.map(function(x){ return Math.max(0,x.out); }), mx=Math.max.apply(null,v.concat([1])), sel=mesSel&&ms.indexOf(mesSel)>-1?ms.indexOf(mesSel):5;
    var viejo=state.gastos.reduce(function(a,g){ return g.d<a?g.d:a; },"9999").slice(0,7), con=v.filter(function(x,j){ return x>0&&ms[j]<cur&&mesEntero(ms[j]); }), med=con.length?con.reduce(function(a,x){ return a+x; },0)/con.length:0;
    var m=ms[sel], pm=addMonths(m,-1), M=D[sel], F=frente(m), A=F?F.a:M, P=F?F.p:mesHasta(), dif=A.out-P.out, sab=diaSabido(m), falta=m===addMonths(cur,-1)&&sab<daysIn(m)&&M.out>0, nom=function(x){ return MONTHS[+x.slice(5)-1]; };
    box.innerHTML='<div class="pg-fig"><p class="hl"></p><div class="big"></div><p class="chg"></p></div>'+
      columnas(ms.map(function(x,j){ return {v:v[j],l:nom(x).slice(0,3),t:ymLabel(x)+": "+money(v[j],0)}; }),sel,med,primera)+
      '<div class="tnav"><button type="button" class="iconbtn" data-n="-6" aria-label="Meses anteriores"'+(ms[0]<=viejo?' disabled':'')+'><svg aria-hidden="true"><use href="#i-back"/></svg></button><p class="muted">'+esc(ms[0].slice(0,4)===fin.slice(0,4)?fin.slice(0,4):ms[0].slice(0,4)+" y "+fin.slice(0,4))+'</p><button type="button" class="iconbtn sig" data-n="6" aria-label="Meses siguientes"'+(fin>=cur?' disabled':'')+'><svg aria-hidden="true"><use href="#i-back"/></svg></button></div>'+
      '<h2 class="pgh">'+(M.items.length?"En qué se fue "+esc(nom(m)):"Sin gastos en "+esc(nom(m)))+'</h2><ul class="flist"></ul>'+(anoMeses(m.slice(0,4)).length>2?'<button type="button" class="anob" data-ano><span class="cb">'+cifras(m.slice(0,4))+'</span><span class="tx">Tu año,<br>en un minuto</span></button>':'');
    var an=box.querySelector("[data-ano]"); if(an){ an.setAttribute("aria-label","Tu "+m.slice(0,4)+" en historias"); an.addEventListener("click",function(){ openAno(m.slice(0,4)); }); }
    box.querySelector(".hl").textContent=may(mesTxt(m)); bigMoney(box.querySelector(".big"),M.out);
    box.querySelector(".chg").innerHTML=falta?"de momento: faltan los gastos desde el "+(sab+1):P.out>0&&M.out>0?'<b class="'+(dif>0.5?"down":dif<-0.5?"up":"")+'">'+esc(money(Math.abs(dif),0))+(dif>0?" más":" menos")+'</b> que '+(F.d?"el "+F.d+" de "+esc(nom(pm)):"en "+esc(nom(pm))):med>0?"De media, "+esc(money(med,0))+" al mes":"";
    var cs=Object.keys(M.byC).sort(function(a,z){ return M.byC[z]-M.byC[a]; }), ul=box.querySelector(".flist");
    ul.innerHTML=cs.map(function(c){ var x=gcat(c), d=(A.byC[c]||0)-(P.byC[c]||0); return '<li><button type="button" class="frow" data-c="'+c+'">'+gChip(x)+'<span class="info"><span class="n">'+esc(x.n)+'</span><span class="s">'+(!P.items.length?esc(num(M.byC[c]/M.out*100,0))+" %":!P.byC[c]?"Nada en "+esc(nom(pm)):Math.abs(d)<1?"Igual que en "+esc(nom(pm)):esc(money(Math.abs(d),0))+(d>0?" más":" menos"))+'</span></span><span class="a">'+esc(money(M.byC[c],0))+'</span></button></li>'; }).join("");
    ul.querySelectorAll("[data-c]").forEach(function(b){ b.addEventListener("click",function(){ gMonth=m; gOpenCat=b.dataset.c; gOpenAll=false; pgCierra(); showTab("gastos"); var t=$("gCatCard"); if(t.classList.contains("folded")){ delete state.fold.gCatCard; foldAll(); } window.scrollTo(0,t.getBoundingClientRect().top+window.scrollY-70); }); });
    box.querySelectorAll(".tms [data-j]").forEach(function(b){ b.addEventListener("click",function(){ mesSel=ms[+b.dataset.j]; drawMeses(box); }); });
    box.querySelectorAll(".tnav [data-n]").forEach(function(b){ b.addEventListener("click",function(){ var f=addMonths(fin,+b.dataset.n); mesesFin=f>=cur?null:f; mesSel=null; drawMeses(box,true); }); });
  }
  // columnas con su escala: l=[{v: valor, l: lo que pone debajo, t: lo que se lee}]
  function columnas(l,sel,med,cae){
    var mx=Math.max.apply(null,l.map(function(x){ return x.v; }).concat([1])), st=niceStep(mx/3), top=Math.ceil(mx/st-1e-9)*st, e=[], i; for(i=0;i<=top+.01;i+=st) e.push(i);
    return '<div class="cols">'+(state.priv?'':'<div class="ey" aria-hidden="true"><em>'+esc(money(top,0))+'</em>'+e.map(function(y){ return '<span style="bottom:'+(y/top*100).toFixed(1)+'%">'+esc(y?money(y,0):"0")+'</span>'; }).join("")+'</div>')+
      '<div class="pl">'+e.map(function(y){ return '<s style="bottom:'+(y/top*100).toFixed(1)+'%"></s>'; }).join("")+
      '<div class="tms'+(cae&&!still()?" cae":"")+'">'+l.map(function(x,j){ return '<button type="button" data-j="'+j+'" aria-pressed="'+(j===sel)+'" aria-label="'+esc(x.t)+'"><i style="height:calc((100% - 34px)*'+(x.v>0?Math.max(.008,x.v/top):0).toFixed(4)+')"></i><span>'+esc(x.l)+'</span></button>'; }).join("")+'</div>'+
      (med>0?'<u style="bottom:'+(med/top*100).toFixed(1)+'%"><small>media</small></u>':'')+'</div></div>';
  }

  /* Los cuadros de Análisis: lo que dice cada apartado, con su gráfico; al tocarlo, entero. Siempre de este mes. Se ordenan manteniendo
     pulsado uno y arrastrándolo (state.sOrder.cuads). */
  var CAB={};   // lo que dice la cabecera de «Tú y el S&P 500» y de «Reparto»
  function renderCuads(b){
    var l=[], g=state.gastos.length>0, m=ym(), mn=MONTHS[+m.slice(5)-1], n=daysIn(m), hoy=new Date().getDate(), box=$("cuads"), oc=state.priv, V=g?vida(b):null, i;
    if(box.classList.contains("reordering")) return;
    function q(k,t,v,s,gx,go,cl){ l.push({k:k,t:t,v:v,s:s,g:gx,go:go,cl:cl}); }
    if(V) q("vida","Autonomía",oc?"•••":enTiempo(V.m),oc?"sin trabajar, con lo que tienes":V.m>=720?"sin trabajar, con lo que tienes":"sin trabajar, hasta "+vidaHasta(V.m),gxPista(oc?0:V.m),pgVida);
    if(g){
      var M=gMonthData(m), ms=[], sab=diaSabido(m); for(i=5;i>=0;i--) ms.push(addMonths(m,-i));
      var v6=ms.map(function(x){ return Math.max(0,gMonthData(x).out); }), con=v6.filter(function(x,j){ return j<5&&x>0&&mesEntero(ms[j]); });
      q("meses","Gasto por meses",money(M.out,0),"en "+mn+(sab<hoy&&M.out>0&&sab>0?", hasta el "+sab:""),gxBarras(v6,5,con.length>1?con.reduce(function(a,x){ return a+x; },0)/con.length:0,ms.map(function(x){ return MONTHS[+x.slice(5)-1].charAt(0).toUpperCase(); })),pgMeses);
      var B=presu(m), mal=B.mal[0];
      q("presu","Presupuestos",!B.l.length?"Sin poner":mal?pl(B.mal.length,"pasado","pasados"):money(B.t-B.g,0),!B.l.length?"Un tope por categoría":mal?mal.c.n+", "+money(mal.v-mal.b,0)+" de más":"te quedan en "+mn,
        B.l.length?gxFilas(B.l.slice(0,3).map(function(x){ return {c:x.c,r:oc?0:x.r}; })):gxBala(0,hoy/n),function(){ pgPresu(); },mal?"down":"");
      var inc=monthIncome(m)||0, aho=inc-M.out;
      if(state.income.length) q("ahorro","Ahorro",inc>0?num(aho/inc*100,0)+" %":"—",inc>0?money(aho,0)+" en "+mn:"sin ingresos en "+mn,gxMedia(oc||!(inc>0)?0:aho/inc),function(){ incMonth=m; showTab("ingresos"); },inc>0&&aho<0?"down":"");
      var fx=gFixed(m), p=fx.length?proximos(fx)[0]:null;
      if(p) q("fijos","Recurrentes",money(recMes(fx),0),may(enDias(p.d))+", "+p.x.n,gxMes(n,hoy,fx.map(function(x){ return {d:Math.min(n,x.last?x.paid:x.day),v:oc?1:x.v,ya:x.last}; })),function(){ gMonth=m; pgFijos(); });
    }
    if(b.tot>0){
      if(state.pos.length){ var bn=bench(b), tw=twr(), df=bn?bn.actual-bn.spx:0, ult=tw&&tw.length>2?tw[tw.length-1]:null, mxb=bn?Math.max(bn.actual,bn.spx,1):1;
        if(bn||ult) q("spx","Tú y el S&P 500",bn?money(Math.abs(df),0):pct(ult.me,1),bn?(df>=0?"por delante del índice":"por detrás del índice"):"el índice, "+pct(ult.sp,1),
          ult?gxLineas([tw.map(function(x){ return x.me; }),tw.map(function(x){ return x.sp; })],["var(--acc)","var(--g1)"]):'<span class="gx gxd"><span>Tú<i style="width:'+(bn.actual/mxb*100).toFixed(1)+'%"></i></span><span>S&P<i style="width:'+(bn.spx/mxb*100).toFixed(1)+'%"></i></span></span>',
          function(){ openPg({k:"spx",t:"Tú y el S&P 500",cards:["cBench"],top:function(){ return CAB.spx; }}); },bn?(df>=0?"up":"down"):cls(ult.me));
        CAB.spx=!(bn||ult)?null:bn?{k:df>=0?"Por delante del índice":"Por detrás del índice",v:money(Math.abs(df),0),s:"Lo que tendrías con el S&P 500: "+money(bn.spx,0),c:df>=0?"up":"down"}:{k:"Tu cartera",v:pct(ult.me,1),s:"El índice, "+pct(ult.sp,1),c:cls(ult.me)}; }
      var by={}, cs; b.items.forEach(function(it){ if(it.val>0) by[it.cls]=(by[it.cls]||0)+it.val; }); cs=CLASSES.filter(function(c){ return by[c.k]>0; }).sort(function(a,z){ return by[z.k]-by[a.k]; });
      if(b.items.some(function(it){ return it.val==null; })&&!b.items.some(function(it){ return it.val>0&&it.cls!=="fiat"&&it.cls!=="dep"; })) cs=[];   // sin ningún precio, «100 % en efectivo» engaña
      if(cs.length) q("reparto","Reparto",peso(by[cs[0].k]/b.tot*100),"en "+low1(cs[0].name),gxMapa(cs.map(function(c){ return {v:by[c.k],c:"var("+c.c+")"}; }),2.3),function(){ openPg({k:"reparto",t:"Reparto",cards:["cDist","cTarget"],top:function(){ return CAB.rep; }}); });
      CAB.rep=!cs.length?null:{k:"Lo que más pesa",v:peso(by[cs[0].k]/b.tot*100),s:cs[0].name+", "+money(by[cs[0].k],0)};
    }
    var o=secOrder("cuads"); l.sort(function(a,z){ return o.indexOf(a.k)-o.indexOf(z.k); });
    var ch=l.filter(function(x){ return x.k!=="vida"; }), solo=ch.length%2?ch[ch.length-1].k:"";   // si queda uno suelto al final, ocupa la fila entera
    box.hidden=!l.length;
    box.innerHTML=l.map(function(x){ return '<button type="button" class="cuad'+(x.k==="vida"?" ancho":x.k===solo?" ancho uno":"")+'" data-q="'+x.k+'"><span class="t">'+esc(x.t)+'</span><b class="'+(x.cl||"")+'">'+esc(x.v)+'</b><span class="s">'+esc(x.s)+'</span><span class="im" aria-hidden="true">'+x.g+'</span></button>'; }).join("");
    box.querySelectorAll(".cuad").forEach(function(c,j){ c.addEventListener("click",function(){ l[j].go(); }); });
    wireReorder(box,{sel:".cuad",grid:true,onStart:function(){ box.querySelectorAll(".uno").forEach(function(c){ c.classList.remove("ancho"); c.classList.remove("uno"); }); },key:function(el){ return el.dataset.q; },onOrder:function(ks){ state.sOrder.cuads=ks; save(); renderAnalisis(); }});
  }
