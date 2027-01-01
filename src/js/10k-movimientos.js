  /* ---------- el calendario (en Mi mes) y Movimientos ----------
     Movimientos: cuánto te estás quedando, tres cifras (ingresado, gastado y por pagar) y el mes por días. Debajo, los ingresos y «Entra y
     sale» (11-ingresos-evolucion.js). */
  function movDatos(m){   // {M, pend: lo que falta por pagar, ent: los ingresos que faltan, fijo: lo que se ha ido en fijos}
    var cur=ym(), fx=state.gastos.length||state.rec.length?gFixed(m>cur?cur:m):[], fut=m>cur;
    return {m:m,M:gMonthData(m),n:daysIn(m),dom:new Date().getDate(),sab:fut?0:diaSabido(m),isCur:m===cur,fut:fut,
      pend:fut?fx.filter(function(x){ return !x.r||recToca(x.r,m); }):m===cur?fx.filter(porCobrar):[], ent:m>=cur?recIn(m):[], fijo:fx.reduce(function(s,x){ return s+(x.last?x.v:0); },0)}; }
  /* El calendario: en cada día, el logo del comercio (o el icono de la categoría) donde más gastaste, el total y cuántos más hay (+2).
     Los días que vienen, en claro, lo que se va a cobrar y lo que tiene que entrar. Un día sin gastos en el que entró dinero enseña lo que entró.
     Debajo, los próximos cobros; al tocar un día, lo de ese día. Sus flechas solo mueven el calendario (hasta el mes que viene). */
  var INC_IC='<span class="gico inc"><svg aria-hidden="true"><use href="#gi-cash"/></svg></span>';
  function calNum(v){ return v>=1e4?num(v/1000,0)+" mil":num(v,v<1?1:0); }
  var calM="", calDe="", calDay=0;
  function renderCal(fx){
    $("gFixCard").hidden=!state.gastos.length&&!state.rec.length&&!state.income.length; if($("gFixCard").hidden) return;
    if(calDe!==gMonth){ calDe=calM=gMonth; calDay=0; }
    ritCal($("gCal"),calM===gMonth?fx:null);
  }
  function ritCal(el,fx){
    var R=movDatos(calM), cur=ym(), n=R.n, first=(new Date(+R.m.slice(0,4),+R.m.slice(5)-1,1).getDay()+6)%7, last=R.fut?0:R.isCur?R.dom:n, D=[], i;
    for(i=0;i<=n;i++) D[i]={l:[],inc:[],pv:[],pe:[]};
    R.M.items.forEach(function(it){ D[Math.min(+it.g.d.slice(8),n)].l.push(it); });
    state.income.forEach(function(e){ if(e.d&&e.d.slice(0,7)===R.m) D[Math.min(+e.d.slice(8),n)].inc.push(e); });
    R.pend.forEach(function(x){ D[Math.min(n,x.day>R.sab?x.day:Math.max(x.day,R.dom))].pv.push(x); });   // lo que se retrasa, en hoy; lo de los días que aún no se han traído, en el suyo
    R.ent.forEach(function(r){ D[Math.max(R.isCur?R.dom:1,Math.min(r.day,n))].pe.push(r); });
    D.forEach(function(o){ o.l.sort(function(a,z){ return z.v-a.v; }); o.pv.sort(function(a,z){ return z.v-a.v; }); o.t=o.l.reduce(function(a,x){ return a+x.v; },0); });
    var sel=Math.min(calDay,n), h='<div class="hj"><span class="an" aria-hidden="true">'+Array(13).join("<i></i>")+'</span><div class="hj-h"><button type="button" class="iconbtn" data-mv="-1" aria-label="Mes anterior"'+(R.m<=primerDia().slice(0,7)?" disabled":"")+'><svg aria-hidden="true"><use href="#i-back"/></svg></button><h2>'+esc(may(MONTHS[+R.m.slice(5)-1]+" "+R.m.slice(0,4)))+'</h2><button type="button" class="iconbtn sig" data-mv="1" aria-label="Mes siguiente"'+(R.m>cur?" disabled":"")+'><svg aria-hidden="true"><use href="#i-back"/></svg></button></div><div class="cal'+(state.priv?" oc":"")+'" role="group" aria-label="Lo de cada día">'+["L","M","X","J","V","S","D"].map(function(x){ return '<span class="wd" aria-hidden="true">'+x+'</span>'; }).join("");
    for(i=0;i<first;i++) h+='<span></span>';
    for(i=1;i<=n;i++){ var o=D[i], c=o.l.length+o.inc.length+o.pv.length+o.pe.length, ic="", v="", cl="", say="nada", ti=0;
      if(o.l.length){ ic=gIco(o.l[0].g,o.l[0].c); v=(o.t<-0.005?"+":"")+calNum(Math.abs(o.t)); if(o.t<-0.005) cl=" up"; say=money(o.t,0); }
      else if(o.inc.length){ o.inc.forEach(function(e){ ti+=conv(e.amount,e.cur)||0; }); ic=INC_IC; v="+"+calNum(ti); cl=" up"; say="entraron "+money(ti,0); }
      else if(o.pv.length){ o.pv.forEach(function(x){ ti+=x.v; }); ic=gIco(o.pv[0].g,o.pv[0].c,"",o.pv[0].r); v=calNum(ti); cl=" pv"; say="por cobrar "+money(ti,0); }
      else if(o.pe.length){ o.pe.forEach(function(r){ ti+=conv(r.v,"EUR")||0; }); ic=INC_IC; v="+"+calNum(ti); cl=" pv up"; say="entrarán "+money(ti,0); }
      h+='<button type="button" class="cd'+cl+(c?" con":"")+(i>last?" fut":"")+(R.isCur&&i===R.dom?" hoy":"")+'" data-d="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="Día '+i+': '+esc(say)+'"'+(i>last&&!c?" disabled":"")+'><span class="dn"><em>'+i+'</em>'+(c>1?'<small>+'+(c-1)+'</small>':'')+'</span>'+ic+'<b>'+(state.priv?"":esc(v))+'</b></button>'; }
    h+='</div></div><div class="cal-day"></div>';
    el.innerHTML=h;
    function row(ic,nm,sub,am,cls){ return '<li><button type="button"'+(cls?' class="'+cls+'"':'')+'>'+ic+'<span class="n">'+esc(nm)+(sub?' <small>'+esc(sub)+'</small>':'')+'</span><span class="a'+(am.charAt(0)==="+"?" up":"")+'">'+esc(am)+'</span></button></li>'; }
    function day(){
      if(!sel){ cobros(el.querySelector(".cal-day")); return; }
      var o=D[sel], box=el.querySelector(".cal-day"), go=[], h="", tp=o.pv.reduce(function(a,x){ return a+x.v; },0);
      o.l.forEach(function(it){ h+=row(gIco(it.g,it.c,"sm"),gDesc(it.g),"",(it.v<0?"+":"")+money(Math.abs(it.v),2)); go.push(function(){ openGasto(it.g); }); });
      o.inc.forEach(function(e){ h+=row(INC_IC.replace("inc","inc sm"),e.concept||"Ingreso","","+"+money(conv(e.amount,e.cur),2)); go.push(function(){ openIncome(e); }); });
      o.pv.forEach(function(x){ h+=row(gIco(x.g,x.c,"sm",x.r),x.n,"previsto",money(x.v,2),"pv"); go.push(function(){ openFijo(x); }); });
      o.pe.forEach(function(r){ h+=row(INC_IC.replace("inc","inc sm"),r.n,"previsto","+"+money(conv(r.v,"EUR"),2),"pv"); go.push(function(){ openRec(r); }); });
      box.innerHTML='<div class="cal-dh"><span>'+esc(dayName(R.m+"-"+String(sel).padStart(2,"0"),R.m))+'</span>'+(o.l.length||!go.length?'<b>'+esc((o.t<-0.005?"+":"")+money(Math.abs(o.t),2))+'</b>':o.pv.length&&!o.inc.length?'<b>'+esc(money(tp,2))+'</b>':'')+'</div>'+(h?'<ul>'+h+'</ul>':'<p class="muted">Sin gastos.</p>');
      box.querySelectorAll("li button").forEach(function(b,k){ b.addEventListener("click",go[k]); });
    }
    // sin un día elegido: de hoy a un mes vista, lo que se va a cobrar; en otro mes, los fijos que hubo o los que vendrán
    function cobros(box){
      var tope=addDays(dayKey(Date.now()),35), l=R.isCur?proximos(fx||gFixed(R.m)).filter(function(o){ return o.d<=tope; }):(R.fut?R.pend:(fx||gFixed(R.m)).filter(function(x){ return x.last; })).map(function(x){ return {x:x,d:fijoDia(R.fut?x:{day:x.paid},R.m)}; }).sort(function(a,z){ return a.d<z.d?-1:1; }), v=l.slice(0,4);
      box.innerHTML=(l.length?'<div class="cal-dh"><span>'+(R.isCur?"Próximos cobros":"Cobros de "+esc(MONTHS[+R.m.slice(5)-1]))+'</span>'+(l.length>4?'<button type="button" class="tlink ver" data-ver>Ver los '+l.length+'</button>':'')+'</div><ul>'+v.map(function(o){ return row(gIco(o.x.g,o.x.c,"sm",o.x.r),o.x.n,R.isCur?enDias(o.d):"el "+dShort(o.d),money(o.x.v,2)); }).join("")+'</ul>':'')+
        (R.isCur?'<button type="button" class="btn cal-mas" data-rec><svg aria-hidden="true"><use href="#i-plus"/></svg>Añadir un recurrente</button>':'');
      box.querySelectorAll("li button").forEach(function(b,i){ b.addEventListener("click",function(){ openFijo(v[i].x); }); });
      var a=box.querySelector("[data-rec]"), t=box.querySelector("[data-ver]"); if(a) a.addEventListener("click",function(){ openRec(); }); if(t) t.addEventListener("click",pgFijos);
    }
    el.querySelectorAll(".cd").forEach(function(b){ b.addEventListener("click",function(){ sel=calDay=sel===+b.dataset.d?0:+b.dataset.d;   // tocarlo otra vez lo cierra
      el.querySelectorAll(".cd").forEach(function(x){ x.setAttribute("aria-pressed",String(x===b&&!!sel)); }); day(); }); });
    el.querySelectorAll("[data-mv]").forEach(function(b){ b.addEventListener("click",function(){ calM=addMonths(calM,+b.dataset.mv); calDay=0; renderCal(calM===gMonth?gFixed(gMonth):null); }); });
    day();
  }
  // la lista: lo que entró y lo que salió, por días, de lo último a lo primero
  function movLista(el){
    var m=incMonth, l=[], by={}, k, t=0;
    gMonthData(m).items.forEach(function(it){ l.push({d:it.g.d,v:-it.v,it:it}); });
    state.income.forEach(function(e){ if(e.month===m) l.push({d:e.d||"",v:conv(e.amount,e.cur)||0,e:e}); });
    if(m>ym()){ var R=movDatos(m); R.pend.forEach(function(x){ l.push({d:fijoDia(x,m),v:-x.v,x:x}); }); R.ent.forEach(function(r){ l.push({d:recDia(r,m),v:conv(r.v,"EUR")||0,r:r}); }); }   // el mes que viene, lo que se espera
    l.sort(function(a,z){ return a.d<z.d?1:a.d>z.d?-1:z.v-a.v; });
    if(!l.length){ el.innerHTML='<p class="muted vacio">Nada en '+esc(MONTHS[+m.slice(5)-1])+'.</p>'; return; }
    var todo=movTodos===m||l.length<=40, ver=todo?l:l.slice(0,40), h="", ant=null; l.forEach(function(x){ by[x.d]=(by[x.d]||0)+x.v; });
    ver.forEach(function(x,i){ if(x.d!==ant){ h+=(ant===null?'':'</ul>')+'<div class="ld"><span>'+esc(x.d?x.d.slice(0,7)===m?dayName(x.d,m):may(dShort(x.d)):"Sin día")+'</span><span>'+esc(signed(by[x.d],2))+'</span></div><ul class="mov">'; ant=x.d; }
      h+='<li><button type="button" data-i="'+i+'">'+(x.e||x.r?INC_IC:x.x?gIco(x.x.g,x.x.c,"",x.x.r):gIco(x.it.g,x.it.c))+'<span class="n"></span><span class="a'+(x.v>0?" up":"")+'">'+esc((x.v>0?"+":"")+money(Math.abs(x.v),2))+'</span></button></li>'; });
    el.innerHTML=h+'</ul>'+(todo?'':'<button type="button" class="btn" data-todo>Ver los '+l.length+'</button>');
    el.querySelectorAll("[data-i]").forEach(function(b){ var x=ver[+b.dataset.i]; b.querySelector(".n").textContent=x.e?x.e.concept||"Ingreso":x.x?x.x.n:x.r?x.r.n:gDesc(x.it.g); b.addEventListener("click",function(){ if(x.e) openIncome(x.e); else if(x.x) openFijo(x.x); else if(x.r) openRec(x.r); else openGasto(x.it.g); }); });
    var td=el.querySelector("[data-todo]"); if(td) td.addEventListener("click",function(){ movTodos=m; movPinta(); });
  }
  var movTodos="";
  function movPinta(){ movLista($("mvBody")); }
  $("mvQ").addEventListener("click",function(){ pgLista(incMonth>ym()?ym():incMonth,true); });
  $("mvIn").addEventListener("click",function(){ $("incCard").scrollIntoView({behavior:still()?"auto":"smooth",block:"start"}); });
  $("mvOut").addEventListener("click",function(){ pgLista(incMonth>ym()?ym():incMonth); });
  $("mvPay").addEventListener("click",function(){ var g=gMonth; gMonth=incMonth>ym()?ym():incMonth; pgFijos(); PG.fin=function(){ gMonth=g; }; });
