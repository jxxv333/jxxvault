  /* ---------- recurrentes ----------
     Lo que se repite: suscripciones, recibos, deudas a plazos e ingresos. Unos se reconocen solos por el extracto (gFixed, en 10-tickets.js) y
     otros los apunta la persona (state.rec): esos se anotan solos el día que toca (recSync) y, cuando llega el movimiento del banco, se queda
     el del banco (mergeAvisos, en 09b-automatico.js).
     state.rec: {id, n: nombre, v: importe en euros, k: "out" | "in" | "debt", day: día del mes, ev: cada cuántos meses, m0: desde qué mes, fin: último
     mes (las deudas), cat: categoría, acc: de qué cuenta, mk: con qué comercio del extracto se corresponde, sig: el ingreso cuenta en el mes
     siguiente, u: último mes ya apuntado, ic: su icono, si lo ha elegido}. Lo apuntado lleva rec: id (los gastos, además, t: "REC"). */
  var REC_EV=[[1,"Cada mes"],[2,"Cada 2 meses"],[3,"Cada 3 meses"],[6,"Cada 6 meses"],[12,"Cada año"]];
  function cleanRec(l){ return (Array.isArray(l)?l:[]).filter(function(r){ return r&&typeof r.n==="string"&&r.n.trim()&&+r.v>0&&isFinite(r.v)&&isYM(r.m0)&&+r.day>=1&&+r.day<=31&&/^(out|in|debt)$/.test(r.k)&&/^[a-z0-9]{4,30}$/.test(r.id); }).slice(0,200)
    .map(function(r){ var o={id:r.id,n:r.n.trim().slice(0,60),v:Math.round(+r.v*100)/100,k:r.k,day:Math.floor(+r.day),ev:[1,2,3,6,12].indexOf(+r.ev)>-1?+r.ev:1,m0:r.m0};
      if(isYM(r.fin)&&r.fin>=r.m0) o.fin=r.fin; if(isYM(r.u)) o.u=r.u; if(r.sig&&r.k==="in") o.sig=1;
      if(typeof r.cat==="string"&&/^[a-z0-9_]{1,24}$/.test(r.cat)) o.cat=r.cat; if(typeof r.acc==="string"&&r.acc.trim()) o.acc=r.acc.trim().slice(0,40); if(typeof r.mk==="string"&&r.mk) o.mk=r.mk.slice(0,80); if(icoVale(r.ic)) o.ic=r.ic;
      return o; }); }
  function recOf(id){ return id?state.rec.filter(function(r){ return r.id===id; })[0]||null:null; }
  function mDif(a,z){ return (+a.slice(0,4)-+z.slice(0,4))*12+(+a.slice(5)-+z.slice(5)); }
  function recToca(r,m){ var d=mDif(m,r.m0); return d>=0&&d%r.ev===0&&(!r.fin||m<=r.fin); }
  function recDia(r,m){ return m+"-"+String(Math.min(r.day,daysIn(m))).padStart(2,"0"); }
  function recProx(r){ var m=r.u&&r.u>=ym()?addMonths(r.u,1):ym(), i; if(m<r.m0) m=r.m0; for(i=0;i<13;i++,m=addMonths(m,1)) if(recToca(r,m)) return recDia(r,m); return ""; }   // el próximo día que toca, o "" si ya se ha acabado
  function recQuedan(r){ var d=recProx(r); return d&&r.fin?Math.floor(mDif(r.fin,d.slice(0,7))/r.ev)+1:0; }   // plazos que faltan
  function recCada(r){ var d=recProx(r)||recDia(r,r.m0); return r.ev===1?"Día "+r.day+" de cada mes":REC_EV.filter(function(e){ return e[0]===r.ev; })[0][1]+", el "+diaMes(d); }
  function aEur(v){ return state.cur==="EUR"?v:v/(rate()||1.15); }   // de la moneda en que se enseña a euros
  function recMes(fx){ return fx.reduce(function(s,x){ return s+x.v/(x.ev||1); },0); }   // lo que suman al mes (lo anual, entre doce)

  /* ---- apuntarlos el día que toca ---- */
  // un gasto que ya está y es ese: el mismo comercio a 12 días como mucho, o el mismo importe a 4
  function recEs(r,g,d){ if(g.k!=="out"||(g.rec&&g.rec!==r.id)||gInv(g)) return false; var k=gKey(g.desc)||g.desc, dd=dayDiff(g.d0||g.d,d), v=g.ccy==="EUR"&&g.my==null?g.amt:aEur(gVal(g));
    return g.rec===r.id?dd<=15:(k===r.mk||k===(gKey(r.n)||r.n))&&dd<=12?!MULTI.test(k)||Math.abs(v-r.v)<=r.v*.25:dd<=4&&Math.abs(v-r.v)<.005; }
  function recPon(r,m){
    var d=recDia(r,m), x, hay;
    if(r.k==="in"){ var mc=r.sig?addMonths(m,1):m, c=gNorm(r.n); hay=state.income.filter(function(e){ return e.month===mc&&(!e.rec||e.rec===r.id)&&(gNorm(e.concept)===c||e.cur==="EUR"&&Math.abs(e.amount-r.v)<.005&&e.d&&dayDiff(e.d,d)<=4); })[0];
      if(hay){ hay.rec=r.id; return null; }
      x={id:uid(),month:mc,concept:r.n.slice(0,40),amount:r.v,cur:"EUR",d:d,rec:r.id}; state.income.push(x); return ["income",x]; }
    hay=state.gastos.filter(function(g){ return recEs(r,g,d); })[0]; if(hay){ hay.rec=r.id; return null; }
    x={id:"r"+uid(),d:d,desc:r.n,amt:r.v,ccy:"EUR",t:"REC",k:"out",rec:r.id}; if(r.cat) x.cat=r.cat; state.gastos.push(x); return ["gastos",x];
  }
  function recSync(){   // al entrar, al volver otro día y al añadir uno: apunta lo que ya tocaba. Lo que se borra no vuelve (u)
    var hoy=dayKey(Date.now()), cur=ym(), l=[], n=0;
    state.rec.forEach(function(r){ var m=r.u?addMonths(r.u,1):r.m0; if(m<addMonths(cur,-12)) m=addMonths(cur,-12);
      for(;m<=cur;m=addMonths(m,1)){ if(!recToca(r,m)) continue; if(recDia(r,m)>hoy) break; var x=recPon(r,m); r.u=m; n++; if(x) l.push(x); } });
    if(n){ sortGastos(); save(); } return l;
  }
  function recAvisa(l){ if(!l.length) return; var x=l[0];
    toast(l.length===1?(x[1].concept||x[1].desc)+", apuntado":l.length+" recurrentes apuntados",function(){ l.forEach(function(q){ state[q[0]]=state[q[0]].filter(function(y){ return y!==q[1]; }); }); save(); render(); }); }
  var recHoy=""; document.addEventListener("visibilitychange",function(){ var h=dayKey(Date.now()); if(document.hidden||!started||reloading||recHoy===h) return; recHoy=h; var l=recSync(); if(l.length) render(); recAvisa(l); });
  // el movimiento del banco (o del aviso) sustituye al que se apuntó solo: se queda con el nombre, la categoría y las fotos que tenía
  function recUne(c,g){ var r=recOf(c.rec), k=gKey(g.desc)||g.desc;
    ["n","nt","cat","my","tk"].forEach(function(f){ if(c[f]!=null&&g[f]==null) g[f]=c[f]; }); if(!g.n&&(gKey(c.desc)||c.desc)!==k) g.n=c.desc; g.rec=c.rec;
    if(r){ r.mk=k; if(g.ccy==="EUR"&&g.amt>0) r.v=Math.round(g.amt*100)/100; } }

  /* lo reconocido por el extracto y lo que ha puesto la persona, sin repetir (lo llama gFixed) */
  function conRec(out,m){
    var cur=m===ym(); out.forEach(function(x){ x.toca=true; x.ev=1; });
    state.rec.forEach(function(r){ if(r.k==="in") return; var toca=recToca(r,m), ks=[r.mk,gKey(r.n)||r.n], o=null, d=recDia(r,m), g, px=cur?recProx(r):"";
      out.forEach(function(x){ if(!o&&!x.r&&ks.indexOf(x.k)>-1&&(!MULTI.test(x.k)||Math.abs(x.v-(conv(r.v,"EUR")||0))<=x.v*.25)) o=x; });
      if(!toca&&!px&&!o) return;
      g=toca?delMes(m).filter(function(y){ return recEs(r,y,d); })[0]:null; if(toca&&!g&&r.u>=m){ toca=false; if(!px) return; }   // apuntado y borrado: ese mes no cuenta
      var x=o||{k:ks[0]||ks[1],antes:0}; if(!o) out.push(x);
      x.r=r; x.n=r.n; x.v=conv(r.v,"EUR")||0; x.day=r.day; x.ev=r.ev; x.toca=toca||(!!o&&!!o.last); x.c=r.cat||(o?o.c:gClassify(r.n,"")); x.deb=r.k==="debt"; x.g=g||(o?o.g:{desc:r.n,amt:r.v,d:d,k:"out",ccy:"EUR",cat:r.cat}); 
      if(g){ x.last=true; x.paid=+g.d.slice(8); } else if(!o){ x.last=false; x.paid=0; }
      var mk=gMarca(x.g); x.sub=!x.deb&&(x.c==="subs"||!!(mk&&mk[3])&&x.c!=="hogar"); });
    return out.sort(function(a,z){ return z.v-a.v; });
  }
  function recIn(m){ return state.rec.filter(function(r){ return r.k==="in"&&recToca(r,m)&&!(r.u>=m); }); }   // los ingresos que aún tienen que entrar

  /* ---- elegirlos de lo que ya se pagó el mes pasado ----
     Una línea por comercio e importe («Amazon» es muchas cosas). sug: 2, seguramente se repite (sale marcado); 1, puede; 0, lo demás. x: el recurrente
     que ya es. Lo que se paga más de tres veces en el mes (el súper, el bar) no sale. Si el extracto se quedó a medias, los días que faltan se miran en
     el mes anterior: así no se echa de menos lo que se cobra a final de mes. */
  function mesNom(m){ return mDif(ym(),m)<12?MONTHS[+m.slice(5)-1]:ymLabel(m); }
  var RFIJO=/\b(gym|gimnasio|basic ?fit|mcfit|altafit|anytime fitness|sanitas|adeslas|seguros?|academia|cuota|hipoteca|prestamo|prime)\b/;
  function recLista(m){
    var by={}, l=[], pm=addMonths(m,-1);
    var hay={}, sab=diaSabido(m), de=delMes(m); de.forEach(function(g){ hay[gKey(g.desc)||g.desc]=1; });
    if(sab<daysIn(m)) de=de.concat(delMes(pm).filter(function(g){ return +g.d.slice(8)>sab&&!hay[gKey(g.desc)||g.desc]; }));
    de.forEach(function(g){ var c=gCat(g), v=gVal(g), k=gKey(g.desc)||g.desc; if(g.k!=="out"||gInv(g)||c==="excl"||!(v>0)) return;
      var o=by[k]||(by[k]=[]), y=o.filter(function(z){ return casi(z.v,v); })[0]; o.tot=(o.tot||0)+1; if(y) y.n++; else o.push({g:g,k:k,c:c,v:v,n:1,d:g.d0||g.d}); });
    Object.keys(by).forEach(function(k){ var multi=MULTI.test(k); if(by[k].tot>3&&!multi) return;
      by[k].forEach(function(o){ var mk=gMarca(o.g), rep=delMes(addMonths(o.g.d.slice(0,7),-1)).some(function(g){ return g.k==="out"&&(gKey(g.desc)||g.desc)===k&&casi(gVal(g),o.v); });
        o.nom=gDesc(o.g); o.sug=state.gFixR[k]==="no"||o.n>1?0:o.c==="subs"||mk&&mk[3]||RFIJO.test(gNorm(o.nom))||!multi&&gSuggest(o.g.desc,"")==="hogar"&&!/brico|bauhaus|ferreteria/.test(k)||rep&&!GLIBRE[o.c]?2:rep||o.c==="hogar"&&!multi?1:0; l.push(o); }); });
    gFixed(ym()).forEach(function(x){ var b=null; l.forEach(function(o){ if(o.k===x.k&&!o.x&&(!b||Math.abs(o.v-x.v)<Math.abs(b.v-x.v))) b=o; }); if(b&&(!MULTI.test(x.k)||Math.abs(b.v-x.v)<=x.v*.25)) b.x=x; });
    state.income.forEach(function(e){ if(e.month!==m||!(e.amount>0)) return; var n=gNorm(e.concept);
      l.push({e:e,v:conv(e.amount,e.cur),n:1,d:e.d||m+"-01",nom:e.concept,sug:state.income.some(function(y){ return y.month===pm&&gNorm(y.concept)===n; })?2:0,x:recOf(e.rec)||state.rec.filter(function(r){ return r.k==="in"&&gNorm(r.n)===n; })[0]}); });
    return l.sort(function(a,z){ return z.sug-a.sug||z.v-a.v; });
  }
  function recMesDe(){ var m=ym(), i; for(i=1;i<4;i++) if(recLista(addMonths(m,-i)).length) return addMonths(m,-i); return ""; }   // el mes pasado o, si está vacío, el último con algo
  // la línea que lleva a la lista: dice lo que parece fijo y aún no está
  function recBoton(){ var m=recMesDe(); if(!m) return ""; var l=recLista(m).filter(function(o){ return o.sug===2&&!o.x; }), n=l.length;
    l.sort(function(a,z){ return (a.e?1:0)-(z.e?1:0)||a.v-z.v; });   // antes las suscripciones pequeñas, que son las que se olvidan
    return '<button type="button" class="rqb" data-eli="'+m+'"><span><b>Elegir de '+esc(mesNom(m))+'</b><small>'+(n?(n===1?"Parece fijo: ":"Parecen fijos: ")+esc(l.slice(0,3).map(function(o){ return o.nom; }).join(", ")+(n>3?"…":"")):"Marca lo que se repite")+'</small></span><svg aria-hidden="true"><use href="#i-chev"/></svg></button>'; }
  function recBotonVa(el){ var b=el.querySelector("[data-eli]"); if(b) b.addEventListener("click",function(){ openElige(b.dataset.eli); }); }
  function openElige(m){
    var l=recLista(m), h="";
    function fila(o){ var i=l.indexOf(o), on=!!o.x||o.sug===2; o.on=on; o.ev=1;
      return '<li><label><input type="checkbox" data-i="'+i+'"'+(on?' checked':'')+'>'+(o.e?INC_IC:gIco(o.g,o.c))+'<span class="info"><span class="n">'+esc(o.nom)+'</span><span class="s">'+(o.x?esc(o.x.r||o.e?recCada(o.x.r||o.x):"Día "+o.x.day+" de cada mes"):o.e&&!o.e.d?"Sin día":(o.d.slice(0,7)<m?may(diaMes(o.d)):"Día "+(+o.d.slice(8)))+(o.n>1?", "+pl(o.n,"pago","pagos"):""))+'</span></span></label>'+
        '<span class="a"><b>'+(o.e?"+":"")+esc(money(o.v,2))+'</b>'+(o.x?'':'<select data-ev="'+i+'" aria-label="Cada cuánto se repite '+esc(o.nom)+'"'+(on?'':' hidden')+'>'+REC_EV.map(function(e){ return '<option value="'+e[0]+'">'+e[1]+'</option>'; }).join("")+'</select>')+'</span></li>'; }
    [["Parece que se repiten",function(o){ return !o.x&&o.sug>0&&!o.e; }],["Lo demás",function(o){ return !o.x&&!o.sug&&!o.e; }],["Ingresos",function(o){ return !o.x&&o.e; }],["Ya están",function(o){ return o.x; }]].forEach(function(q){ var k=l.filter(q[1]); if(k.length) h+='<h3>'+q[0]+'</h3><ul>'+k.map(fila).join("")+'</ul>'; });
    var f=openSheet({title:"¿Qué se repite?",body:'<p class="muted rq-p">Lo que pagaste en '+esc(mesNom(m))+'. Se apuntará solo cada vez que toque.</p><div class="rq">'+h+'</div>',onSave:function(){
      var mas=l.filter(function(o){ return o.on&&!o.x; }), fuera=l.filter(function(o){ return !o.on&&o.x; }), rec=state.rec.slice(), fix=Object.assign({},state.gFixR), ids={}, cur=ym();
      if(!mas.length&&!fuera.length) return "Marca lo que se repite.";
      fuera.forEach(function(o){ var R=o.e?o.x:o.x.r; if(R) state.rec=state.rec.filter(function(y){ return y!==R; }); if(!o.e&&!(R&&MULTI.test(o.k))) state.gFixR[o.k]="no"; });
      mas.forEach(function(o){ var q=o.e||o.g, r={id:uid(),n:o.nom.slice(0,60),v:Math.round((o.e?q.cur==="EUR":q.ccy==="EUR"&&q.my==null)?(q.amount||q.amt)*100:aEur(o.v)*100)/100,k:o.e?"in":"out",day:+o.d.slice(8),ev:o.ev,m0:o.d.slice(0,7)}, d;
        r.u=addMonths(cur,-1); if(r.u<r.m0) r.u=r.m0; ids[r.id]=1; q.rec=r.id;   // lo de los meses de en medio, si lo hubo, ya está en el extracto
        if(o.e){ if(r.m0<m) r.sig=1; } else { r.mk=o.k; if(o.c!=="sin") r.cat=o.c; if(state.gFixR[o.k]==="no") delete state.gFixR[o.k];
          d=recDia(r,cur); if(recToca(r,cur)&&!gManual(q)&&bancoHasta()>=addDays(d,5)&&!state.gastos.some(function(g){ return recEs(r,g,d); })) r.u=cur; }   // el extracto ya ha pasado de ese día y no está: este mes no ha llegado
        state.rec.push(r); });
      save(); var puestos=recSync(); toque("hecho");
      setTimeout(function(){ toast(mas.length?(mas.length===1?mas[0].nom+", añadido":mas.length+" recurrentes añadidos"):fuera.length===1?fuera[0].nom+" ya no se repite":fuera.length+" quitados",function(){
        state.rec=rec; state.gFixR=fix; ["gastos","income"].forEach(function(k){ state[k]=state[k].filter(function(x){ return !puestos.some(function(y){ return y[1]===x; }); }); state[k].forEach(function(x){ if(ids[x.rec]) delete x.rec; }); }); save(); render(); }); },60); }});
    function cuantos(){ var n=l.filter(function(o){ return o.on&&!o.x; }).length; f.querySelector("button[type=submit]").textContent=n?"Añadir "+n:"Guardar"; }
    f.querySelectorAll("[data-i]").forEach(function(c){ c.addEventListener("change",function(){ var o=l[+c.dataset.i], s=f.querySelector('[data-ev="'+c.dataset.i+'"]'); o.on=c.checked; if(s) s.hidden=!o.on; toque("paso"); cuantos(); }); });
    f.querySelectorAll("[data-ev]").forEach(function(s){ s.addEventListener("change",function(){ l[+s.dataset.ev].ev=+s.value; }); });
    cuantos(); return f;
  }

  /* ---- la página ---- */
  function pgFijos(){ openPg({k:"fijos",t:"Recurrentes",add:{l:"Añadir uno",f:function(){ openRec(); }},draw:function(box){
    var fx=gFixed(gMonth), cur=gMonth===ym(), inn=cur?state.rec.filter(function(r){ return r.k==="in"&&recProx(r); }):[], p=cur&&fx.length?proximos(fx)[0]:null, n=daysIn(gMonth), h="";
    if(!fx.length&&!inn.length){ var el=recBoton(); box.innerHTML='<p class="lead">'+(el?"Marca lo que se cobra todos los meses y se apuntará solo el día que toque.":"Lo que se cobra todos los meses sale aquí solo cuando aparece en tu extracto. También puedes añadirlo tú: se apuntará el día que toque.")+'</p>'+el+'<div class="actions"><button type="button" class="btn'+(el?"":" primary")+'" data-rec>Añadir uno</button></div>'; recBotonVa(box); box.querySelector("[data-rec]").addEventListener("click",function(){ openRec(); }); return; }
    if(p) h='<div class="pg-hero">'+fecha(p.d)+'<div class="htx"><p class="hl">Próximo cobro, '+esc(enDias(p.d))+'</p><div class="big"></div><p class="chg"></p></div></div>';
    else if(fx.length) h='<div class="pg-fig"><p class="hl">Fijos de '+esc(mesTxt(gMonth))+'</p><div class="big"></div><p class="chg"></p></div>';
    if(fx.length) h+='<div class="mreg" aria-hidden="true">'+gxMes(n,cur?new Date().getDate():0,fx.filter(function(x){ return x.toca; }).map(function(x){ return {d:Math.min(n,x.last?x.paid:x.day),v:state.priv?1:x.v,ya:x.last}; }))+
      '<span class="mrl">'+[1,5,10,15,20,25,n].map(function(d){ return '<small style="left:'+((d-.5)/n*100).toFixed(2)+'%">'+d+'</small>'; }).join("")+'</span></div>';
    box.innerHTML=h+(cur?recBoton():"")+'<div id="gFix"></div>'; recBotonVa(box);
    if(fx.length){ bigMoney(box.querySelector(".big"),p?p.x.v:recMes(fx)); box.querySelector(".chg").textContent=p?p.x.n:money(recMes(fx)*12,0)+" al año"; }
    renderFixed(fx,inn);
  }}); }
  function renderFixed(fx,inn){
    var isCur=gMonth===ym(), dom=new Date().getDate(), tot=recMes(fx), pend=isCur?fx.filter(porCobrar):[], sp=pend.reduce(function(s,x){ return s+x.v; },0), all=[];
    var h=!isCur||!fx.length?"":'<div class="kpis"><div class="kpi"><span class="k">Al mes</span><span class="v">'+esc(money(tot,0))+'</span><span class="hint">'+esc(money(tot*12,0))+' al año</span></div><div class="kpi"><span class="k">Falta por cobrar</span><span class="v">'+(pend.length?esc(money(sp,0)):"Nada")+'</span><span class="hint">'+(pend.length?pl(pend.length,"cobro","cobros"):"este mes")+'</span></div></div>';
    function row(ic,n,s,v,q,cls,x){ all.push(x); return '<li class="'+cls+'"><button type="button" class="frow">'+ic+'<span class="info"><span class="n">'+esc(n)+'</span><span class="s">'+esc(s)+'</span></span><span class="a">'+esc(v)+'<small>'+esc(q)+'</small></span></button></li>'; }
    [["Suscripciones",fx.filter(function(x){ return x.sub; })],["Otros fijos",fx.filter(function(x){ return !x.sub&&!x.deb; })],["Deudas",fx.filter(function(x){ return x.deb; })]].forEach(function(q){ var l=q[1]; if(!l.length) return;
      h+='<div class="fixg"><h2>'+q[0]+'</h2><span>'+esc(money(recMes(l),2))+' al mes</span></div>';
      l.sort(function(a,z){ return (a.last?1:0)-(z.last?1:0)||a.day-z.day; });
      h+='<ul class="fix">'+l.map(function(x){ var q, d=x.day-dom, late=isCur&&x.toca&&!x.last&&d<-2&&d>=-10, s=x.r?recCada(x.r):"Día "+x.day+" de cada mes", nq=x.deb?recQuedan(x.r):0;
        if(x.r&&x.r.acc) s+=", "+x.r.acc; if(x.antes) s+=". Antes, "+money(x.antes,2);
        if(x.toca&&x.last) q="cobrado el "+x.paid; else if(!isCur) q="no llegó"; else if(!x.toca) q=x.r&&recProx(x.r)?enDias(recProx(x.r)):""; else q=d<-10?"no ha llegado":late?"aún no":enDias(fijoDia(x,gMonth));
        if(nq) s+=". Faltan "+pl(nq,"cuota","cuotas");
        return row(gIco(x.g,x.c,"",x.r),x.n,s,money(x.v,2),q,x.toca&&x.last?"ok":late?"late":"",x); }).join("")+'</ul>'; });
    if(inn.length) h+='<div class="fixg"><h2>Ingresos</h2><span>'+esc(money(conv(inn.reduce(function(s,r){ return s+r.v/r.ev; },0),"EUR"),2))+' al mes</span></div><ul class="fix">'+inn.map(function(r){ return row(INC_IC,r.n,recCada(r)+(r.acc?", "+r.acc:""),"+"+money(conv(r.v,"EUR"),2),enDias(recProx(r)),"ent",r); }).join("")+'</ul>';
    $("gFix").innerHTML=h;
    $("gFix").querySelectorAll(".frow").forEach(function(b,i){ b.addEventListener("click",function(){ if(all[i].m0) openRec(all[i]); else openFijo(all[i]); }); });
  }

  // ficha de un gasto que se repite: lo que cuesta al año, cuándo vuelve, lo que falta si es una deuda y lo que se ha ido cobrando
  function openFijo(x){
    var R=x.r, r=state.gFixR[x.k], ev=x.ev||1, l=state.gastos.filter(function(g){ return g.k==="out"&&!gInv(g)&&(R&&g.rec===R.id||(gKey(g.desc)||g.desc)===x.k&&(!(r>0||R)||!MULTI.test(x.k)||Math.abs(gVal(g)-x.v)<=x.v*0.25)); }).sort(function(a,z){ return a.d<z.d?1:a.d>z.d?-1:0; }), y=addMonths(ym(),-12), ult=l.filter(function(g){ return g.d.slice(0,7)>y; });
    var isCur=gMonth===ym(), prox=R?recProx(R):isCur?fijoDia(x,porCobrar(x)?gMonth:addMonths(gMonth,1)):"", v12=l.slice(0,12), nq=R&&x.deb?recQuedan(R):0;
    var f=openSheet({head:icoHead(gIco(x.g,x.c,"lg",R)),
      body:'<div class="gh"><b class="gh-v">'+esc(money(x.v,2))+'</b><span class="gh-s">'+(ev===1?"al mes":low1(REC_EV.filter(function(e){ return e[0]===ev; })[0][1]))+', '+esc(money(x.v*12/ev,x.v*12/ev<1000?2:0))+' al año</span></div>'+
        '<div class="rstats">'+(prox?statRow("Próximo cobro",may(enDias(prox)),R&&R.acc||""):"")+(nq?statRow("Queda por pagar",money(nq*x.v,0),pl(nq,"cuota","cuotas")+", hasta "+ymLabel(R.fin)):"")+(x.antes?statRow("Ha subido",signed(x.v-x.antes,2),"antes, "+money(x.antes,2),"down"):"")+(ult.length?statRow("Pagado en 12 meses",money(ult.reduce(function(s,g){ return s+gVal(g); },0),2),pl(ult.length,"cobro","cobros")):"")+'</div>'+
        '<div class="fxb"><button type="button" class="btn" id="fx-ed">Cambiar</button><button type="button" class="tlink" id="fx-no">'+(R?"Dejar de repetirlo":"No es un gasto fijo")+'</button></div>'+
        '<ul class="flist fijo-l">'+v12.map(function(g){ return '<li><button type="button"><span>'+esc(dLabel(g.d,true))+'</span><b>'+esc(money(gVal(g),2))+'</b></button></li>'; }).join("")+'</ul>'});

    f.querySelector("#sheetTitle").textContent=x.n; icoWire(f,x.g,x.c,x.n,R);
    f.querySelectorAll(".fijo-l button").forEach(function(b,i){ b.addEventListener("click",function(){ openGasto(v12[i]); }); });
    f.querySelector("#fx-ed").addEventListener("click",function(){ openRec(R,R?null:{n:x.n,v:aEur(x.v),d:prox||fijoDia(x,ym()),cat:x.c,mk:x.k,ya:x.last&&isCur}); });
    f.querySelector("#fx-no").addEventListener("click",function(){ if(R) borrar(function(){ recQuita(R); }); else ponFijo(x.k,"no",x.n); });
  }
  function recQuita(r){ state.rec=state.rec.filter(function(x){ return x!==r; }); save(); }

  /* ---- añadir o cambiar uno ----
     pre: lo que ya se sabe {n, v, d: día, cat, mk, k, ya: el de este mes ya está pagado, g: el gasto del que sale} */
  function openRec(r,pre){
    pre=pre||{}; var k=r?r.k:pre.k||"out", sel=r?r.cat||null:pre.cat&&pre.cat!=="sin"&&pre.cat!=="excl"?pre.cat:null, acc=r?r.acc||"":"", cs=state.banks.map(function(b){ return b.name; }).filter(function(n,i,a){ return n&&a.indexOf(n)===i; }), d0=r?recProx(r)||recDia(r,r.m0):pre.d||dayKey(Date.now()); if(acc&&cs.indexOf(acc)<0) cs.push(acc);
    var f=openSheet({title:r?"Cambiar":"Nuevo recurrente",saveLabel:r?"Guardar":"Añadir",
      body:(r||pre.n?"":recBoton())+'<div class="seg fit" data-k="'+k+'" role="group" aria-label="Qué es">'+[["out","Gasto"],["debt","Deuda"],["in","Ingreso"]].map(function(x){ return '<button type="button" data-v="'+x[0]+'" aria-pressed="'+(x[0]===k)+'">'+x[1]+'</button>'; }).join("")+'</div>'+
        '<label class="fl">Nombre<div class="field"><input type="text" id="r-n" maxlength="60" autocomplete="off"></div></label>'+
        '<div class="fl"><label for="r-v">Importe</label><div class="field"><input id="r-v" inputmode="decimal" autocomplete="off" placeholder="12,99"><span class="unit">€</span></div></div>'+
        '<div class="dos"><label class="fl"><span id="r-dl"></span><div class="field"><input type="date" id="r-d"></div></label><label class="fl">Se repite<div class="field"><select id="r-ev">'+REC_EV.map(function(e){ return '<option value="'+e[0]+'">'+e[1]+'</option>'; }).join("")+'</select></div></label></div>'+
        '<label class="fl" id="r-finb">Última cuota<div class="field"><input type="month" id="r-fin"></div><span class="hint2" id="r-finq"></span></label>'+
        '<label class="inline" id="r-sigb"><input type="checkbox" id="r-sig"'+(r&&r.sig?' checked':'')+'> <span>Cuenta para el mes siguiente</span></label>'+
        '<div class="fl" id="r-cat"><span>Categoría</span>'+pickerHTML(sel,true)+'</div>'+
        (cs.length?'<label class="fl">Cuenta<div class="field"><select id="r-acc"><option value="">Sin indicar</option></select></div></label>':''),
      onSave:function(fm){
        var n=fm.querySelector("#r-n").value.trim().replace(/\s+/g," ").slice(0,60), v=cuenta(fm.querySelector("#r-v").value), d=fm.querySelector("#r-d").value, fin=fm.querySelector("#r-fin").value, ev=+fm.querySelector("#r-ev").value, a=fm.querySelector("#r-acc");
        if(!n) return "Ponle un nombre: alquiler, gimnasio, coche…"; if(!(v>0)) return "Escribe el importe, por ejemplo 12,99."; if(!isDay(d)) return "Elige el día.";
        if(k==="debt"&&(!isYM(fin)||fin<d.slice(0,7))) return "Elige el mes de la última cuota.";
        var o=r||{id:uid()}, m=d.slice(0,7), igual=r&&d===d0; o.n=n; o.v=Math.round(v*100)/100; o.k=k; o.ev=ev;
        if(!igual||!r){ o.day=+d.slice(8); if(!r||m!==d0.slice(0,7)){ o.m0=m; if(!(o.u<m)) delete o.u; } }   // el día y el mes de partida solo cambian si se toca la fecha
        if(r&&igual&&(mDif(m,o.m0)%ev)) o.m0=m;
        if(k==="debt") o.fin=fin; else delete o.fin; if(k==="in"&&fm.querySelector("#r-sig").checked) o.sig=1; else delete o.sig;
        if(k!=="in"&&sel) o.cat=sel; else delete o.cat; if(a&&a.value) o.acc=a.value; else delete o.acc;
        if(!r){ if(pre.mk) o.mk=pre.mk; if(pre.g){ pre.g.rec=o.id; o.u=pre.g.d.slice(0,7); if(o.m0>o.u) o.m0=o.u; } else if(pre.ya&&m===addMonths(ym(),1)){ o.m0=o.u=ym(); } state.rec.push(o); }
        if(k!=="in"){ var key=o.mk||gKey(n)||n; if(state.gFixR[key]==="no") delete state.gFixR[key]; }
        save(); var l=recSync(); if(l.length) setTimeout(function(){ recAvisa(l); },60); else if(!r) setTimeout(function(){ toast(n+", "+enDias(recProx(o)||d)); },60);
      },
      onDelete:r?function(){ recQuita(r); }:null});
    f.querySelector("#r-n").value=r?r.n:pre.n||""; f.querySelector("#r-v").value=r||pre.v?fmtIn(r?r.v:pre.v,2):""; f.querySelector("#r-d").value=d0; f.querySelector("#r-ev").value=String(r?r.ev:1); f.querySelector("#r-fin").value=r&&r.fin||"";
    var as=f.querySelector("#r-acc"); if(as){ cs.forEach(function(n){ var o=document.createElement("option"); o.value=o.textContent=n; as.appendChild(o); }); as.value=acc; }
    function pinta(){ f.querySelector("#r-finb").hidden=k!=="debt"; f.querySelector("#r-sigb").hidden=k!=="in"; f.querySelector("#r-cat").hidden=k==="in"; f.querySelector("#r-dl").textContent=k==="in"?"Próximo día":"Próximo cobro";
      var v=cuenta(f.querySelector("#r-v").value), d=f.querySelector("#r-d").value, fin=f.querySelector("#r-fin").value, n=k==="debt"&&isYM(fin)&&isDay(d)&&fin>=d.slice(0,7)?Math.floor(mDif(fin,d.slice(0,7))/+f.querySelector("#r-ev").value)+1:0; f.querySelector("#r-finq").textContent=n?pl(n,"cuota","cuotas")+(v>0?", "+money(n*v,0)+" por pagar":""):""; }
    f.querySelector(".seg[data-k]").addEventListener("change",function(){ k=this.dataset.k; pinta(); });
    ["#r-v","#r-d","#r-fin","#r-ev"].forEach(function(s){ f.querySelector(s).addEventListener("input",pinta); });
    function pick(c,nueva){ sel=c; if(nueva){ var h=f.querySelector("#r-cat"); h.innerHTML='<span>Categoría</span>'+pickerHTML(sel,true); wirePicker(h,pick); } } wirePicker(f.querySelector("#r-cat"),pick);
    f.querySelector("#r-n").addEventListener("input",function(){ if(sel||k==="in") return; var c=this.value.trim()?gClassify(this.value,""):"sin"; f.querySelectorAll("#r-cat [data-c]").forEach(function(x){ x.classList.toggle("sug",x.dataset.c===c); }); });
    pinta(); recBotonVa(f); if(!r&&!pre.n&&!f.querySelector("[data-eli]")) setTimeout(function(){ f.querySelector("#r-n").focus(); },80);
    return f;
  }
