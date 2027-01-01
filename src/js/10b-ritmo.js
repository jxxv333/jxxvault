  /* ---------- ritmo del mes ----------
     En la tarjeta Gastos: un calendario con lo de cada día y lo que falta por cobrar («Calendario»), o lo gastado acumulado
     frente al mes anterior y al límite, con la previsión de cómo vas a acabar («Ritmo»). Se recuerda (state.gView).
     Y las suscripciones y gastos fijos, con el día en que suelen cobrarse. */
  var calDay=null, ritData=null;
  function porCobrar(x){ return !x.last&&new Date().getDate()-x.day<=10; }   // si hace más de 10 días que tocaba, este mes ya no llega
  function daysIn(m){ var p=m.split("-"); return new Date(+p[0],+p[1],0).getDate(); }
  function cumul(M,m){
    var t=[], n=daysIn(m), i, s=0; for(i=0;i<=n;i++) t[i]=0;
    M.items.forEach(function(it){ t[Math.min(+it.g.d.slice(8),n)]+=it.v; });
    var c=[]; for(i=1;i<=n;i++){ s+=t[i]; c.push(s); }
    return {day:t,cum:c};
  }
  // cómo vas a acabar: lo gastado, los fijos que faltan y, para lo demás, tu ritmo (al principio del mes pesan los 3 anteriores)
  function gForecast(m,M,fixed){
    var n=daysIn(m), dom=diaSabido(m), S=dom<new Date().getDate()?mesHasta(m,dom):M, pend=0, paid=0;   // el ritmo, con los días que se conocen
    fixed.forEach(function(x){ if(x.last) paid+=x.v; else if(porCobrar(x)) pend+=x.v; });
    var hist=0, hn=0;
    [1,2,3].forEach(function(i){ var pm=addMonths(m,-i), D=gMonthData(pm); if(!D.items.length||!mesEntero(pm)) return;
      var fx=0; fixed.forEach(function(x){ fx+=x.v; }); hist+=Math.max(D.out-fx,0)/daysIn(pm); hn++; });
    var variable=Math.max(S.out-paid,0), avg=hn?(variable+7*hist/hn)/(dom+7):dom?variable/dom:0;
    return {pend:pend,end:Math.max(M.out,S.out+pend+avg*(n-dom)),left:n-new Date().getDate(),dia:dom};
  }
  function statRow(k,v,sub,cls){ return '<div class="rst"><span class="k">'+esc(k)+'</span><span><b'+(cls?' class="'+cls+'"':'')+'>'+esc(v)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></div>'; }
  function renderRitmo(M,F,fixed,fc){
    var m=gMonth, isCur=!!fc, n=daysIn(m), dom=isCur?new Date().getDate():n, sab=diaSabido(m), lim=gLimFor(m), pm=addMonths(m,-1), PF=gMonthData(pm), h="";
    if(isCur&&fc.left>0&&M.items.length) h+=statRow("Acabarás en","≈ "+money(fc.end,0),lim?(fc.end>lim?money(fc.end-lim,0)+" por encima del límite":money(lim-fc.end,0)+" por debajo del límite"):"",lim&&fc.end>lim?"down":"");
    var md=sab?mesHasta(m,sab).out/sab:0; if((!isCur||!lim)&&md>0) h+=statRow("Media al día",money(md,md<10?2:0));
    var pv=F?F.p.out:0, dv=F?F.a.out-pv:0, mName=MONTHS[+pm.slice(5)-1];
    if(pv>0&&M.items.length&&!(isCur&&sab<6)) h+=statRow(F.d?"Frente al "+F.d+" de "+mName:"Frente a "+mName,signed(dv,0),pct(dv/pv*100,0).replace(" %","\u00a0%"),dv>0?"down":"up");
    $("gStats").innerHTML=h;
    var ult=M.items.reduce(function(a,it){ return Math.max(a,+it.g.d.slice(8)); },0);
    ritData={m:m,pm:pm,n:n,dom:dom,sab:sab,fin:Math.max(sab,ult),isCur:isCur,lim:lim,M:M,cur:cumul(M,m),prev:PF.items.length&&mesEntero(pm)?cumul(PF,pm):null,fc:fc,pend:isCur?fixed.filter(porCobrar):[]};
    ritPaint();
  }
  function ritPaint(){
    var box=$("gRit"), R=ritData; if(!box||!R) return;
    var short=function(m){ return MONTHS[+m.slice(5)-1].slice(0,3); };
    var cal=state.gView==="cal", pv=R.pend.reduce(function(a,x){ return a+x.v; },0), quiet=R.cur.day.slice(1,R.sab+1).filter(function(v){ return Math.abs(v)<=0.005; }).length;
    var head='<div class="rit-h"><div class="rit-leg">'+(!cal?'<span><i class="k-cur"></i>'+esc(short(R.m))+'</span>'+(R.prev?'<span><i class="k-prev"></i>'+esc(short(R.pm))+'</span>':'')+(R.lim?'<span><i class="k-lim"></i>Límite</span>':''):
        pv>0?'<span>Por cobrar <b>'+esc(money(pv,0))+'</b></span>':quiet?'<span>'+pl(quiet,"día","días")+' sin gastar</span>':'')+'</div>'+
      '<div class="seg" role="group" aria-label="Vista"><button type="button" data-rm="cal" aria-pressed="'+cal+'">Calendario</button><button type="button" data-rm="rit" aria-pressed="'+!cal+'">Ritmo</button></div></div>';
    box.innerHTML=head+'<div class="rit-body"></div>';
    box.querySelectorAll("[data-rm]").forEach(function(b){ b.addEventListener("click",function(){ if(state.gView===b.dataset.rm) return; state.gView=b.dataset.rm; save(); ritPaint(); }); });
    if(cal) ritCal(box.querySelector(".rit-body")); else ritChart(box.querySelector(".rit-body"));
  }
  function niceStep(v){ var p=Math.pow(10,Math.floor(Math.log(v)/Math.LN10)), f=v/p; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p; }
  function ritChart(el){
    var R=ritData, W=Math.max(260,el.clientWidth||320), H=168, L=state.priv?2:40, Rp=4, T=14, B=20;
    var cur=R.cur.cum.slice(0,R.fin), prev=R.prev?R.prev.cum:null, lim=R.lim||0, end=R.fc?R.fc.end:0;
    var mx=Math.max.apply(null,cur.concat(prev||[],[lim,end,1]));
    var step=niceStep(mx/3), top=Math.ceil(mx/step)*step; if(top<mx*1.08) top+=step/2;
    var days=Math.max(R.n,prev?prev.length:0), X=function(i){ return L+(i-1)/(days-1)*(W-L-Rp); }, Y=function(v){ return T+(1-Math.max(v,0)/top)*(H-T-B); };
    var line=function(a){ return a.map(function(v,i){ return (i?"L":"M")+X(i+1).toFixed(1)+" "+Y(v).toFixed(1); }).join(""); };
    var s='<svg class="rit-svg" viewBox="0 0 '+W+' '+H+'" width="100%" height="'+H+'" role="img" aria-label="Gastado acumulado: '+esc(money(cur[cur.length-1]||0,0))+(prev?'; el mes anterior, '+esc(money(prev[prev.length-1],0)):'')+(lim?'; límite '+esc(money(lim,0)):'')+'">';
    for(var v=step;v<=top+0.01;v+=step) s+='<line class="grid" x1="'+L+'" x2="'+W+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'"/>'+(state.priv?'':'<text class="tick" x="0" y="'+(Y(v)+4).toFixed(1)+'">'+esc(money(v,0))+'</text>');
    s+='<line class="base" x1="'+L+'" x2="'+W+'" y1="'+Y(0)+'" y2="'+Y(0)+'"/>';
    [1,8,15,22,days].forEach(function(d){ s+='<text class="tick" x="'+X(d).toFixed(1)+'" y="'+(H-6)+'" text-anchor="'+(d===1?"start":d===days?"end":"middle")+'">'+d+'</text>'; });
    if(lim) s+='<line class="lim" x1="'+L+'" x2="'+W+'" y1="'+Y(lim).toFixed(1)+'" y2="'+Y(lim).toFixed(1)+'"/>';
    if(prev) s+='<path class="prev" d="'+line(prev)+'"/>';
    if(R.fc&&R.fin<R.n&&cur.length) s+='<path class="proj" d="M'+X(R.fin).toFixed(1)+' '+Y(cur[cur.length-1]).toFixed(1)+'L'+X(R.n).toFixed(1)+' '+Y(end).toFixed(1)+'"/>';
    s+='<path class="cur" d="'+line(cur)+'"/>';
    if(cur.length) s+='<circle class="end" cx="'+X(cur.length).toFixed(1)+'" cy="'+Y(cur[cur.length-1]).toFixed(1)+'" r="3.5"/>';
    s+='<line class="cross" x1="0" x2="0" y1="'+T+'" y2="'+Y(0)+'" visibility="hidden"/></svg><div class="rit-tip" hidden></div>';
    el.innerHTML=s;
    var svg=el.querySelector("svg"), tip=el.querySelector(".rit-tip"), cross=svg.querySelector(".cross");
    function show(ev){
      var r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*W, d=Math.min(days,Math.max(1,Math.round((x-L)/(W-L-Rp)*(days-1))+1));
      cross.setAttribute("x1",X(d)); cross.setAttribute("x2",X(d)); cross.setAttribute("visibility","visible");
      var rows=[];
      if(d<=cur.length) rows.push('<span><i class="k-cur"></i><b>'+esc(money(cur[d-1],0))+'</b></span>');
      else if(R.fc&&d<=R.n) rows.push('<span><i class="k-proj"></i><b>≈ '+esc(money(cur[cur.length-1]+(end-cur[cur.length-1])*(d-R.fin)/(R.n-R.fin),0))+'</b></span>');
      if(prev&&d<=prev.length) rows.push('<span><i class="k-prev"></i>'+esc(money(prev[d-1],0))+'</span>');
      tip.innerHTML='<span class="d">Día '+d+'</span>'+rows.join(""); tip.hidden=false;
      var px=X(d)/W*r.width; tip.style.left=Math.max(0,Math.min(r.width-tip.offsetWidth,px-tip.offsetWidth/2))+"px";
    }
    function hide(){ tip.hidden=true; cross.setAttribute("visibility","hidden"); }
    svg.addEventListener("pointerdown",show); svg.addEventListener("pointermove",show);
    svg.addEventListener("pointerleave",hide); svg.addEventListener("pointercancel",hide);
  }
  /* El calendario: en cada día, el logo del comercio (o el icono de la categoría) donde más gastaste, el total y cuántos más hay (+2).
     Los días que vienen, en claro, lo que se suele cobrar. Un día sin gastos en el que entró dinero enseña lo que entró. */
  var INC_IC='<span class="gico inc"><svg aria-hidden="true"><use href="#gi-cash"/></svg></span>';
  function calNum(v){ return v>=1e4?num(v/1000,0)+" mil":num(v,v<1?1:0); }
  function ritCal(el){
    var R=ritData, n=R.n, first=(new Date(+R.m.slice(0,4),+R.m.slice(5)-1,1).getDay()+6)%7, last=R.isCur?R.dom:n, D=[], i;
    for(i=0;i<=n;i++) D[i]={l:[],inc:[],pv:[]};
    R.M.items.forEach(function(it){ D[Math.min(+it.g.d.slice(8),n)].l.push(it); });
    state.income.forEach(function(e){ if(e.d&&e.d.slice(0,7)===R.m) D[Math.min(+e.d.slice(8),n)].inc.push(e); });
    R.pend.forEach(function(x){ D[Math.min(n,x.day>R.sab?x.day:Math.max(x.day,R.dom))].pv.push(x); });   // lo que se retrasa, en hoy; lo de los días que aún no se han traído, en el suyo
    D.forEach(function(o){ o.l.sort(function(a,z){ return z.v-a.v; }); o.pv.sort(function(a,z){ return z.v-a.v; }); o.t=o.l.reduce(function(a,x){ return a+x.v; },0); });
    if(calDay&&calDay.slice(0,7)!==R.m) calDay=null;   // sin día tocado no hay lista: lo del último ya está en el ticket
    var sel=calDay?Math.min(+calDay.slice(8),n):0, h='<div class="cal'+(state.priv?" oc":"")+'" role="group" aria-label="Lo de cada día">'+["L","M","X","J","V","S","D"].map(function(x){ return '<span class="wd" aria-hidden="true">'+x+'</span>'; }).join("");
    for(i=0;i<first;i++) h+='<span></span>';
    for(i=1;i<=n;i++){ var o=D[i], c=o.l.length+o.inc.length+o.pv.length, ic="", v="", cl="", say="nada", ti=0;
      if(o.l.length){ ic=gIco(o.l[0].g,o.l[0].c); v=(o.t<-0.005?"+":"")+calNum(Math.abs(o.t)); if(o.t<-0.005) cl=" up"; say=money(o.t,0); }
      else if(o.inc.length){ o.inc.forEach(function(e){ ti+=conv(e.amount,e.cur)||0; }); ic=INC_IC; v="+"+calNum(ti); cl=" up"; say="entraron "+money(ti,0); }
      else if(o.pv.length){ o.pv.forEach(function(x){ ti+=x.v; }); ic=gIco(o.pv[0].g,o.pv[0].c); v=calNum(ti); cl=" pv"; say="por cobrar "+money(ti,0); }
      h+='<button type="button" class="cd'+cl+(c?" con":"")+(i>last?" fut":"")+(R.isCur&&i===R.dom?" hoy":"")+'" data-d="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="Día '+i+': '+esc(say)+'"'+(i>last&&!c?" disabled":"")+'><span class="dn">'+i+(c>1?'<small>+'+(c-1)+'</small>':'')+'</span>'+ic+'<b>'+(state.priv?"":esc(v))+'</b></button>'; }
    h+='</div><div class="cal-day"></div>';
    el.innerHTML=h;
    function row(ic,nm,sub,am,cls){ return '<li><button type="button"'+(cls?' class="'+cls+'"':'')+'>'+ic+'<span class="n">'+esc(nm)+(sub?' <small>'+esc(sub)+'</small>':'')+'</span><span class="a'+(am.charAt(0)==="+"?" up":"")+'">'+esc(am)+'</span></button></li>'; }
    function day(){
      if(!sel){ el.querySelector(".cal-day").textContent=""; return; }
      var o=D[sel], box=el.querySelector(".cal-day"), go=[], h="", tp=o.pv.reduce(function(a,x){ return a+x.v; },0);
      o.l.forEach(function(it){ h+=row(gIco(it.g,it.c,"sm"),gDesc(it.g),"",(it.v<0?"+":"")+money(Math.abs(it.v),2)); go.push(function(){ openGasto(it.g); }); });
      o.inc.forEach(function(e){ h+=row(INC_IC.replace("inc","inc sm"),e.concept||"Ingreso","","+"+money(conv(e.amount,e.cur),2)); go.push(function(){ openIncome(e); }); });
      o.pv.forEach(function(x){ h+=row(gIco(x.g,x.c,"sm"),x.n,"previsto",money(x.v,2),"pv"); go.push(function(){ openFijo(x); }); });
      box.innerHTML='<div class="cal-dh"><span>'+esc(dayName(R.m+"-"+String(sel).padStart(2,"0")))+'</span>'+(o.l.length||!go.length?'<b>'+esc((o.t<-0.005?"+":"")+money(Math.abs(o.t),2))+'</b>':o.pv.length&&!o.inc.length?'<b>'+esc(money(tp,2))+'</b>':'')+'</div>'+(h?'<ul>'+h+'</ul>':'<p class="muted">Sin gastos.</p>');
      box.querySelectorAll("li button").forEach(function(b,k){ b.addEventListener("click",go[k]); });
    }
    el.querySelectorAll(".cd").forEach(function(b){ b.addEventListener("click",function(){ sel=sel===+b.dataset.d?0:+b.dataset.d; calDay=sel?R.m+"-"+String(sel).padStart(2,"0"):null;   // tocarlo otra vez lo cierra
      el.querySelectorAll(".cd").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b&&!!sel)); }); day(); }); });
    day();
  }
  // «Hoy», «Ayer» o «viernes 12»
  function dayName(d){
    if(d===dayKey(Date.now())) return "Hoy";
    if(d===dayKey(Date.now()-864e5)) return "Ayer";
    var p=d.split("-"), x=new Date(+p[0],+p[1]-1,+p[2]), s=x.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:d.slice(0,7)===gMonth?undefined:"short"});
    return s.charAt(0).toUpperCase()+s.slice(1).replace(",","");
  }
  var ritW=0;
  window.addEventListener("resize",function(){ var el=$("gRit"); if(el&&ritData&&state.tab==="gastos"&&el.clientWidth&&el.clientWidth!==ritW){ ritW=el.clientWidth; ritPaint(); } });

  /* suscripciones y gastos fijos: cuánto suman, qué falta por cobrar y cuándo */
  function fijoDia(x,m){ return m+"-"+String(Math.min(x.day,daysIn(m))).padStart(2,"0"); }
  function enDias(d){ var k=Math.round((dDate(d)-dDate(dayKey(Date.now())))/864e5); return k<=0?"hoy":k===1?"mañana":k<=7?"en "+k+" días":"el "+dShort(d); }
  function may(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function renderFixed(fx){   // dentro de la página «Suscripciones y fijos»
    var isCur=gMonth===ym(), dom=new Date().getDate(), sum=function(l){ return l.reduce(function(s,x){ return s+x.v; },0); }, tot=sum(fx), pend=isCur?fx.filter(porCobrar).sort(function(a,z){ return a.day-z.day; }):[];
    var luego=addMonths(gMonth,1);
    var h=!isCur?"":'<div class="kpis"><div class="kpi"><span class="k">Al mes</span><span class="v">'+esc(money(tot,0))+'</span><span class="hint">'+esc(money(tot*12,0))+' al año</span></div>'+(isCur?'<div class="kpi"><span class="k">Falta por cobrar</span><span class="v">'+(pend.length?esc(money(sum(pend),0)):"Nada")+'</span><span class="hint">'+(pend.length?pl(pend.length,"cobro","cobros"):"este mes")+'</span></div>':'')+'</div>', all=[];
    [["Suscripciones",fx.filter(function(x){ return x.sub; })],["Otros fijos",fx.filter(function(x){ return !x.sub; })]].forEach(function(q,i,dos){ var l=q[1]; if(!l.length) return;
      h+='<div class="fixg"><h2>'+q[0]+'</h2><span>'+esc(money(sum(l),2))+'</span></div>';
      l.sort(function(a,z){ return (a.last?1:0)-(z.last?1:0)||a.day-z.day; });
      h+='<ul class="fix">'+l.map(function(x){ var when, late=false, d=x.day-dom; all.push(x);
        if(x.last){ var nx=isCur?enDias(fijoDia(x,luego)):""; when="Cobrado el "+x.paid+(nx&&nx.indexOf("el ")!==0?", y otra vez "+nx:""); }
        else if(!isCur) when="No llegó ese mes";
        else { late=d<-2&&d>=-10; when=d<-10?"Este mes no ha llegado":late?"Suele llegar el "+x.day+", aún no":may(enDias(fijoDia(x,gMonth))); }
        if(x.antes) when+=". Antes, "+money(x.antes,2);
        return '<li class="'+(x.last?"ok":late?"late":"")+'"><button type="button" class="frow">'+gIco(x.g,x.c)+'<span class="info"><span class="n">'+esc(x.n)+'</span><span class="s">'+esc(when)+'</span></span><span class="a">'+esc(money(x.v,2))+'</span></button></li>'; }).join("")+'</ul>'; });
    $("gFix").innerHTML=h;
    $("gFix").querySelectorAll(".frow").forEach(function(b,i){ b.addEventListener("click",function(){ openFijo(all[i]); }); });
  }
  // ficha de un gasto fijo: lo que cuesta al año, cuándo vuelve y lo que se ha ido cobrando
  function openFijo(x){
    var r=state.gFixR[x.k], l=state.gastos.filter(function(g){ return g.k==="out"&&!gInv(g)&&(gKey(g.desc)||g.desc)===x.k&&(!(r>0)||!MULTI.test(x.k)||Math.abs(gVal(g)-r)<=r*0.25); }).sort(function(a,z){ return a.d<z.d?1:a.d>z.d?-1:0; }), y=addMonths(ym(),-12), ult=l.filter(function(g){ return g.d.slice(0,7)>y; });
    var isCur=gMonth===ym(), prox=isCur?fijoDia(x,porCobrar(x)?gMonth:addMonths(gMonth,1)):"", v12=l.slice(0,12);
    var f=openSheet({head:'<h2 id="sheetTitle"></h2>',
      body:'<div class="gh"><b class="gh-v">'+esc(money(x.v,2))+'</b><span class="gh-s">al mes, '+esc(money(x.v*12,x.v*12<1000?2:0))+' al año</span></div>'+
        '<div class="rstats">'+(prox?statRow("Próximo cobro",may(enDias(prox))):"")+(x.antes?statRow("Ha subido",signed(x.v-x.antes,2),"antes, "+money(x.antes,2),"down"):"")+statRow("Pagado en 12 meses",money(ult.reduce(function(s,g){ return s+gVal(g); },0),2),pl(ult.length,"cobro","cobros"))+'</div>'+
        '<ul class="flist fijo-l">'+v12.map(function(g){ return '<li><button type="button"><span>'+esc(dLabel(g.d,true))+'</span><b>'+esc(money(gVal(g),2))+'</b></button></li>'; }).join("")+'</ul>'+
        '<button type="button" class="tlink" id="fx-no">No es un gasto fijo</button>'});
    f.querySelector("#sheetTitle").textContent=x.n;
    f.querySelectorAll(".fijo-l button").forEach(function(b,i){ b.addEventListener("click",function(){ openGasto(v12[i]); }); });
    f.querySelector("#fx-no").addEventListener("click",function(){ ponFijo(x.k,"no",x.n); });
  }
