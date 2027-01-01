  /* ---------- ritmo del mes ----------
     En la tarjeta Gastos: lo gastado acumulado día a día, frente al límite y al mes que se elija (o a la media), con la previsión de cómo
     vas a acabar. «Todos los meses, día a día» los abre en su página (pgDias). El calendario está en Movimientos (10k-movimientos.js).
     Lo que se repite está en 10i-recurrentes.js. */
  var ritData=null, ritVs="";   // ritVs: el mes con el que se compara ("med", la media de los seis últimos; "", el anterior)
  function porCobrar(x){ return x.toca&&!x.last&&new Date().getDate()-x.day<=10; }   // si hace más de 10 días que tocaba, este mes ya no llega
  function daysIn(m){ var p=m.split("-"); return new Date(+p[0],+p[1],0).getDate(); }
  function cumul(M,m){
    var t=[], n=daysIn(m), i, s=0; for(i=0;i<=n;i++) t[i]=0;
    M.items.forEach(function(it){ t[Math.min(+it.g.d.slice(8),n)]+=it.v; });
    var c=[]; for(i=1;i<=n;i++){ s+=t[i]; c.push(s); }
    return {day:t,cum:c};
  }
  // cómo vas a acabar: lo gastado, los fijos que faltan y, para lo demás, tu ritmo (al principio del mes pesan los 3 anteriores)
  function gForecast(m,M,fixed){
    var n=daysIn(m), dom=diaSabido(m), S=dom<new Date().getDate()?mesHasta(m,dom):M, pend=0, paid=0; fixed=fixed.filter(function(x){ return x.toca; });   // el ritmo, con los días que se conocen
    fixed.forEach(function(x){ if(x.last) paid+=x.v; else if(porCobrar(x)) pend+=x.v; });
    var hist=0, hn=0;
    [1,2,3].forEach(function(i){ var pm=addMonths(m,-i), D=gMonthData(pm); if(!D.items.length||!mesEntero(pm)) return;
      var fx=0; fixed.forEach(function(x){ fx+=x.v; }); hist+=Math.max(D.out-fx,0)/daysIn(pm); hn++; });
    var variable=Math.max(S.out-paid,0), avg=hn?(variable+7*hist/hn)/(dom+7):dom?variable/dom:0;
    return {pend:pend,end:Math.max(M.out,S.out+pend+avg*(n-dom)),left:n-new Date().getDate(),dia:dom};
  }
  function statRow(k,v,sub,cls){ return '<div class="rst"><span class="k">'+esc(k)+'</span><span><b'+(cls?' class="'+cls+'"':'')+'>'+esc(v)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></div>'; }
  // con qué meses se puede comparar: los acabados que se conocen enteros, del más nuevo al más viejo
  function ritMeses(m){ var l=[], i, k, c=ym(); for(i=1;i<=14&&l.length<12;i++){ k=addMonths(c,-i); if(k!==m&&mesEntero(k)&&delMes(k).length) l.push(k); } return l; }
  function mCorto(m){ return MONTHS[+m.slice(5)-1].slice(0,3)+(mDif(ym(),m)>11||m.slice(0,4)!==ym().slice(0,4)&&mDif(ym(),m)>5?" "+m.slice(2,4):""); }
  function renderRitmo(M,F,fixed,fc){
    var m=gMonth, isCur=!!fc, n=daysIn(m), dom=isCur?new Date().getDate():n, sab=diaSabido(m), ult=M.items.reduce(function(a,it){ return Math.max(a,+it.g.d.slice(8)); },0), l=ritMeses(m), pm=addMonths(m,-1);
    var vs=ritVs==="med"&&l.length>1?"med":l.indexOf(ritVs)>-1?ritVs:l.indexOf(pm)>-1?pm:l[0]||"", prev=null;
    if(vs==="med"){ prev=[]; var cs=l.slice(0,6).map(function(k){ return cumul(gMonthData(k),k).cum; }); for(var i=0;i<31;i++) prev.push(cs.reduce(function(s,c){ return s+c[Math.min(i,c.length-1)]; },0)/cs.length); }
    else if(vs) prev=cumul(gMonthData(vs),vs).cum;
    ritData={m:m,vs:vs,l:l,n:n,dom:dom,sab:sab,fin:Math.max(sab,ult),isCur:isCur,lim:gLimFor(m),M:M,cur:cumul(M,m),prev:prev,fc:fc};
    ritPaint();
  }
  function ritPaint(){
    var box=$("gRit"), R=ritData; if(!box||!R) return;
    var M=R.M, h="", nom=R.vs==="med"?"media":R.vs?mCorto(R.vs):"", lim=R.lim, fc=R.fc, sab=R.sab;
    box.innerHTML='<div class="rit-leg"><span><i class="k-cur"></i>'+esc(may(mCorto(R.m)))+'</span>'+(nom?'<span><i class="k-prev"></i>'+esc(may(nom))+'</span>':'')+(lim?'<span><i class="k-lim"></i>Límite</span>':'')+'</div><div class="rit-body"></div>'+
      (R.l.length>1?'<div class="chips rit-vs" role="group" aria-label="Comparar con">'+R.l.concat("med").map(function(k){ return '<button type="button" data-vs="'+k+'" aria-pressed="'+(k===R.vs)+'">'+(k==="med"?"Media":esc(may(mCorto(k))))+'</button>'; }).join("")+'</div>':'');
    ritChart(box.querySelector(".rit-body"));
    box.querySelectorAll("[data-vs]").forEach(function(b){ b.addEventListener("click",function(){ var x=b.parentNode.scrollLeft; ritVs=b.dataset.vs; toque(); renderRitmo(M,null,null,fc); $("gRit").querySelector(".rit-vs").scrollLeft=x; }); });
    // debajo: cómo acabarás y cuánto llevas de más o de menos que ese mes, con los mismos días
    if(R.isCur&&fc.left>0&&M.items.length) h+=statRow("Acabarás en","≈ "+money(fc.end,0),lim?(fc.end>lim?money(fc.end-lim,0)+" por encima del límite":money(lim-fc.end,0)+" por debajo del límite"):"",lim&&fc.end>lim?"down":"");
    var md=sab?mesHasta(R.m,sab).out/sab:0; if((!R.isCur||!lim)&&md>0) h+=statRow("Media al día",money(md,md<10?2:0));
    if(R.prev&&sab&&M.items.length&&!(R.isCur&&sab<6)){ var nd=R.vs==="med"?31:R.prev.length, par=sab<R.n&&sab<nd, pv=R.prev[(par?sab:nd)-1], dv=mesHasta(R.m,sab).out-pv, mn=R.vs==="med"?"la media":MONTHS[+R.vs.slice(5)-1];
      if(pv>0&&Math.abs(dv)>=.5) h+=statRow(R.vs==="med"?"Frente a la media":par?"Frente al "+sab+" de "+mn:"Frente a "+mn,signed(dv,0),pct(dv/pv*100,0).replace(" %","\u00a0%"),dv>0?"down":"up"); }
    $("gStats").innerHTML=h;
  }
  function niceStep(v){ var p=Math.pow(10,Math.floor(Math.log(v)/Math.LN10)), f=v/p; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p; }
  function ritChart(el){
    var R=ritData, W=Math.max(260,el.clientWidth||320), H=168, L=state.priv?2:40, Rp=4, T=14, B=20;
    var cur=R.cur.cum.slice(0,R.fin), prev=R.prev?R.prev.slice(0,R.vs==="med"?R.n:31):null, lim=R.lim||0, end=R.fc?R.fc.end:0;
    var mx=Math.max.apply(null,cur.concat(prev||[],[lim,end,1]));
    var step=niceStep(mx/3), top=Math.ceil(mx/step)*step; if(top<mx*1.08) top+=step/2;
    var days=Math.max(R.n,prev?prev.length:0), X=function(i){ return L+(i-1)/(days-1)*(W-L-Rp); }, Y=function(v){ return T+(1-Math.max(v,0)/top)*(H-T-B); };
    var line=function(a){ return a.map(function(v,i){ return (i?"L":"M")+X(i+1).toFixed(1)+" "+Y(v).toFixed(1); }).join(""); };
    var s='<svg class="rit-svg" viewBox="0 0 '+W+' '+H+'" width="100%" height="'+H+'" role="img" aria-label="Gastado acumulado: '+esc(money(cur[cur.length-1]||0,0))+(prev?'; con lo que se compara, '+esc(money(prev[prev.length-1],0)):'')+(lim?'; límite '+esc(money(lim,0)):'')+'">';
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
  // «Hoy», «Ayer» o «viernes 12»
  function dayName(d,m){
    if(d===dayKey(Date.now())) return "Hoy";
    if(d===dayKey(Date.now()-864e5)) return "Ayer";
    var p=d.split("-"), x=new Date(+p[0],+p[1]-1,+p[2]), s=x.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:d.slice(0,7)===(m||gMonth)?undefined:"short"});
    return s.charAt(0).toUpperCase()+s.slice(1).replace(",","");
  }
  var ritW=0;
  window.addEventListener("resize",function(){ var el=$("gRit"); if(el&&ritData&&state.tab==="gastos"&&el.clientWidth&&el.clientWidth!==ritW){ ritW=el.clientWidth; ritPaint(); } });

  /* Todos los meses, día a día: una barra por día, con la misma escala en todos y sin los recibos (el alquiler taparía lo demás); tocar uno lo abre en Mi mes */
  function pgDias(){ openPg({k:"dias",t:"Día a día",draw:function(box){
    var cur=ym(), l=[], i, k, mx=1; for(i=0;i<36&&l.length<12;i++){ k=addMonths(cur,-i); if(delMes(k).length){ var M=gMonthData(k), c=cumul(M,k).day; if(M.items.length){ var v=rachaDias(k); l.push({m:k,M:M,d:c,v:v}); mx=Math.max.apply(null,v.concat(mx)); } } }
    box.innerHTML='<p class="muted mdi">Cada barra es un día, sin contar recibos ni suscripciones.</p>'+l.map(function(x){ var n=daysIn(x.m), sab=diaSabido(x.m), q=0, top=1, h="", j; for(j=1;j<=n;j++){ if(j<=sab&&x.d[j]<=.005) q++; if(x.v[j]>x.v[top]) top=j; }
      for(j=1;j<=31;j++) h+='<i class="'+(j>n?"x":j>sab&&!(x.v[j]>0)?"f":j===top?"on":"")+'" style="height:'+(x.v[j]>0?Math.max(6,x.v[j]/mx*100).toFixed(0):3)+'%"></i>';
      return '<button type="button" class="mdia" data-m="'+x.m+'"><span class="r"><b>'+esc(may(mesTxt(x.m)))+'</b><b>'+esc(money(x.M.out,0))+'</b></span><span class="bs" aria-hidden="true">'+h+'</span><span class="r s"><span>'+(q?pl(q,"día","días")+" sin gastar":pl(x.M.items.length,"gasto","gastos"))+'</span><span>'+(x.v[top]>0?"El que más, el "+top+(state.priv?"":": "+esc(money(x.v[top],0))):"")+'</span></span></button>'; }).join("");
    box.querySelectorAll("[data-m]").forEach(function(b){ b.addEventListener("click",function(){ pgCierra(); gMonth=b.dataset.m; if(state.tab!=="gastos") showTab("gastos"); else{ renderGastos(); foldAll(); } window.scrollTo(0,0); }); });
  }}); }
  $("gDias").addEventListener("click",pgDias);

  /* los días de lo que se repite */
  function fijoDia(x,m){ return m+"-"+String(Math.min(x.day,daysIn(m))).padStart(2,"0"); }
  function enDias(d){ var k=Math.round((dDate(d)-dDate(dayKey(Date.now())))/864e5); return k<=0?"hoy":k===1?"mañana":k<=7?"en "+k+" días":"el "+dShort(d); }
  function may(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
