  /* ---------- Mi mes, día a día ----------
     Al deslizar por los días cambian la cifra de arriba («Te quedaban el lunes 28»), los billetes que quedan en la pinza y el ticket con
     lo de ese día. Empieza en el último día con gastos: mientras no se toque, sigue ahí aunque entren gastos nuevos (sAuto). */
  var DIA=null, sDia=0, sMes="", sAuto=true, sTodo="", sRueda=true;
  function diaTxt(d){ var x=dDate(d), k=dayKey(Date.now()); return d===k?"hoy":d===addDays(k,-1)?"ayer":"el "+x.toLocaleDateString("es-ES",{weekday:"long"})+" "+x.getDate(); }
  function diaKey(d){ return DIA.m+"-"+String(d).padStart(2,"0"); }
  function renderDia(M,lim,inc,fc){
    var m=gMonth, n=daysIn(m), cur=m===ym(), fin=cur?new Date().getDate():n, D=[], c=[], i, s=0, ult=0;
    for(i=0;i<=n;i++) D[i]={l:[],t:0};
    M.items.forEach(function(it){ var d=Math.min(+it.g.d.slice(8),n), o=D[d]; o.l.push(it); o.t+=it.v; if(d>ult) ult=d; });
    for(i=0;i<=n;i++){ s+=D[i].t; c[i]=s; D[i].l.sort(function(a,z){ return z.v-a.v; }); }
    fin=Math.max(fin,ult);
    if(sMes!==m){ sMes=m; sAuto=true; }
    if(sAuto||sDia>fin||!sDia) sDia=ult||fin;
    DIA={m:m,n:n,cur:cur,fin:fin,ult:ult,D:D,c:c,lim:lim,inc:inc,fc:fc,has:state.gastos.length>0};
    $("mDiaBox").hidden=!DIA.has; $("mDesl").hidden=!M.items.length; diaBarras(); diaPon(sDia,false);
  }
  // la cifra de arriba, en el día elegido
  function diaCifra(){
    var R=DIA, g=R.c[sDia], ya=Math.abs(R.c[R.n]-g)<0.005, big=$("mStV"), k=$("mStK"), s=$("mStS"), nivel, left;   // ya: después de ese día no hay más gastos, así que es la cifra de ahora
    if(R.lim&&R.has){ left=R.lim-g; var rr=g/R.lim, free=R.fc?left-R.fc.pend:0, dl=R.fc?R.fc.left+1:0;
      k.textContent=left>=0?(!ya?"Te quedaban "+diaTxt(diaKey(sDia)):R.cur?"Te quedan":"Te sobraron"):ya?"Te has pasado":"Te habías pasado "+diaTxt(diaKey(sDia));
      s.innerHTML='<span>Gastado <b>'+esc(money(g,0))+'</b> de '+esc(money(R.lim,0))+'</span>'+
        (ya&&R.fc&&left>0?'<span id="mDia">'+(free>0?'<b>'+esc(money(free/dl,free/dl<10?2:0))+'</b> al día':'Los fijos que faltan no caben')+'</span>':'');
      nivel=Math.max(0,left/R.lim); big.classList.toggle("neg",left<0); if(ya) auraKey.gastos=rr>1?"over":rr>=0.85?"near":rr>=0.6?"mid":"ok"; }
    else{ left=g; k.textContent=ya?"Gastado":"Gastado hasta el "+sDia; big.classList.remove("neg");
      s.innerHTML=(R.has&&R.inc>0?'<span><b>'+esc(num(g/R.inc*100,0))+' %</b> de lo que ha entrado</span>':'')+'<b class="u">Poner un límite de gasto</b>';
      nivel=R.inc>0?Math.max(0,1-g/R.inc):0.7; auraKey.gastos="calm"; }
    bigMoney(big,Math.abs(left),!sRueda);
    cuadro($("mObj"),state.priv?5:left<0&&R.lim?0:Math.min(7,Math.max(nivel>0.01?1:0,Math.round(nivel*7))),4,2);   // con los importes ocultos, los billetes no dicen nada
  }
  function diaBarras(){
    var R=DIA, el=$("mDesl"), mx=Math.max.apply(null,R.D.map(function(o){ return o.t; }).concat([1])), h='<div class="bs" aria-hidden="true">';
    for(var i=1;i<=R.n;i++){ var t=R.D[i].t; h+='<i'+(i>R.fin?' class="fut"':'')+' style="height:'+(t>0?Math.max(7,Math.sqrt(t/mx)*100).toFixed(0):4)+'%"></i>'; }
    el.innerHTML=h+'</div><div class="pista" aria-hidden="true"><u></u><b></b></div><div class="eje" aria-hidden="true"><span>1</span><span class="sel"></span><span>'+R.n+'</span></div>';
    el.setAttribute("aria-valuemin",1); el.setAttribute("aria-valuemax",R.fin);
  }
  function diaPon(d,anima){
    var R=DIA, el=$("mDesl"), x=(d-.5)/R.n*100, sel=el.querySelector(".sel"); sDia=d;
    el.style.setProperty("--x",x.toFixed(2)+"%");
    el.querySelectorAll(".bs i").forEach(function(b,i){ b.classList.toggle("on",i+1===d); b.classList.toggle("tras",i+1>d); });
    sel.textContent=dShort(diaKey(d)); sel.style.left="clamp(22px,"+x.toFixed(2)+"%,calc(100% - 22px))";
    el.querySelector(".eje span:first-child").style.opacity=x<17?0:1; el.querySelector(".eje span:last-child").style.opacity=x>83?0:1;
    el.setAttribute("aria-valuenow",d); el.setAttribute("aria-valuetext",dayLong(diaKey(d))+", "+(R.D[d].l.length?money(R.D[d].t,2):"sin gastos"));
    diaCifra(); ticket(anima);
  }
  function ticket(anima){
    var R=DIA, el=$("mTkt"), o=R.D[sDia], key=diaKey(sDia), l=o.l, n=l.length, todo=sTodo===key||n<=6, ver=todo?l:l.slice(0,5), nada=!R.ult;
    el.innerHTML='<div class="tk-h"><b></b><span>'+(n?pl(n,"gasto","gastos"):"")+'</span></div>'+
      (n?'<ul>'+ver.map(function(it,i){ return '<li><button type="button" data-i="'+i+'">'+gIco(it.g,it.c)+'<span class="n"></span><span class="a'+(it.v<0?" up":"")+'">'+esc((it.v<0?"+":"")+money(Math.abs(it.v),2))+'</span></button></li>'; }).join("")+
          (todo?'':'<li><button type="button" class="mas" data-todo>Ver '+(n-5)+' más</button></li>')+'</ul><div class="tk-t"><span>Total del día</span><b>'+esc((o.t<-0.005?"+":"")+money(Math.abs(o.t),2))+'</b></div>'
        :'<p>'+(nada?"Sin gastos en "+MONTHS[+R.m.slice(5)-1]:"Sin gastos")+'</p>');
    el.querySelector(".tk-h b").textContent=nada?MONTHS[+R.m.slice(5)-1].replace(/^./,function(x){ return x.toUpperCase(); }):key===dayKey(Date.now())?"Hoy, "+dDate(key).toLocaleDateString("es-ES",{day:"numeric",month:"long"}):dayLong(key).replace(",","");
    el.querySelectorAll("[data-i]").forEach(function(b){ var it=ver[+b.dataset.i]; b.querySelector(".n").textContent=gDesc(it.g); b.addEventListener("click",function(){ openGasto(it.g); }); });
    var mas=el.querySelector("[data-todo]"); if(mas) mas.addEventListener("click",function(){ sTodo=key; ticket(false); });
    var w=el.parentNode; if(el.offsetHeight) w.style.height=(el.offsetHeight+18)+"px";
    if(anima&&!still()){ el.classList.remove("sale"); void el.offsetWidth; el.classList.add("sale"); }
  }
  (function(){   // deslizar con el dedo, tocar un día o usar las flechas
    var el=$("mDesl"), id=null, x0=0, va=false;
    function dia(x){ var r=el.getBoundingClientRect(); return Math.min(DIA.fin,Math.max(1,Math.floor((x-r.left)/r.width*DIA.n)+1)); }
    function pon(d){ if(d===sDia) return; sAuto=false; sRueda=false; diaPon(d,true); sRueda=true; }
    el.addEventListener("pointerdown",function(e){ if(e.button) return; id=e.pointerId; x0=e.clientX; va=false; try{ el.setPointerCapture(id); }catch(_){} });
    el.addEventListener("pointermove",function(e){ if(e.pointerId!==id) return; if(!va&&Math.abs(e.clientX-x0)<4) return; va=true; el.classList.add("va"); pon(dia(e.clientX)); });
    function fin(e){ if(e.pointerId!==id) return; id=null; el.classList.remove("va"); if(e.type==="pointerup"&&!va) pon(dia(e.clientX)); auraSet(); }
    el.addEventListener("pointerup",fin); el.addEventListener("pointercancel",fin);
    el.addEventListener("keydown",function(e){ var k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]; if(!k) return; e.preventDefault(); pon(Math.min(DIA.fin,Math.max(1,sDia+k))); });
  })();
  $("verTodos").addEventListener("click",function(){ $("gListBox").scrollIntoView({behavior:still()?"auto":"smooth",block:"start"}); });

  /* Próximos cobros: una hoja de calendario por cobro, de hoy a un mes vista; en un mes pasado, los que hubo */
  function proximos(fx){ var m=ym(), hoy=dayKey(Date.now());
    return fx.map(function(x){ var d=fijoDia(x,porCobrar(x)?m:addMonths(m,1)); return {x:x,d:d<hoy?hoy:d}; }).sort(function(a,z){ return a.d<z.d?-1:a.d>z.d?1:z.x.v-a.x.v; }); }
  function renderHojas(fx){
    var cur=gMonth===ym(), l=cur?proximos(fx):fx.filter(function(x){ return x.last; }).map(function(x){ return {x:x,d:fijoDia({day:x.paid},gMonth)}; }).sort(function(a,z){ return a.d<z.d?-1:1; });
    $("gFixCard").hidden=!l.length; if(!l.length) return;
    $("gFixH").textContent=cur?"Próximos cobros":"Cobros de "+MONTHS[+gMonth.slice(5)-1];
    var el=$("gHojas"); el.innerHTML=l.map(function(o,i){ var k=cur?enDias(o.d):"";
      return '<button type="button" class="hoja" data-i="'+i+'"><span class="m'+(k==="hoy"||k==="mañana"?" ya":"")+'">'+esc(k==="hoy"||k==="mañana"?k:MONTHS[+o.d.slice(5,7)-1])+'</span><span class="h"><b class="d">'+(+o.d.slice(8))+'</b>'+gIco(o.x.g,o.x.c)+'</span><span class="n"></span><span class="v">'+esc(money(o.x.v,2))+'</span></button>'; }).join("");
    el.querySelectorAll(".hoja").forEach(function(b){ var x=l[+b.dataset.i].x; b.querySelector(".n").textContent=x.n; b.addEventListener("click",function(){ openFijo(x); }); });
  }
  $("gFixVer").addEventListener("click",function(){ pgFijos(); });
