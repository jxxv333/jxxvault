  /* ---------- Mi mes, día a día ----------
     Al deslizar por los días cambian la cifra de arriba («Te quedaban el lunes 28»), la esfera (esfera(), en 10h-graficos.js) y el ticket
     con lo de ese día. Empieza en el último día con gastos: mientras no se toque, sigue ahí aunque entren gastos nuevos (sAuto).
     Un mes acabado empieza por su cierre (10f-cierre.js), que es también la última parada del deslizador (R.p paradas). El mes en curso
     enseña solo lo suyo. */
  var DIA=null, sDia=0, sMes="", sAuto=true, sTodo="", sRueda=true, sVer="", sNuevo=null;
  function diaTxt(d){ var x=dDate(d), k=dayKey(Date.now()); return d===k?"hoy":d===addDays(k,-1)?"ayer":"el "+x.toLocaleDateString("es-ES",{weekday:"long"})+" "+x.getDate(); }
  function diaVer(d,g){ sVer=d; if(g){ sTodo=d; sNuevo=g; setTimeout(function(){ sNuevo=null; },2600); } }   // al repintar, el ticket sale con ese día; lo recién apuntado se marca
  function diaKey(d){ return DIA.m+"-"+String(d).padStart(2,"0"); }
  function renderDia(M,lim,inc,fc,fx){
    var m=gMonth, n=daysIn(m), cur=m===ym(), fin=cur?new Date().getDate():n, D=[], c=[], i, s=0, ult=0;
    for(i=0;i<=n;i++) D[i]={l:[],t:0};
    M.items.forEach(function(it){ var d=Math.min(+it.g.d.slice(8),n), o=D[d]; o.l.push(it); o.t+=it.v; if(d>ult) ult=d; });
    for(i=0;i<=n;i++){ s+=D[i].t; c[i]=s; D[i].l.sort(function(a,z){ return z.v-a.v; }); }
    fin=Math.max(fin,ult);
    if(sMes!==m){ sMes=m; sAuto=true; }
    var ver=sVer.slice(0,7)===m?+sVer.slice(8):0; sVer=""; if(ver&&(ver<ult||!cur)){ sAuto=false; sDia=ver; }
    if(sAuto||sDia>fin||!sDia) sDia=ult||fin;
    DIA={m:m,n:n,cur:cur,fin:fin,ult:ult,D:D,c:c,lim:lim,inc:inc,fc:fc,fx:fx||[],nt:null,has:state.gastos.length>0};
    DIA.ci=DIA.has&&!cur&&ult?m:""; DIA.p=n+(DIA.ci?1:0);
    $("mDiaBox").hidden=!DIA.has; diaBarras(); diaPon(sDia,!!ver);
  }
  // la cifra de arriba, en el día elegido
  function diaCifra(){
    var R=DIA, g=R.c[sDia], p=null, v="", sub="", col="", ya=Math.abs(R.c[R.n]-g)<0.005, big=$("mStV"), k=$("mStK"), s=$("mStS"), left;   // ya: después de ese día no hay más gastos, así que es la cifra de ahora
    if(R.lim&&R.has){ left=R.lim-g; var rr=g/R.lim, free=R.fc?left-R.fc.pend:0, dl=R.fc?R.fc.left+1:0;
      k.textContent=left>=0?(!ya?"Te quedaban "+diaTxt(diaKey(sDia)):R.cur?"Te quedan":"Te sobraron"):ya?"Te has pasado":"Te habías pasado "+diaTxt(diaKey(sDia));
      s.innerHTML='<span>Gastado <b>'+esc(money(g,0))+'</b> de '+esc(money(R.lim,0))+'</span>'+
        (ya&&R.fc&&left>0?'<span id="mDia">'+(R.fc.dia<new Date().getDate()?(R.fc.dia?"hasta el "+esc(diaMes(diaKey(R.fc.dia))):""):dl<2?'Último día del mes':free>0?'<b>'+esc(money(free/dl,free/dl<10?2:0))+'</b> al día':'Los fijos que faltan no caben')+'</span>':'');
      p=rr; v=num(rr*100,0)+" %"; sub="gastado"; col=limColor(rr); big.classList.toggle("neg",left<0); if(ya) auraKey.gastos=rr>1?"over":rr>=0.85?"near":rr>=0.6?"mid":"ok"; }
    else{ left=g; k.textContent=ya?"Gastado":"Gastado hasta el "+sDia; big.classList.remove("neg");
      s.innerHTML=(R.has&&R.inc>0?'<span>de <b>'+esc(money(R.inc,0))+'</b> que han entrado</span>':'')+'<b class="u">Poner un límite de gasto</b>';
      if(R.inc>0){ p=g/R.inc; v=num(p*100,0)+" %"; sub="gastado"; } else{ v=String(sDia); sub="de "+MONTHS[+R.m.slice(5)-1].slice(0,3); } auraKey.gastos="calm"; }
    bigMoney(big,Math.abs(left),!sRueda);
    esfera($("mObj"),{n:R.n,d:sDia,p:state.priv?null:p,c:col,v:state.priv&&p!=null?"•••":v,s:sub});   // con los importes ocultos, el arco no dice nada
  }
  function diaBarras(){
    var R=DIA, el=$("mDesl"), mx=Math.max.apply(null,R.D.map(function(o){ return o.t; }).concat([1])), h='<div class="bs" aria-hidden="true">';
    for(var i=1;i<=R.n;i++){ var t=R.D[i].t; h+='<i'+(i>R.fin?' class="fut"':'')+' style="height:'+(t>0?Math.max(7,Math.sqrt(t/mx)*100).toFixed(0):4)+'%"></i>'; }
    if(R.p>R.n) h+='<i class="cierre"></i>';
    el.innerHTML=h+'</div><div class="pista" aria-hidden="true"><u></u><b></b></div><div class="eje" aria-hidden="true"><span>1</span><span class="sel"></span><span>'+R.n+'</span></div>';
    el.setAttribute("aria-valuemin",1); el.setAttribute("aria-valuemax",R.p>R.n?R.p:R.fin);
  }
  function diaPon(d,anima){
    var R=DIA, el=$("mDesl"), z=sAuto&&R.p>R.n, x=((z?R.p:d)-.5)/R.p*100, sel=el.querySelector(".sel"); sDia=d;
    el.style.setProperty("--x",x.toFixed(2)+"%");
    el.querySelectorAll(".bs i").forEach(function(b,i){ b.classList.toggle("on",i+1===(z?R.p:d)); b.classList.toggle("tras",!z&&i+1>d); });
    sel.textContent=z?"Cierre":dShort(diaKey(d)); sel.style.left="clamp(22px,"+x.toFixed(2)+"%,calc(100% - 22px))";
    el.querySelector(".eje span:first-child").style.opacity=x<17?0:1; el.querySelector(".eje span:last-child").style.opacity=x>83?0:1;
    el.setAttribute("aria-valuenow",z?R.p:d); el.setAttribute("aria-valuetext",z?"Cierre de "+MONTHS[+R.m.slice(5)-1]:dayLong(diaKey(d))+", "+(R.D[d].l.length?money(R.D[d].t,2):"sin gastos"));
    diaCifra(); ticket(anima);
  }
  function ticket(anima){
    var R=DIA, el=$("mTkt"), o=R.D[sDia], key=diaKey(sDia), l=o.l, n=l.length, todo=sTodo===key||n<=6, ver=todo?l:l.slice(0,5), nada=!R.ult, z=R.ci&&sAuto?R.ci:"";
    el.classList.remove("cie","golpe");
    if(z) cierre(el,z);
    else{ var nt=nada?null:nota(sDia), su=nt&&nt.s, av=nada&&R.cur?bancoHasta():"";
      el.innerHTML='<div class="tk-h"><b></b><span>'+(n?pl(n,"gasto","gastos"):"")+'</span></div>'+
        (n?'<ul>'+ver.map(function(it,i){ return '<li'+(it.g===sNuevo?' class="nuevo"':'')+'><button type="button" data-i="'+i+'">'+gIco(it.g,it.c)+'<span class="n"></span><span class="a'+(it.v<0?" up":"")+'">'+esc((it.v<0?"+":"")+money(Math.abs(it.v),2))+(nt&&nt.i===i?ARO:"")+'</span></button></li>'; }).join("")+
            (todo?'':'<li><button type="button" class="mas" data-todo>Ver '+(n-5)+' más</button></li>')+'</ul><div class="tk-t"><span>Total del día</span><b>'+esc((o.t<-0.005?"+":"")+money(Math.abs(o.t),2))+(su?RAYA:"")+'</b></div>'
          :'<p>'+(!nada?"Sin gastos":av&&av<addDays(dayKey(Date.now()),-3)?"Aún sin traer del banco":R.cur?"Sin gastos":"Sin gastos en "+MONTHS[+R.m.slice(5)-1])+'</p>')+(nt?boli(nt.t,sDia):"");
      el.querySelector(".tk-h b").textContent=nada&&!R.cur?MONTHS[+R.m.slice(5)-1].replace(/^./,function(x){ return x.toUpperCase(); }):key===dayKey(Date.now())?"Hoy, "+dDate(key).toLocaleDateString("es-ES",{day:"numeric",month:"long"}):may(dDate(key).toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}).replace(",",""));   // sin el año: ya lo dice arriba
      el.querySelectorAll("[data-i]").forEach(function(b){ var it=ver[+b.dataset.i]; b.querySelector(".n").textContent=gDesc(it.g); b.addEventListener("click",function(){ openGasto(it.g); }); });
      var mas=el.querySelector("[data-todo]"); if(mas) mas.addEventListener("click",function(){ sTodo=key; ticket(false); }); }
    var w=el.parentNode; if(el.offsetHeight) w.style.height=(el.offsetHeight+18)+"px";
    el.classList.toggle("pinta",!!anima&&!still());
    if(anima&&!still()){ el.classList.remove("sale"); void el.offsetWidth; el.classList.add("sale"); }
  }
  (function(){   // deslizar con el dedo, tocar un día o usar las flechas
    var el=$("mDesl"), id=null, x0=0, va=false;
    function dia(x){ var r=el.getBoundingClientRect(); return tope(Math.floor((x-r.left)/r.width*DIA.p)+1); }
    function tope(d){ return Math.min(DIA.p>DIA.n?DIA.p:DIA.fin,Math.max(1,d)); }
    function donde(){ return sAuto&&DIA.p>DIA.n?DIA.p:sDia; }
    function pon(d){ if(d===donde()) return; toque("paso"); sAuto=d>DIA.n; sRueda=false; diaPon(sAuto?DIA.ult||DIA.fin:d,true); sRueda=true; }   // más allá del último día, el cierre
    el.addEventListener("pointerdown",function(e){ if(e.button) return; id=e.pointerId; x0=e.clientX; va=false; try{ el.setPointerCapture(id); }catch(_){} });
    el.addEventListener("pointermove",function(e){ if(e.pointerId!==id) return; if(!va&&Math.abs(e.clientX-x0)<4) return; va=true; el.classList.add("va"); pon(dia(e.clientX)); });
    function fin(e){ if(e.pointerId!==id) return; id=null; el.classList.remove("va"); if(e.type==="pointerup"&&!va) pon(dia(e.clientX)); auraSet(); }
    el.addEventListener("pointerup",fin); el.addEventListener("pointercancel",fin);
    el.addEventListener("keydown",function(e){ var k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]; if(!k) return; e.preventDefault(); pon(tope(donde()+k)); });
  })();
  /* debajo del ticket: el resumen en historias, tu año y la lista entera */
  function enlaces(M){
    var R=DIA; $("storyBtn").hidden=!M.items.length; $("storyTxt").textContent="Resumen de "+MONTHS[+R.m.slice(5)-1];
    $("verTodos").hidden=!M.items.length&&!M.ex.length; pintaAno();
    // si el extracto se ha quedado atrás, se dice (y se trae desde aquí)
    var h=R.cur&&R.has?bancoHasta():"", q=$("mTraer"), viejo=h&&dayDiff(h,dayKey(Date.now()))>=4; q.hidden=!viejo; if(viejo) q.querySelector("span").textContent="Faltan los gastos desde el "+diaMes(addDays(h,1));
  }
  $("mTraer").addEventListener("click",function(){ openTraer(); });
  $("verTodos").addEventListener("click",function(){ pgLista(gMonth); });

  /* Próximos cobros: una ficha por cobro, de hoy a un mes vista; en un mes pasado, los que hubo */
  function proximos(fx){ var m=ym(), hoy=dayKey(Date.now()), sab=bancoHasta();   // lo que tocaba un día que aún no se ha traído del banco ya se habrá cobrado; si se conoce y no está, se retrasa
    return fx.map(function(x){ if(x.r){ var p=x.toca&&!x.last&&porCobrar(x)?fijoDia(x,m):recProx(x.r); return p?{x:x,d:p<hoy?hoy:p}:null; }
      var t=fijoDia(x,m), d=porCobrar(x)&&(t>=hoy||t<=sab)?t:fijoDia(x,addMonths(m,1)); return {x:x,d:d<hoy?hoy:d}; }).filter(Boolean).sort(function(a,z){ return a.d<z.d?-1:a.d>z.d?1:z.x.v-a.x.v; }); }
  function renderHojas(fx){
    var cur=gMonth===ym(), tope=addDays(dayKey(Date.now()),35), l=cur?proximos(fx).filter(function(o){ return o.d<=tope; }):fx.filter(function(x){ return x.last; }).map(function(x){ return {x:x,d:fijoDia({day:x.paid},gMonth)}; }).sort(function(a,z){ return a.d<z.d?-1:1; });
    $("gFixCard").hidden=!l.length&&!(cur&&state.gastos.length); if($("gFixCard").hidden) return;
    $("gFixH").textContent=cur?"Próximos cobros":"Cobros de "+MONTHS[+gMonth.slice(5)-1];
    var el=$("gHojas"); el.innerHTML=(cur?'<button type="button" class="hoja mas'+(l.length?"":" solo")+'" data-rec aria-label="Añadir un recurrente"><svg aria-hidden="true"><use href="#i-plus"/></svg>'+(l.length?"":"<span>Añadir un recibo, una deuda o un ingreso que se repita</span>")+'</button>':'')+l.map(function(o,i){ var k=cur?enDias(o.d):"";
      return '<button type="button" class="hoja" data-i="'+i+'"><span class="h"><span class="m'+(k==="hoy"||k==="mañana"?" ya":"")+'">'+esc(k==="hoy"||k==="mañana"?k:MONTHS[+o.d.slice(5,7)-1].slice(0,3))+'</span>'+gIco(o.x.g,o.x.c)+'</span><b class="d">'+(+o.d.slice(8))+'</b><span class="n"></span><span class="v">'+esc(money(o.x.v,2))+'</span></button>'; }).join("");
    var ad=el.querySelector("[data-rec]"); if(ad) ad.addEventListener("click",function(){ openRec(); });
    el.querySelectorAll(".hoja[data-i]").forEach(function(b){ var x=l[+b.dataset.i].x; b.querySelector(".n").textContent=x.n; b.addEventListener("click",function(){ openFijo(x); }); });
  }
  $("gFixVer").addEventListener("click",function(){ pgFijos(); });
