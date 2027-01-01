  /* ---------- páginas ----------
     Entran desde la derecha y ocupan toda la pantalla: Efectivo, Presupuestos, Gasto por meses, Suscripciones y fijos, y las tarjetas de
     Análisis en grande. openPg({k, t: título, draw(caja, primera), add: {l, f}, cards: [ids], top: cabecera, fin: al cerrar}). Se repintan con cada render(). Con «cards», las
     tarjetas de la pestaña se traen a la página y al cerrar vuelven a su sitio. «Atrás» las cierra como a cualquier ventana.
     La cabecera es {k: qué es, v: la cifra, s: una línea, c: su color, i: su objeto}. */
  var PG=null, pg=$("pg");
  function openPg(o){
    if(pg.open) pgFuera(); PG=o; $("pgT").textContent=o.t; pg.dataset.k=o.k; var a=$("pgA"); a.hidden=!o.add; if(o.add) a.setAttribute("aria-label",o.add.l);
    $("pgB").textContent=""; PG.sitio=(o.cards||[]).map(function(id){ var c=$(id), h=document.createComment(id), f=c.classList.contains("folded"); c.replaceWith(h); $("pgB").appendChild(c); c.hidden=false; c.classList.remove("folded"); return {c:c,h:h}; });
    if(!pg.open) pg.showModal(); pg.scrollTop=0; pgDraw(true); linesTick();
  }
  function pgDraw(primera){ if(!pg.open||!PG) return; if(PG.top){ var c=$("pgCab")||document.createElement("div"), t=PG.top(); c.id="pgCab"; c.innerHTML=t?'<div class="'+(t.i?'pg-hero"><img class="ob" src="img/'+t.i+'.webp" alt=""><div class="htx">':'pg-fig">')+'<p class="hl">'+esc(t.k)+'</p><div class="big'+(t.c?" "+t.c:"")+'">'+esc(t.v)+'</div><p class="chg">'+(t.h||esc(t.s))+'</p>'+(t.i?'</div>':'')+'</div>':""; if(!c.parentNode) $("pgB").prepend(c); }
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

  /* presupuestos: el sobre se vacía según lo que queda */
  function presu(m){ var M=gMonthData(m), t=0, g=0, l=[];
    gCats().forEach(function(c){ var b=gBudOf(c.k); if(!b) return; var v=M.byC[c.k]||0; t+=b; g+=v; l.push({c:c,b:b,v:v,r:v/b}); });
    return {t:t,g:g,l:l.sort(function(a,z){ return z.r-a.r; }),mal:l.filter(function(x){ return x.v>x.b; })}; }
  function mesTxt(m){ var s=m.slice(0,4)===ym().slice(0,4)?MONTHS[+m.slice(5)-1]:ymLabel(m); return s; }
  function pgPresu(m){ m=m||ym(); openPg({k:"presu",t:"Presupuestos",draw:function(box){
    var P=presu(m), q=P.t-P.g, h='<div class="pg-hero"><span class="spr sobre" aria-hidden="true"></span><div class="htx"><p class="hl"></p><div class="big'+(q<0?' neg':'')+'"></div><p class="chg"></p></div></div>';
    if(P.l.length) h+='<ul class="flist">'+P.l.map(function(x,i){ var o=x.v>x.b;
        return '<li><button type="button" class="frow pr" data-i="'+i+'">'+anillo(x.r,o?"var(--down)":x.c.c,gChip(x.c))+'<span class="info"><span class="n">'+esc(x.c.n)+'</span><span class="s'+(o?' down':'')+'">'+(o?"Te has pasado "+esc(money(x.v-x.b,0)):x.b-x.v<0.5?"Justo en el tope":(m===ym()?"Quedan ":"Sobraron ")+esc(money(x.b-x.v,0)))+'</span></span><span class="a">'+esc(money(x.v,0))+'<small>de '+esc(money(x.b,0))+'</small></span></button></li>'; }).join("")+'</ul>';
    else h+='<p class="lead">Pon un máximo al mes en las categorías que quieras y aquí verás cuánto te queda en cada una.</p>';
    box.innerHTML=h+'<div class="actions"><button type="button" class="btn'+(P.l.length?'':' primary')+'" data-ed>'+(P.l.length?"Cambiar presupuestos":"Poner presupuestos")+'</button></div>';
    box.querySelector(".hl").textContent=P.l.length?(q<0?"Te has pasado":m===ym()?"Te quedan":"Sobraron")+" en "+mesTxt(m):"Al mes";
    bigMoney(box.querySelector(".big"),P.l.length?Math.abs(q):0); if(P.l.length) box.querySelector(".chg").textContent="Llevas "+money(P.g,0)+" de "+money(P.t,0); else box.querySelector(".pg-hero").classList.add("solo");
    cuadro(box.querySelector(".sobre"),state.priv||!P.l.length?3:q<=0?0:Math.max(1,Math.round(q/P.t*4)),5,1);
    box.querySelector("[data-ed]").addEventListener("click",function(){ openBudgets(); });
    box.querySelectorAll("[data-i]").forEach(function(b){ b.addEventListener("click",function(){ openBudgets(P.l[+b.dataset.i].c.k); }); });
  }}); }

  /* gasto por meses: una torre de monedas por mes; tocar un mes enseña en qué se fue */
  var MON={}, mesesFin=null, mesSel=null;
  function monImg(k){ if(!MON[k]){ MON[k]=new Image(); MON[k].src="img/"+k+".webp"; } return MON[k]; }
  function pgMeses(){ mesesFin=null; mesSel=null; openPg({k:"meses",t:"Gasto por meses",draw:drawMeses}); }
  function drawMeses(box,primera){
    var cur=ym(), fin=mesesFin||cur, ms=[], i; for(i=5;i>=0;i--) ms.push(addMonths(fin,-i));
    var D=ms.map(function(x){ return gMonthData(x); }), v=D.map(function(x){ return Math.max(0,x.out); }), mx=Math.max.apply(null,v)||1, u=niceStep(mx/20), sel=mesSel&&ms.indexOf(mesSel)>-1?ms.indexOf(mesSel):5;
    if(!mesSel&&!v[5]) for(sel=5;sel>0&&!v[sel];) sel--;
    var viejo=state.gastos.reduce(function(a,g){ return g.d<a?g.d:a; },"9999").slice(0,7), con=v.filter(function(x,j){ return x>0&&ms[j]<cur&&mesEntero(ms[j]); }), med=con.length?con.reduce(function(a,x){ return a+x; },0)/con.length:0;
    var m=ms[sel], pm=addMonths(m,-1), M=D[sel], F=frente(m), A=F?F.a:M, P=F?F.p:mesHasta(), dif=A.out-P.out, sab=diaSabido(m), falta=m===addMonths(cur,-1)&&sab<daysIn(m)&&M.out>0, nom=function(x){ return MONTHS[+x.slice(5)-1]; };
    box.innerHTML='<div class="pg-fig"><p class="hl"></p><div class="big"></div><p class="chg"></p></div>'+
      '<div class="torres"><canvas aria-hidden="true"></canvas><div class="tms">'+ms.map(function(x,j){ return '<button type="button" data-j="'+j+'" aria-pressed="'+(j===sel)+'" aria-label="'+esc(ymLabel(x))+': '+esc(money(v[j],0))+'"><span>'+esc(nom(x).slice(0,3))+'</span></button>'; }).join("")+'</div></div>'+
      '<div class="tnav"><button type="button" class="iconbtn" data-n="-6" aria-label="Meses anteriores"'+(ms[0]<=viejo?' disabled':'')+'><svg aria-hidden="true"><use href="#i-back"/></svg></button><p class="muted">'+(state.priv?"":"Cada moneda son "+esc(money(u,0)))+'</p><button type="button" class="iconbtn sig" data-n="6" aria-label="Meses siguientes"'+(fin>=cur?' disabled':'')+'><svg aria-hidden="true"><use href="#i-back"/></svg></button></div>'+
      '<h2 class="pgh">'+(M.items.length?"En qué se fue "+esc(nom(m)):"Sin gastos en "+esc(nom(m)))+'</h2><ul class="flist"></ul>'+(anoMeses(m.slice(0,4)).length>2?'<button type="button" class="anob" data-ano><span class="cb">'+cifras(m.slice(0,4))+'</span><span class="tx">Tu año,<br>en un minuto</span></button>':'');
    var an=box.querySelector("[data-ano]"); if(an){ an.querySelectorAll(".cif").forEach(function(e){ cuadro(e,+e.dataset.f,5,2); }); an.setAttribute("aria-label","Tu "+m.slice(0,4)+" en historias"); an.addEventListener("click",function(){ openAno(m.slice(0,4)); }); }
    box.querySelector(".hl").textContent=may(mesTxt(m)); bigMoney(box.querySelector(".big"),M.out);
    box.querySelector(".chg").innerHTML=falta?"de momento: faltan los gastos desde el "+(sab+1):P.out>0&&M.out>0?'<b class="'+(dif>0.5?"down":dif<-0.5?"up":"")+'">'+esc(money(Math.abs(dif),0))+(dif>0?" más":" menos")+'</b> que '+(F.d?"el "+F.d+" de "+esc(nom(pm)):"en "+esc(nom(pm))):med>0?"De media, "+esc(money(med,0))+" al mes":"";
    var cs=Object.keys(M.byC).sort(function(a,z){ return M.byC[z]-M.byC[a]; }), ul=box.querySelector(".flist");
    ul.innerHTML=cs.map(function(c){ var x=gcat(c), d=(A.byC[c]||0)-(P.byC[c]||0); return '<li><button type="button" class="frow" data-c="'+c+'">'+gChip(x)+'<span class="info"><span class="n">'+esc(x.n)+'</span><span class="s">'+(!P.items.length?esc(num(M.byC[c]/M.out*100,0))+" %":!P.byC[c]?"Nada en "+esc(nom(pm)):Math.abs(d)<1?"Igual que en "+esc(nom(pm)):esc(money(Math.abs(d),0))+(d>0?" más":" menos"))+'</span></span><span class="a">'+esc(money(M.byC[c],0))+'</span></button></li>'; }).join("");
    ul.querySelectorAll("[data-c]").forEach(function(b){ b.addEventListener("click",function(){ gMonth=m; gOpenCat=b.dataset.c; gOpenAll=false; pgCierra(); showTab("gastos"); var t=$("gCatCard"); if(t.classList.contains("folded")){ delete state.fold.gCatCard; foldAll(); } window.scrollTo(0,t.getBoundingClientRect().top+window.scrollY-70); }); });
    box.querySelectorAll(".tms [data-j]").forEach(function(b){ b.addEventListener("click",function(){ mesSel=ms[+b.dataset.j]; drawMeses(box); }); });
    box.querySelectorAll(".tnav [data-n]").forEach(function(b){ b.addEventListener("click",function(){ var f=addMonths(fin,+b.dataset.n); mesesFin=f>=cur?null:f; mesSel=null; drawMeses(box,true); }); });
    torres(box.querySelector(".torres canvas"),v,sel,u,med,primera);
  }
  // las monedas se apilan dibujando el mismo dibujo una y otra vez; al entrar, van cayendo
  function torres(cv,v,sel,u,med,cae){
    var a=monImg("mon"), b=monImg("monp"), W=cv.clientWidth, dpr=Math.min(3,window.devicePixelRatio||1); if(!W) return;
    if(!a.naturalWidth||!b.naturalWidth){ var otra=function(){ if(cv.isConnected&&a.naturalWidth&&b.naturalWidth) torres(cv,v,sel,u,med,cae); }; a.addEventListener("load",otra,{once:true}); b.addEventListener("load",otra,{once:true}); return; }
    var N=v.map(function(q){ return q>0?Math.max(1,Math.round(q/u)):0; }), alto=Math.max.apply(null,N.concat([1]));
    var n=v.length, col=W/n, w=Math.min(col*.84,58), h=w*a.naturalHeight/a.naturalWidth, gr=Math.min(w*.17,172/alto), H=Math.max(110,Math.ceil(h+alto*gr+20)), base=H-7;   // tan alto como la torre más alta
    cv.parentNode.style.height=(H+34)+"px"; cv.width=W*dpr; cv.height=H*dpr; var x=cv.getContext("2d"), st=getComputedStyle(cv), t0=performance.now(), T=700;
    function pinta(t){
      var k=cae&&!still()?Math.min(1,(t-t0)/T):1; if(!cv.isConnected) return;
      x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H);
      if(med>0){ var y=base-h/2-med/u*gr; x.strokeStyle=st.getPropertyValue("--muted"); x.globalAlpha=.55; x.setLineDash([3,5]); x.lineCap="round"; x.lineWidth=1.3; x.beginPath(); x.moveTo(2,y); x.lineTo(W-2,y); x.stroke(); x.setLineDash([]); x.globalAlpha=1; }
      N.forEach(function(c,i){ var im=i===sel?a:b, cx=col*(i+.5)-w/2, va=k*(c+3)-i*.25; if(!c) return;
        x.save(); x.translate(col*(i+.5)+2,base-h*.36); x.scale(1,.42); var so=x.createRadialGradient(0,0,w*.3,0,0,w*.66); so.addColorStop(0,"rgba(40,32,14,.34)"); so.addColorStop(1,"rgba(40,32,14,0)"); x.fillStyle=so; x.beginPath(); x.arc(0,0,w*.66,0,7); x.fill(); x.restore();
        for(var j=0;j<c;j++){ var e=Math.min(1,Math.max(0,va-j)); if(e<=0) break; var jit=((j*7+i*3)%5-2)*.35;
          x.globalAlpha=e; x.drawImage(im,cx+jit,base-h-j*gr-(1-e)*22,w,h); } x.globalAlpha=1; });
      if(k<1) requestAnimationFrame(pinta); }
    pinta(performance.now());
  }

  /* suscripciones y fijos: el calendario de taco enseña el próximo cobro */
  function pgFijos(){ openPg({k:"fijos",t:"Suscripciones y fijos",draw:function(box){
    var fx=gFixed(gMonth), cur=gMonth===ym(), tot=fx.reduce(function(s,x){ return s+x.v; },0), p=cur&&fx.length?proximos(fx)[0]:null;
    var h=''; if(p){ var k=enDias(p.d); h='<div class="pg-hero"><span class="taco" aria-hidden="true"><img src="img/taco.webp" alt=""><span class="m">'+esc(MONTHS[+p.d.slice(5,7)-1])+'</span><b>'+(+p.d.slice(8))+'</b><small></small></span><div class="htx"><p class="hl">Próximo cobro, '+esc(k)+'</p><div class="big"></div><p class="chg"></p></div></div>'; }
    else h='<div class="pg-fig"><p class="hl">Fijos de '+esc(mesTxt(gMonth))+'</p><div class="big"></div><p class="chg"></p></div>';
    box.innerHTML=h+'<div id="gFix"></div>';
    if(!fx.length){ box.innerHTML='<p class="lead">Lo que se cobra todos los meses saldrá aquí solo: alquiler, móvil, suscripciones…</p>'; return; }
    if(p) box.querySelector("small").textContent=dDate(p.d).toLocaleDateString("es-ES",{weekday:"long"}); bigMoney(box.querySelector(".big"),p?p.x.v:tot);
    box.querySelector(".chg").textContent=p?p.x.n:money(tot*12,0)+" al año";
    renderFixed(fx);
  }}); }

  /* los cuadros de Análisis: lo que dice cada apartado; al tocarlo, entero */
  var CAB={};   // lo que dice la cabecera de «Tú y el S&P 500» y de «Reparto»
  function renderCuads(b){
    var l=[], g=state.gastos.length>0, m=ym(), pm=addMonths(m,-1), box=$("cuads");
    function q(k,t,img,v,s,go,cl,d){ l.push({k:k,t:t,i:img,v:v,s:s,go:go,cl:cl,d:d}); }
    var V=g?vida(b):null; if(V) q("vida","Sin trabajar","tumbona",state.priv?"•••":enTiempo(V.m),state.priv?"con lo que tienes":V.m>=720?"con lo que tienes":"hasta "+vidaHasta(V.m),pgVida);
    if(g){
      // los primeros días del mes no dicen nada: hasta el 6, lo del mes pasado
      var M=gMonthData(m), F=frente(m), P=F?F.p:mesHasta(), E=gMonthData(pm), d=F?F.a.out-P.out:0, cn=MONTHS[+pm.slice(5)-1], sab=diaSabido(m), pronto=E.out>0&&(sab<6||!(M.out>0));
      q("meses","Gasto por meses","torres",pronto?money(E.out,0):!(P.out>0)?money(M.out,0):Math.abs(d)<P.out*.03?"Igual":d<0?"Bajando":"Subiendo",pronto?"en "+cn+(diaSabido(pm)<daysIn(pm)?", de momento":""):P.out>0?money(Math.abs(d),0)+(d>0?" más":" menos")+" que en "+cn:"Este mes",pgMeses);
      var B=presu(m), mal=B.mal[0]; q("presu","Presupuestos","sobre",!B.l.length?"Sin poner":B.mal.length?pl(B.mal.length,"pasado","pasados"):money(B.t-B.g,0),!B.l.length?"Un tope por categoría":mal?mal.c.n+", "+money(mal.v-mal.b,0)+" de más":"Te quedan este mes",function(){ pgPresu(); },B.mal.length?"down":"");
      // lo ahorrado, del último mes que se conozca entero (o casi)
      var mm=[m,pm,addMonths(pm,-1)].filter(function(x,i){ return monthIncome(x)>0&&(i?mesEntero(x):sab>=20); })[0]||(monthIncome(m)>0?m:pm), inc=monthIncome(mm)||0, oo=gMonthData(mm).out;
      if(inc>0) q("ahorro","Ahorro","hucha",num((inc-oo)/inc*100,0)+" %",money(inc-oo,0)+" en "+MONTHS[+mm.slice(5)-1],function(){ incMonth=mm; showTab("ingresos"); },inc<oo?"down":"");
      var fx=gFixed(m), p=fx.length?proximos(fx)[0]:null; if(p) q("fijos","Fijos","taco",money(fx.reduce(function(s,x){ return s+x.v; },0),0),p.x.n+", "+enDias(p.d),function(){ gMonth=m; pgFijos(); },"",p.d);
    }
    if(b.tot>0){
      if(state.pos.length){ var bn=bench(b), tw=bn?null:twr(), df=bn?bn.actual-bn.spx:0, ult=tw&&tw.length>2?tw[tw.length-1]:null;
        if(bn||ult) q("spx","Tú y el S&P 500","acc",bn?money(Math.abs(df),0):pct(ult.me,1),bn?(df>=0?"Por delante del índice":"Por detrás del índice"):"El índice, "+pct(ult.sp,1),function(){ openPg({k:"spx",t:"Tú y el S&P 500",cards:["cBench"],top:function(){ return CAB.spx; }}); },bn?(df>=0?"up":"down"):cls(ult.me));
        CAB.spx=!(bn||ult)?null:bn?{i:"acc",k:df>=0?"Por delante del índice":"Por detrás del índice",v:money(Math.abs(df),0),s:"Lo que tendrías con el S&P 500: "+money(bn.spx,0),c:df>=0?"up":"down"}:{i:"acc",k:"Tu cartera",v:pct(ult.me,1),s:"El índice, "+pct(ult.sp,1),c:cls(ult.me)}; }
      var by={}, top=null; b.items.forEach(function(it){ if(it.val>0) by[it.cls]=(by[it.cls]||0)+it.val; }); CLASSES.forEach(function(c){ if(by[c.k]>0&&(!top||by[c.k]>by[top.k])) top=c; });
      if(b.items.some(function(it){ return it.val==null; })&&!b.items.some(function(it){ return it.val>0&&it.cls!=="fiat"&&it.cls!=="dep"; })) top=null;   // sin ningún precio, «100 % en efectivo» engaña
      if(top) q("reparto","Reparto","tarta",peso(by[top.k]/b.tot*100),"en "+low1(top.name),function(){ openPg({k:"reparto",t:"Reparto",cards:["cDist","cTarget"],top:function(){ return CAB.rep; }}); });
      CAB.rep=!top?null:{i:"tarta",k:"Lo que más pesa",v:peso(by[top.k]/b.tot*100),s:top.name+", "+money(by[top.k],0)};
    }
    box.hidden=!l.length; var solo=(l.length-(V?1:0))%2?l.length-1:-1;   // si queda uno suelto al final, ocupa la fila entera
    box.innerHTML=l.map(function(o,i){ return '<button type="button" class="cuad'+(o.k==="vida"?" ancho":i===solo?" ancho uno":"")+'" data-q="'+o.k+'"><span class="t">'+esc(o.t)+'</span><span class="im im-'+o.i+'" aria-hidden="true">'+(o.i==="sobre"?'<i class="spr sobre"></i>':o.d?'<span class="taco mini"><img src="img/taco.webp" alt=""><span class="m">'+esc(MONTHS[+o.d.slice(5,7)-1])+'</span><b>'+(+o.d.slice(8))+'</b></span>':'<img src="img/'+o.i+'.webp" alt="">')+'</span><b class="'+(o.cl||"")+'">'+esc(o.v)+'</b><span class="s">'+esc(o.s)+'</span></button>'; }).join("");
    var sb=box.querySelector(".sobre"); if(sb) cuadro(sb,3,5,1);
    box.querySelectorAll(".cuad").forEach(function(c,i){ c.addEventListener("click",function(){ l[i].go(); }); });
  }
