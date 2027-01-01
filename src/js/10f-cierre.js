  /* ---------- notas a boli, el cierre del mes y traer lo que falta ---------- */

  /* un toque en el dedo al pulsar, deslizar o coger algo: en la APK, el del propio móvil (CapturaPlugin.toque), que respeta sus ajustes */
  var toqueAt=0;
  function toque(t){ var n=Date.now(); if(t==="paso"&&n-toqueAt<28) return; toqueAt=n;
    try{ var p=CAPT?CAPT.toque({t:t||"tecla"}):navigator.vibrate&&navigator.vibrate({coge:14,hecho:18,no:22}[t]||6); if(p&&p.catch) p.catch(function(){}); }catch(e){} }

  // «diciembre», o «diciembre de 2025» si ya queda lejos
  function nomMes(m){ return MONTHS[+m.slice(5)-1]+(m.slice(0,4)!==ym().slice(0,4)&&m<addMonths(ym(),-2)?" de "+m.slice(0,4):""); }
  function finMes(m){ return m+"-"+String(daysIn(m)).padStart(2,"0"); }
  function diaMes(d){ return +d.slice(8)+" de "+MONTHS[+d.slice(5,7)-1]; }

  /* Hasta qué día se conocen los movimientos de la cuenta: el último del extracto o, si se importó poco después, la víspera de importarlo.
     Con todo apuntado a mano (o con Revolut automático) no falta nada. */
  function bancoHasta(){ return deUna("banco",bancoHasta1); }
  function bancoHasta1(){
    var hoy=dayKey(Date.now()), I=state.gImp, u="";
    if(state.auto&&state.auto.on) return hoy;
    state.gastos.forEach(function(g){ var d=g.d0||g.d; if(d>u&&!gManual(g)&&g.t!=="NOTIF") u=d; });
    if(I&&I.to>u) u=I.to;
    if(!u) return hoy;
    if(I&&I.at){ var v=addDays(dayKey(I.at),-1); if(v>u&&dayDiff(v,u)<=5) u=v; }
    if(u>=hoy) return hoy;
    var a={}, n=0; state.gastos.forEach(function(g){ if(gManual(g)&&g.d>u&&g.d<=hoy&&!a[g.d]){ a[g.d]=1; n++; } });
    return n>=5&&n>=dayDiff(hoy,u)*.4?hoy:u;   // si desde entonces se apunta a mano casi a diario, tampoco falta nada
  }
  /* Hasta qué día del mes m se sabe lo gastado: hoy (o el último del mes) o, si el extracto se ha quedado 4 días atrás o más, hasta donde llega
     (0, nada). Dar por «sin gastos» los días que aún no se han traído engaña en las medias, las comparaciones y la previsión. */
  function diaSabido(m){
    var hoy=dayKey(Date.now()), fin=m===ym()?hoy:finMes(m), u=bancoHasta();
    return u>fin||dayDiff(fin,u)<4?+fin.slice(8):u.slice(0,7)<m?0:+u.slice(8);
  }
  function primerDia(){ return deUna("primero",function(){ var p=state.gImp&&state.gImp.from||"9999"; state.gastos.forEach(function(g){ if(g.d<p) p=g.d; }); return p; }); }
  function mesEntero(m){ return diaSabido(m)>=daysIn(m)&&primerDia()<=m+"-05"; }   // el primer mes suele empezar a medias
  function mesHasta(m,d){ return d?gMonthData(m,d):{out:0,inn:0,byC:{},byM:{},items:[],ex:[]}; }
  // un mes frente al anterior, con los mismos días: {a: este, p: el anterior, d: hasta qué día (0, enteros)}; null si no hay con qué comparar
  function frente(m){
    var pm=addMonths(m,-1), n=daysIn(m), d=diaSabido(m), par=d<n&&d<daysIn(pm), P;
    if(!d||primerDia()>pm+"-05") return null;
    P=gMonthData(pm,par?d:0); return P.items.length?{a:gMonthData(m,par?d:0),p:P,d:par?d:0}:null;
  }

  /* Notas a boli: como quien repasa el ticket con un boli en la mano. Una sola, y solo si ese día hubo algo que contar.
     nota(día) → {t: lo que dice, i: el gasto que se rodea, s: se subraya el total} */
  var ORD=["","","segunda","tercera","cuarta","quinta","sexta","séptima","octava","novena","décima"], NUM=["","un","dos","tres","cuatro","cinco","seis","siete","ocho","nueve","diez"];
  function gClave(g){ return gKey(g.desc)||g.desc; }
  function gVago(g){ return !!g.cat&&gManual(g)&&g.desc===gcat(g.cat).n; }   // apuntado solo con la categoría: no se sabe dónde fue
  function notaDatos(){   // una vez por repintado: los gastos de cada comercio (de lo más nuevo a lo más viejo), lo más caro y el día más caro
    var R=DIA, N={por:{},fx:{},dias:{},caro:null,dia:0,n:0,prim:"9999",hasta:bancoHasta()}, i;
    R.fx.forEach(function(x){ N.fx[x.k]=x; });
    state.gastos.forEach(function(g){ if(g.k==="in"||gInv(g)||gCat(g)==="excl") return; var k=gClave(g); (N.por[k]=N.por[k]||[]).push(g); N.prim=g.d; if(!N.fx[k]) N.dias[g.d]=(N.dias[g.d]||0)+gVal(g); });
    for(i=1;i<=R.n;i++){ var fj=0; R.D[i].l.forEach(function(it){ if(it.v<=0) return; N.n++; if(N.fx[gClave(it.g)]) fj+=it.v; else if(!N.caro||it.v>N.caro.v) N.caro=it; });
      if(R.D[i].t>(N.dia?R.D[N.dia].t:0)){ N.dia=i; N.fj=fj; } }
    if(N.dia&&N.fj>R.D[N.dia].t*.4) N.dia=0;   // el día del alquiler siempre gana: no dice nada
    return N;
  }
  function nota(d){
    var R=DIA, l=R.D[d].l, key=diaKey(d), N=R.nt||(R.nt=notaDatos()), i, j, c, k, p, v;
    var ent=0, mes=0; state.income.forEach(function(e){ var x=conv(e.amount,e.cur)||0; if(e.month===R.m) mes+=x; if(e.d===key) ent=Math.max(ent,x); });
    var cobro=ent>0&&ent>=mes*.4;
    if(!l.length){
      if(cobro) return {t:"Día de cobro"};
      if(key>N.hasta) return null;
      for(c=0,i=d;i>0&&!R.D[i].l.length;i--) c++;
      return c<2?null:{t:c===2?"Dos días seguidos sin gastar":(NUM[c]?may(NUM[c]):c)+" días sin soltar un euro"};
    }
    // dos cobros iguales, en el mismo sitio y el mismo día
    for(i=0;i<l.length;i++) for(j=i+1;j<l.length;j++) if(l[i].v>=5&&Math.abs(l[i].v-l[j].v)<.005&&l[i].c!=="mov"&&!gManual(l[i].g)&&gClave(l[i].g)===gClave(l[j].g)) return {t:"¿Te lo han cobrado dos veces?",i:j};
    // un cobro fijo que sube
    for(i=0;i<l.length;i++){ k=gClave(l[i].g); p=N.por[k]; j=p?p.indexOf(l[i].g):-1;
      if(N.fx[k]&&N.fx[k].antes&&p[j+1]){ v=l[i].v-gVal(p[j+1]); if(v>=.3) return {t:state.priv?"Ha subido":"Ha subido "+money(v,v%1<.005?0:2),i:i}; } }
    if(R.lim&&R.c[d]>R.lim&&R.c[d-1]<=R.lim) return {t:"Aquí pasaste el límite",s:1};
    i=l.indexOf(N.caro); if(i>-1&&N.n>=8) return {t:"Lo más caro del mes"+(R.cur&&d<R.n-2?", de momento":""),i:i};
    if(cobro) return {t:"Día de cobro"};
    for(i=0;i<l.length;i++) if(l[i].v<0) return {t:"Esto te lo han devuelto",i:i};
    // la primera vez en un sitio, si ya hay historia para saberlo; y las que ya van unas cuantas
    for(i=0;i<l.length;i++){ k=gClave(l[i].g); p=N.por[k]; if(k.charAt(0)==="@"||!p||l[i].v<8||p[p.length-1]!==l[i].g||gVago(l[i].g)||dayDiff(N.prim,key)<90) continue;
      v=gDesc(l[i].g); return {t:"Primera vez en "+(v.length<=17?v:"este sitio"),i:i}; }
    // lo que se sale de lo normal: un récord en un sitio, un fin de semana caro o ir muchas más veces que de costumbre
    for(i=0;i<l.length;i++){ k=gClave(l[i].g); p=N.por[k]; if(k.charAt(0)==="@"||N.fx[k]||!p||l[i].v<15||gVago(l[i].g)) continue; j=p.indexOf(l[i].g); v=0; c=0;
      p.slice(j+1).forEach(function(g){ if(g.k!=="out") return; c++; v=Math.max(v,gVal(g)); }); if(c>=6&&l[i].v>v*1.2){ v=gDesc(l[i].g); return {t:"Tu récord en "+(v.length<=17?v:"este sitio"),i:i}; } }
    if(dDate(key).getDay()===0&&d>1){ var f=R.D[d].t+R.D[d-1].t, h=[]; for(j=1;j<=9;j++){ v=(N.dias[addDays(key,-7*j)]||0)+(N.dias[addDays(key,-7*j-1)]||0); if(v>0) h.push(v); }
      if(f>=40&&h.length>=5&&f>h.reduce(function(a,x){ return a+x; },0)/h.length*1.6) return {t:state.priv?"Finde caro":"Finde caro: "+money(f,0)}; }
    if(dayDiff(N.prim,key)>=60) for(i=0;i<l.length;i++){ k=gClave(l[i].g); p=N.por[k]; if(k.charAt(0)==="@"||N.fx[k]||!p) continue; var w=0, antes=0, w0=addDays(key,-6), h0=addDays(w0,-84), visto={};   // días distintos, no compras
      p.forEach(function(g){ if(g.d>key||g.d<h0||g.k!=="out"||visto[g.d]) return; visto[g.d]=1; if(g.d>=w0) w++; else antes++; });
      if(w>=3&&w>antes/12*1.8) return {t:"La "+(ORD[w]||w+".ª")+" en una semana",i:i}; }
    if(N.dia===d&&N.n>=8&&l.length>1) return {t:R.cur&&d<R.n-2?"De momento, el día más caro":"El día más caro del mes",s:1};
    return null;
  }
  var ARO='<svg class="aro" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M88 9C72 2 34 0 14 8C-2 15 0 30 22 35C48 41 88 38 97 25C103 14 80 4 52 3"/></svg>',
      RAYA='<svg class="raya" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 5C28 2 66 2 98 4C72 5 40 7 16 10"/></svg>';
  function boli(t,d){ return '<p class="boli" style="--g:'+(((d||3)*37%5-2)*.55-1).toFixed(2)+'deg"><span>'+esc(t)+'</span></p>'; }

  /* El cierre de un mes: lo que entró, lo que se gastó y lo que queda en el bolsillo. Es el ticket de un mes acabado y, hasta que haya
     gastos nuevos, el del mes que empieza: con lo que falta por hacer. Sin nada pendiente, sello. */
  function mejorPeor(m,M,inc){   // cómo ha sido frente a los demás meses del año; si no destaca, frente al anterior
    var y=m.slice(0,4), l=[], i, pm=addMonths(m,-1), F=mesEntero(m)?frente(m):null, P=F?F.p.out:0, dif=M.out-P; if(!mesEntero(m)) return "";   // con días por traer no se sabe
    for(i=1;i<=12;i++){ var x=y+"-"+String(i).padStart(2,"0"), o=x===m?M.out:x<ym()&&mesEntero(x)?gMonthData(x).out:0, e=monthIncome(x)||0; if(o>0) l.push({m:x,o:o,q:e>0?e-o:null}); }
    if(l.length>=4){ var q=l.filter(function(x){ return x.q!=null; }).sort(function(a,z){ return z.q-a.q; }), o2=l.slice().sort(function(a,z){ return z.o-a.o; });
      if(inc>0&&q.length>=4&&q[0].m===m&&q[0].q>0) return "Tu mejor mes de "+y;
      if(o2[0].m===m) return "El mes más caro de "+y;
      if(o2[o2.length-1].m===m) return "El mes más barato de "+y; }
    if(!(P>0)) return "";
    return Math.abs(dif)<P*.03?"Casi clavado a "+MONTHS[+pm.slice(5)-1]:(state.priv?"":money(Math.abs(dif),0)+" ")+(dif>0?"más":"menos")+" que en "+MONTHS[+pm.slice(5)-1];
  }
  function sello(a,b){ return '<svg class="sello" viewBox="0 0 168 74" aria-hidden="true"><defs><filter id="gasta" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="11" result="r"/><feColorMatrix in="r" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.35"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>'+
    '<g filter="url(#gasta)"><rect x="4" y="4" width="160" height="66" rx="9" fill="none" stroke="currentColor" stroke-width="4.5"/><rect x="11" y="11" width="146" height="52" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="84" y="40" text-anchor="middle" font-size="24.5" font-weight="800" letter-spacing="2">'+esc(a)+'</text><text x="84" y="56" text-anchor="middle" font-size="12.5" font-weight="700" letter-spacing="2.2">'+esc(b)+'</text></g></svg>'; }
  function pendientes(m){   // lo que falta para dar el mes por cerrado y para empezar el siguiente
    var F=[], h=bancoHasta(), fin=finMes(m), n=gPending().length, cur=ym(); if(m!==addMonths(cur,-1)) return F;
    if(h<fin) F.push({t:"Traer gastos desde el "+(addDays(h,1).slice(0,7)===m?"día "+(+addDays(h,1).slice(8)):diaMes(addDays(h,1))),f:function(){ openTraer(h); }});
    if(n) F.push({t:"Clasificar "+pl(n,"comercio","comercios"),f:openWizard});
    if(DIA.cur&&!state.income.some(function(e){ return e.month===cur; })&&state.income.some(function(e){ return e.month===m; })) F.push({t:"Apuntar lo que entra en "+MONTHS[+cur.slice(5)-1],f:function(){ repiteIngresos(cur); }});
    return F;
  }
  var selloDe="";   // el mes que se ha visto con cosas pendientes: al quedar limpio, se sella
  function cierre(el,m){
    var M=gMonthData(m), inc=monthIncome(m)||0, S=sumFlows(monthFlows(m)), q=inc-M.out, F=pendientes(m), nt=mejorPeor(m,M,inc), n=daysIn(m), quiet=0, c=cumul(M,m).day, h=bancoHasta(), i;
    for(i=1;i<=n&&m+"-"+String(i).padStart(2,"0")<=h;i++) if(Math.abs(c[i])<.005) quiet++;
    function fila(k,v,f){ return '<li><button type="button" data-f="'+f+'"><span class="n">'+esc(k)+'</span><span class="a">'+esc(v)+'</span></button></li>'; }
    el.innerHTML='<div class="tk-h"><b>Así acabó '+esc(nomMes(m))+'</b></div><ul>'+(inc>0?fila("Entró",money(inc,2),"inc"):"")+fila("Gastaste",money(M.out,2),"gas")+
        (inc>0?"":fila("Al día, de media",money(M.out/(diaSabido(m)||n),2),"gas"))+(quiet>2?fila("Días sin gastar",String(quiet),"dias"):"")+'</ul>'+
      (inc>0?'<div class="tk-t"><span>'+(q<0?"Gastaste de más":"Al bolsillo")+(diaSabido(m)<n?'<small>de momento</small>':S.in>0&&q>0&&S.in<=q?'<small>'+esc(money(S.in,0))+', ya invertidos</small>':'')+'</span><b>'+esc(money(Math.abs(q),2))+'</b></div>':'')+
      (F.length?(nt?boli(nt,n-2):'')+'<div class="falta"><p>'+(DIA.cur?"Para empezar "+esc(MONTHS[+DIA.m.slice(5)-1]):"Falta")+'</p>'+F.map(function(x,j){ return '<button type="button" data-p="'+j+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 5C9 3.7 15 4.2 19.7 4.4C20.3 9 20 14.4 19.5 19.4C14.2 20.2 9 20.3 4.5 19.6C3.7 15 3.9 9.4 4.4 4.1"/></svg><span>'+esc(x.t)+'</span></button>'; }).join("")+'</div>':
        '<div class="pie">'+sello("CERRADO",n+" "+MONTHS[+m.slice(5)-1].slice(0,3).toUpperCase()+" "+m.slice(0,4))+(nt?boli(nt,n-2):'')+'</div>');
    // el sello cae una vez: al terminar de cerrar el mes, no cada vez que se repinta
    el.classList.add("cie"); el.classList.toggle("golpe",!F.length&&selloDe===m&&!still()); selloDe=F.length?m:"";
    el.querySelectorAll("[data-f]").forEach(function(b){ b.addEventListener("click",function(){ if(b.dataset.f==="inc"){ incMonth=m; showTab("ingresos"); } else if(b.dataset.f==="dias"){ if(DIA.cur){ gMonth=m; renderGastos(); foldAll(); } $("gMain").scrollIntoView({behavior:still()?"auto":"smooth",block:"start"}); } else pgLista(m); }); });
    el.querySelectorAll("[data-p]").forEach(function(b){ b.addEventListener("click",function(){ F[+b.dataset.p].f(); }); });
  }

  /* Lo que entra todos los meses, apuntado de una vez. Si el mes pasado hubo algo suelto (una paga extra, una venta), se pregunta qué se repite. */
  function repiteIngresos(m){
    var pk=addMonths(m,-1), l=state.income.filter(function(e){ return e.month===pk; }), an=addMonths(pk,-1);
    function fijo(e){ return state.income.some(function(x){ return x.month===an&&gNorm(x.concept)===gNorm(e.concept); }); }
    function pon(que){ var add=que.map(function(e){ var o={id:uid(),month:m,concept:e.concept,amount:e.amount,cur:e.cur}; if(e.d){ var dm=addMonths(e.d.slice(0,7),1); o.d=dm+"-"+String(Math.min(+e.d.slice(8),daysIn(dm))).padStart(2,"0"); } return o; });
      state.income=state.income.concat(add); save(); render(); toque("hecho");
      toast("Apuntado en "+MONTHS[+m.slice(5)-1],function(){ state.income=state.income.filter(function(x){ return add.indexOf(x)<0; }); save(); render(); }); }
    var hay=state.income.some(function(x){ return x.month===an; });
    if(l.length<2||!hay||l.every(fijo)){ pon(l); return; }
    var f=openSheet({title:"Lo que entra en "+MONTHS[+m.slice(5)-1],saveLabel:"Apuntar",
      body:'<p class="muted">Lo de '+esc(MONTHS[+pk.slice(5)-1])+'. Deja marcado lo que se repite.</p><div class="reps">'+l.map(function(e,i){ return '<label class="inline"><input type="checkbox" data-i="'+i+'"'+(fijo(e)?' checked':'')+'> <span class="n"></span><b>'+esc(money(e.amount,2,e.cur))+'</b></label>'; }).join("")+'</div>',
      onSave:function(fm){ var q=l.filter(function(e,i){ return fm.querySelector('[data-i="'+i+'"]').checked; }); if(!q.length) return "Marca al menos uno."; setTimeout(function(){ pon(q); },60); }});
    f.querySelectorAll(".reps .n").forEach(function(x,i){ x.textContent=l[i].concept; });
  }

  /* Traer los gastos que faltan: los pasos en Revolut y el botón para abrirlo. Al volver con el archivo (o al compartirlo) sigue solo. */
  function openTraer(h){
    h=h||bancoHasta(); var desde=diaMes(h), app=!!CAPT;
    var f=openSheet({title:"Traer los gastos",saveLabel:app?"Abrir Revolut":"Elegir el archivo",
      body:'<p class="lead">Tienes los de Revolut hasta el <b>'+esc(desde)+'</b>.</p>'+
        '<ol class="pasos"><li>En Revolut, entra en tu cuenta en euros, toca <b>···</b> y luego <b>Extracto</b>.</li>'+
        '<li>Elige <b>Excel</b> y el periodo: del '+esc(desde)+' a hoy.</li>'+
        '<li>'+(app?'Toca <b>Compartir</b> y elige Jxxvault. Lo demás va solo.':'Descárgalo y elígelo aquí.')+'</li></ol>',
      onSave:app?null:function(){ setTimeout(function(){ $("gasFile").click(); },60); },
      onSaveAsync:!app?null:function(){ extAt=Date.now(); return CAPT.abrirRevolut().then(function(){ return ""; },function(){ return "No encuentro Revolut en este móvil."; }); }});
    if(app){ var x=f.querySelector("[data-x]"); x.textContent="Ya tengo el archivo"; x.addEventListener("click",function(){ $("gasFile").click(); }); }
  }
