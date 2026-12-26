  /* ---------- ritmo del mes ----------
     En la tarjeta Gastos: lo gastado acumulado día a día frente al mes anterior y al límite, con la previsión de cómo vas a
     acabar («Ritmo»), o un calendario con lo de cada día («Días»). Y los gastos fijos con el día en que suelen cobrarse. */
  var ritMode="rit", calDay=null, ritData=null;
  function daysIn(m){ var p=m.split("-"); return new Date(+p[0],+p[1],0).getDate(); }
  function cumul(M,m){
    var t=[], n=daysIn(m), i, s=0; for(i=0;i<=n;i++) t[i]=0;
    M.items.forEach(function(it){ t[Math.min(+it.g.d.slice(8),n)]+=it.v; });
    var c=[]; for(i=1;i<=n;i++){ s+=t[i]; c.push(s); }
    return {day:t,cum:c};
  }
  // cómo vas a acabar: lo gastado, los fijos que faltan y, para lo demás, tu ritmo (al principio del mes pesan los 3 anteriores)
  function gForecast(m,M,fixed){
    var n=daysIn(m), dom=new Date().getDate(), pend=0, paid=0;
    fixed.forEach(function(x){ if(x.last) paid+=x.v; else pend+=x.v; });
    var hist=0, hn=0;
    [1,2,3].forEach(function(i){ var pm=addMonths(m,-i), D=gMonthData(pm); if(!D.items.length) return;
      var fx=0; fixed.forEach(function(x){ fx+=x.v; }); hist+=Math.max(D.out-fx,0)/daysIn(pm); hn++; });
    var variable=Math.max(M.out-paid,0), avg=hn?(variable+7*hist/hn)/(dom+7):variable/dom;
    return {pend:pend,end:M.out+pend+avg*(n-dom),left:n-dom};
  }
  function statTile(k,v,sub,cls){ return '<div class="rst"><span class="k">'+esc(k)+'</span><b'+(cls?' class="'+cls+'"':'')+'>'+esc(v)+'</b><small>'+esc(sub||"")+'</small></div>'; }
  function renderRitmo(M,P){
    var m=gMonth, isCur=m===ym(), n=daysIn(m), dom=isCur?new Date().getDate():n, lim=gLimFor(m), pm=addMonths(m,-1), PF=gMonthData(pm);
    var fixed=gFixed(m), fc=isCur?gForecast(m,M,fixed):null, h="";
    // tres cifras
    if(isCur){
      if(lim){ var free=lim-M.out-fc.pend, dl=n-dom+1;
        h+=statTile("Puedes gastar al día",money(Math.max(free,0)/dl,Math.max(free,0)/dl<10?2:0),free<0?"los fijos ya pasan del límite":pl(dl,"día","días")+(fc.pend>0?" · sin los fijos":""),free<0?"down":""); }
      else h+=statTile("Media al día",money(M.out/dom,M.out/dom<10?2:0),"este mes");
      h+=statTile("A fin de mes","≈ "+money(fc.end,0),lim?(fc.end>lim?money(fc.end-lim,0)+" por encima":"dentro del límite"):"a este ritmo",lim&&fc.end>lim?"down":"");
    } else {
      h+=statTile("Media al día",money(M.out/n,M.out/n<10?2:0),"en "+MONTHS[+m.slice(5)-1]);
      h+=lim?statTile(M.out>lim?"Por encima":"Te sobró",money(Math.abs(lim-M.out),0),"del límite",M.out>lim?"down":"up"):statTile("Total",money(M.out,0),pl(M.items.length,"gasto","gastos"));
    }
    var pv=P.out, mName=MONTHS[+pm.slice(5)-1];
    h+=pv>0?statTile("Frente a "+mName,signed(M.out-pv,0),(isCur?"al día "+dom+" · ":"")+pct((M.out-pv)/pv*100,0).replace(" %","\u00a0%"),M.out>pv?"down":"up"):statTile("Frente a "+mName,"—","sin datos");
    $("gStats").innerHTML=h;
    ritData={m:m,pm:pm,n:n,dom:dom,isCur:isCur,lim:lim,M:M,cur:cumul(M,m),prev:PF.items.length?cumul(PF,pm):null,fc:fc};
    ritPaint();
  }
  function ritPaint(){
    var box=$("gRit"), R=ritData; if(!box||!R) return;
    var short=function(m){ return MONTHS[+m.slice(5)-1].slice(0,3); };
    var quiet=R.cur.day.slice(1,(R.isCur?R.dom:R.n)+1).filter(function(v){ return v<=0.005; }).length;
    var head='<div class="rit-h"><div class="rit-leg">'+(ritMode==="rit"?'<span><i class="k-cur"></i>'+esc(short(R.m))+'</span>'+(R.prev?'<span><i class="k-prev"></i>'+esc(short(R.pm))+'</span>':''):quiet?'<span>'+pl(quiet,"día","días")+' sin gastar</span>':'')+'</div>'+
      '<div class="seg" role="group" aria-label="Vista"><button type="button" data-rm="rit" aria-pressed="'+(ritMode==="rit")+'">Ritmo</button><button type="button" data-rm="cal" aria-pressed="'+(ritMode==="cal")+'">Días</button></div></div>';
    box.innerHTML=head+'<div class="rit-body"></div>';
    box.querySelectorAll("[data-rm]").forEach(function(b){ b.addEventListener("click",function(){ ritMode=b.dataset.rm; ritPaint(); }); });
    if(ritMode==="rit") ritChart(box.querySelector(".rit-body")); else ritCal(box.querySelector(".rit-body"));
  }
  function niceStep(v){ var p=Math.pow(10,Math.floor(Math.log(v)/Math.LN10)), f=v/p; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p; }
  function ritChart(el){
    var R=ritData, W=Math.max(260,el.clientWidth||320), H=168, L=state.priv?2:40, Rp=4, T=14, B=20;
    var cur=R.cur.cum.slice(0,R.isCur?R.dom:R.n), prev=R.prev?R.prev.cum:null, lim=R.lim||0, end=R.fc?R.fc.end:0;
    var mx=Math.max.apply(null,cur.concat(prev||[],[lim,end,1]));
    var step=niceStep(mx/3), top=Math.ceil(mx/step)*step; if(top<mx*1.08) top+=step/2;
    var days=Math.max(R.n,prev?prev.length:0), X=function(i){ return L+(i-1)/(days-1)*(W-L-Rp); }, Y=function(v){ return T+(1-Math.max(v,0)/top)*(H-T-B); };
    var line=function(a){ return a.map(function(v,i){ return (i?"L":"M")+X(i+1).toFixed(1)+" "+Y(v).toFixed(1); }).join(""); };
    var s='<svg class="rit-svg" viewBox="0 0 '+W+' '+H+'" width="100%" height="'+H+'" role="img" aria-label="Gastado acumulado: '+esc(money(cur[cur.length-1]||0,0))+(prev?'; el mes anterior, '+esc(money(prev[prev.length-1],0)):'')+(lim?'; límite '+esc(money(lim,0)):'')+'">';
    for(var v=step;v<=top+0.01;v+=step) s+='<line class="grid" x1="'+L+'" x2="'+W+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'"/>'+(state.priv?'':'<text class="tick" x="0" y="'+(Y(v)+4).toFixed(1)+'">'+esc(money(v,0))+'</text>');
    s+='<line class="base" x1="'+L+'" x2="'+W+'" y1="'+Y(0)+'" y2="'+Y(0)+'"/>';
    [1,8,15,22,days].forEach(function(d){ s+='<text class="tick" x="'+X(d).toFixed(1)+'" y="'+(H-6)+'" text-anchor="'+(d===1?"start":d===days?"end":"middle")+'">'+d+'</text>'; });
    if(cur.length>1) s+='<path class="area" d="'+line(cur)+'L'+X(cur.length).toFixed(1)+' '+Y(0)+'L'+X(1)+' '+Y(0)+'Z"/>';
    if(lim) s+='<line class="lim" x1="'+L+'" x2="'+W+'" y1="'+Y(lim).toFixed(1)+'" y2="'+Y(lim).toFixed(1)+'"/><text class="limt" x="'+W+'" y="'+(Y(lim)-4).toFixed(1)+'" text-anchor="end">'+(state.priv?'Límite':'Límite '+esc(money(lim,0)))+'</text>';
    if(prev) s+='<path class="prev" d="'+line(prev)+'"/>';
    if(R.fc&&R.dom<R.n&&cur.length) s+='<path class="proj" d="M'+X(R.dom).toFixed(1)+' '+Y(cur[cur.length-1]).toFixed(1)+'L'+X(R.n).toFixed(1)+' '+Y(end).toFixed(1)+'"/>';
    s+='<path class="cur" d="'+line(cur)+'"/>';
    if(cur.length) s+='<circle class="end" cx="'+X(cur.length).toFixed(1)+'" cy="'+Y(cur[cur.length-1]).toFixed(1)+'" r="4.5"/>';
    s+='<line class="cross" x1="0" x2="0" y1="'+T+'" y2="'+Y(0)+'" visibility="hidden"/></svg><div class="rit-tip" hidden></div>';
    el.innerHTML=s;
    var svg=el.querySelector("svg"), tip=el.querySelector(".rit-tip"), cross=svg.querySelector(".cross");
    function show(ev){
      var r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*W, d=Math.min(days,Math.max(1,Math.round((x-L)/(W-L-Rp)*(days-1))+1));
      cross.setAttribute("x1",X(d)); cross.setAttribute("x2",X(d)); cross.setAttribute("visibility","visible");
      var rows=[];
      if(d<=cur.length) rows.push('<span><i class="k-cur"></i><b>'+esc(money(cur[d-1],0))+'</b></span>');
      else if(R.fc&&d<=R.n) rows.push('<span><i class="k-proj"></i><b>≈ '+esc(money(cur[cur.length-1]+(end-cur[cur.length-1])*(d-R.dom)/(R.n-R.dom),0))+'</b></span>');
      if(prev&&d<=prev.length) rows.push('<span><i class="k-prev"></i>'+esc(money(prev[d-1],0))+'</span>');
      tip.innerHTML='<span class="d">Día '+d+'</span>'+rows.join(""); tip.hidden=false;
      var px=X(d)/W*r.width; tip.style.left=Math.max(0,Math.min(r.width-tip.offsetWidth,px-tip.offsetWidth/2))+"px";
    }
    function hide(){ tip.hidden=true; cross.setAttribute("visibility","hidden"); }
    svg.addEventListener("pointerdown",show); svg.addEventListener("pointermove",show);
    svg.addEventListener("pointerleave",hide); svg.addEventListener("pointercancel",hide);
  }
  function ritCal(el){
    var R=ritData, t=R.cur.day, n=R.n, first=(new Date(+R.m.slice(0,4),+R.m.slice(5)-1,1).getDay()+6)%7, i;
    var pos=t.slice(1).filter(function(v){ return v>0.005; }).sort(function(a,b){ return a-b; });
    var q=function(f){ return pos.length?pos[Math.min(pos.length-1,Math.floor(f*pos.length))]:0; }, q1=q(0.25), q2=q(0.5), q3=q(0.75);
    var lvl=function(v){ return v<=0.005?0:v<=q1?1:v<=q2?2:v<=q3?3:4; };
    var last=R.isCur?R.dom:n;
    if(!calDay||calDay.slice(0,7)!==R.m){   // el último día con algo apuntado
      var d0=last; while(d0>1&&t[d0]<=0.005) d0--;
      calDay=R.m+"-"+String(t[d0]>0.005?d0:last).padStart(2,"0"); }
    var sel=+calDay.slice(8), h='<div class="cal" role="group" aria-label="Gasto de cada día">'+["L","M","X","J","V","S","D"].map(function(x){ return '<span class="wd" aria-hidden="true">'+x+'</span>'; }).join("");
    for(i=0;i<first;i++) h+='<span></span>';
    for(i=1;i<=n;i++){ var v=t[i], fut=i>last;
      h+='<button type="button" class="cd h'+(fut?0:lvl(v))+(fut?" fut":"")+(R.isCur&&i===R.dom?" hoy":"")+'" data-d="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="Día '+i+': '+esc(money(v,0))+'"'+(fut&&v<=0.005?" disabled":"")+'><span>'+i+'</span><b>'+(v>0.005?(state.priv?"••":esc(num(Math.round(v),0))):"")+'</b></button>'; }
    h+='</div><div class="cal-day"></div>';
    el.innerHTML=h;
    function day(){
      var list=R.M.items.filter(function(it){ return +it.g.d.slice(8)===sel; }).sort(function(a,z){ return Math.abs(z.v)-Math.abs(a.v); });
      var box=el.querySelector(".cal-day"), tot=list.reduce(function(a,x){ return a+x.v; },0);
      box.innerHTML='<div class="cal-dh"><span>'+esc(dayName(R.m+"-"+String(sel).padStart(2,"0")))+'</span><b>'+esc(money(tot,2))+'</b></div>'+
        (list.length?'<ul>'+list.map(function(it,k){ return '<li><button type="button" data-k="'+k+'">'+gChip(gcat(it.c),"sm")+'<span class="n"></span><span class="a'+(it.v<0?" up":"")+'">'+(it.v<0?"+":"")+esc(money(Math.abs(it.v),2))+'</span></button></li>'; }).join("")+'</ul>':'<p class="muted">Sin gastos.</p>');
      box.querySelectorAll("[data-k]").forEach(function(b){ var it=list[+b.dataset.k]; b.querySelector(".n").textContent=gDesc(it.g); b.addEventListener("click",function(){ openGasto(it.g); }); });
    }
    el.querySelectorAll(".cd").forEach(function(b){ b.addEventListener("click",function(){ sel=+b.dataset.d; calDay=R.m+"-"+String(sel).padStart(2,"0");
      el.querySelectorAll(".cd").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b)); }); day(); }); });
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

  /* gastos fijos: lo que falta por cobrar este mes, y cuándo suele llegar */
  function renderFixed(){
    var fx=gFixed(gMonth), card=$("gFixCard"), isCur=gMonth===ym(), dom=new Date().getDate(); card.hidden=!fx.length; if(!fx.length) return;
    var tot=fx.reduce(function(s,x){ return s+x.v; },0), pend=fx.filter(function(x){ return !x.last; }), pv=pend.reduce(function(s,x){ return s+x.v; },0);
    $("gFixTot").textContent="≈ "+money(tot,0)+" al mes";
    fx.sort(function(a,z){ return (a.last?1:0)-(z.last?1:0)||a.day-z.day; });
    $("gFix").innerHTML=fx.slice(0,10).map(function(x){ var c=gcat(x.c), when, late=false;
      if(x.last) when="Cobrado el "+x.paid;
      else if(!isCur) when="No llegó ese mes";
      else { var d=x.day-dom; late=d<-2; when=late?"Suele ser el "+x.day+": aún no ha llegado":d<=0?"Hoy o mañana":d===1?"Mañana":"Hacia el "+x.day+" · en "+d+" días"; }
      return '<li class="'+(x.last?"ok":late?"late":"")+'">'+gChip(c,"sm")+'<span class="info"><span class="n">'+esc(x.n)+'</span><span class="s">'+(x.last?'<svg aria-hidden="true"><use href="#i-check"/></svg>':'')+esc(when)+'</span></span><span class="a">'+esc(money(x.v,2))+'</span></li>'; }).join("");
    $("gFixNote").textContent=isCur?(pv>0?"Faltan "+money(pv,2)+" este mes.":"Este mes ya está todo cobrado."):"";
  }
