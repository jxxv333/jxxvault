  /* ---------- render: Movimientos (la pestaña se llama por dentro «ingresos»; la lista, en 10k-movimientos.js) ---------- */
  function monthIncome(k){ var s=0, ok=true; state.income.forEach(function(e){ if(e.month!==k) return; var v=conv(e.amount,e.cur); if(v==null) ok=false; else s+=v; }); return ok?s:null; }
  var iSortPaint=sortChips($("iSort"),state.iSort,function(m){ state.iSort=m; save(); renderIngresos(); });
  function renderIngresos(){
    iSortPaint(state.iSort);
    var cur=ym();
    var ml=incMonth.slice(0,4)===cur.slice(0,4)?MONTHS[+incMonth.slice(5)-1]:ymLabel(incMonth); $("incMonth").textContent=ml.charAt(0).toUpperCase()+ml.slice(1);
    $("incNext").disabled=incMonth>=addMonths(cur,1);
    var items=sortBy(state.income.filter(function(e){return e.month===incMonth}),state.iSort,function(e){ return conv(e.amount,e.cur)||0; },function(e){ return e.d||e.month+"-00"; });
    $("iSort").hidden=items.length<3;
    var tot=monthIncome(incMonth), gasto=state.gastos.length?gMonthData(incMonth).out:0, queda=(tot||0)-gasto, hq=tot>0&&gasto>0, big=$("incKeep"), ip=$("incPc");
    // arriba, lo que te has quedado de lo que entró; sin gastos o sin ingresos apuntados, solo lo que hay
    $("incK").textContent=!hq?(tot>0||!gasto?"Ha entrado":"Has gastado"):queda<0?"Has gastado de más":incMonth===cur?"Te estás quedando":"Te quedaste"; if(tot==null) big.textContent="—"; else bigMoney(big,hq?Math.abs(queda):tot>0||!gasto?tot:gasto);
    big.classList.toggle("neg",hq&&queda<0); ip.textContent=hq?(queda<0?"más de lo que entró":"el "+num(queda/tot*100,0)+" % de lo que entró"):!items.length?"Apunta lo que ha entrado":"";
    var R=movDatos(incMonth), pv=R.pend.reduce(function(s,x){ return s+x.v; },0), pas=incMonth<cur, ps=pas?R.fijo:pv;
    $("incTotal").textContent=money(tot,0); $("incOut").textContent=money(gasto,0); $("mvPayK").textContent=pas?"Fijos":"Por pagar"; $("mvPayV").textContent=ps>0?money(ps,0):pas?"—":"Nada"; $("mvPayH").textContent=pas||!pv?"":pl(R.pend.length,"cobro","cobros");
    $("mvOutH").textContent=R.M.items.length?pl(R.M.items.length,"gasto","gastos"):"";
    $("mvCard").hidden=!state.gastos.length&&!state.income.length&&!state.rec.length; if(state.tab==="ingresos") movPinta();
    var prevK=addMonths(incMonth,-1), prev=monthIncome(prevK), hasPrev=state.income.some(function(e){return e.month===prevK});
    var ic=$("incChg");
    if(!items.length) ic.textContent="";
    else if(!pas) ic.textContent=pl(items.length,"ingreso","ingresos");   // un mes a medias no se compara con uno entero
    else if(hasPrev&&tot!=null&&prev!=null){ if(Math.abs(tot-prev)<0.005) ic.textContent="igual que en "+MONTHS[+prevK.slice(5)-1].slice(0,3); else { ic.innerHTML='<span class="'+cls(tot-prev)+'"></span> que '+MONTHS[+prevK.slice(5)-1].slice(0,3); ic.firstChild.textContent=signed(tot-prev,0); } }
    else ic.textContent="";
    // al empezar un mes: lo que entró el anterior, a un toque
    var rb=$("incRep"), prevL=aRepetir(prevK); rb.hidden=!!items.length||!prevL.length;
    rb.textContent="Repetir lo de "+MONTHS[+prevK.slice(5)-1]+" ("+money(prevL.reduce(function(s,e){ return s+(conv(e.amount,e.cur)||0); },0),0)+")";
    var ul=$("incList"); ul.textContent="";
    if(!items.length){ var li0=document.createElement("li"); li0.className="empty"; li0.textContent="Nada apuntado. Nómina, alquileres, intereses…"; ul.appendChild(li0); }
    items.forEach(function(e){
      var li=document.createElement("li");
      li.innerHTML='<button type="button" class="row plain"><span class="info"><span class="name"></span><span class="sub"></span></span><span class="val"><span class="v"></span><span class="q"></span></span></button>';
      li.querySelector(".name").textContent=e.concept;
      li.querySelector(".sub").textContent=[e.d?dShort(e.d):"",tot>0&&items.length>1?num(conv(e.amount,e.cur)/tot*100,0)+" %":""].filter(Boolean).join(" · ");
      li.querySelector(".v").textContent=money(conv(e.amount,e.cur),2);
      li.querySelector(".q").textContent=e.cur!==state.cur?money(e.amount,2,e.cur):"";
      li.querySelector(".row").addEventListener("click",function(){openIncome(e)});
      ul.appendChild(li);
    });

    var bars=$("incBars"); bars.textContent="";
    var months=[]; for(var i=5;i>=0;i--) months.push(addMonths(cur,-i));
    var vals=months.map(monthIncome), gs=state.gastos.length>0, out=months.map(function(k){ return gs?conv(gMonthData(k).out,"EUR"):0; }), max=Math.max.apply(null,vals.concat(out).map(function(v){return v||0}))||1;
    $("incHist").hidden=!state.income.length&&!vals.concat(out).some(function(v){ return v>0; });
    $("incKey").hidden=!gs; $("incKey").lastElementChild.hidden=!gs;
    months.forEach(function(k,i){
      var b=document.createElement("button"), inn=vals[i]||0, o=out[i]||0, q=inn-o; b.type="button"; b.className="bar-r"+(gs?" two2":""); b.setAttribute("aria-current",String(k===incMonth));
      b.innerHTML='<span class="lbl"></span><span class="trk"><i></i></span>'+(gs?'<span class="trk out"><i></i></span>':'')+'<span class="num"></span>';
      b.querySelector(".lbl").textContent=MONTHS[+k.slice(5)-1].slice(0,3); var is=b.querySelectorAll("i"); is[0].style.width=(inn/max*100)+"%"; if(is[1]) is[1].style.width=(o/max*100)+"%";
      var nu=b.querySelector(".num"); nu.textContent=!gs?money(vals[i],0):!inn&&!o?"—":!inn?signed(-o,0):signed(q,0); if(gs&&inn) nu.classList.add(cls(q)||"flat");
      if(gs) b.setAttribute("aria-label",ymLabel(k)+": entró "+money(inn,0)+", gastaste "+money(o,0));
      b.addEventListener("click",function(){incMonth=k;renderIngresos()});
      bars.appendChild(b);
    });
    // media de los meses ya acabados que tienen ingresos y gastos
    var ok=months.map(function(k,i){return i}).filter(function(i){ return i<5&&vals[i]>0&&out[i]>0&&mesEntero(months[i]); }), av=$("incAvg"); av.hidden=ok.length<2;
    if(ok.length>1){ var mi=0, mo=0; ok.forEach(function(i){ mi+=vals[i]; mo+=out[i]; }); mi/=ok.length; mo/=ok.length;
      av.textContent="De media entran "+money(mi,0)+" al mes y gastas "+money(mo,0)+(state.priv?".":": te queda el "+num(Math.max(0,(mi-mo)/mi*100),0)+" %."); }
  }

  $("incRep").addEventListener("click",function(){ repiteIngresos(incMonth); });

  /* ---------- render: Evolución ---------- */
  function addDays(d,n){ var p=d.split("-"), t=new Date(+p[0],+p[1]-1,+p[2]+n); return dayKey(t); }
  // todas las fotos como puntos por día: las diarias y, para días sin foto diaria, las mensuales antiguas
  function points(){
    var by={};
    Object.keys(state.snaps).forEach(function(k){ var sn=state.snaps[k], d=sn.at?dayKey(sn.at):k+"-28"; if(d.slice(0,7)!==k) d=k+"-28"; by[d]=sn; });
    Object.keys(state.days).forEach(function(d){ by[d]=state.days[d]; });
    return Object.keys(by).sort().map(function(d){ return {d:d,s:by[d]}; });
  }
  function pointAt(pts,d){ var best=null; for(var i=0;i<pts.length;i++){ if(pts[i].d<=d) best=pts[i]; else break; } return best; }
  function setQuick(q){
    var pts=points(); if(!pts.length) return; quick=q;
    selB=pts[pts.length-1].d;
    selA=q==="all"?pts[0].d:addDays(selB,-Number(q));
  }
  function renderEvol(){
    var keys=Object.keys(state.snaps).sort(), box=$("chartBox"), pts=points();
    if(!pts.length){
      box.innerHTML=""; $("chartNote").textContent="Cada día que abres la app se guarda cuánto tienes. Mañana empezará el gráfico.";
      $("cmpCard").hidden=true; return;
    }
    $("cmpCard").hidden=!hayDatos();
    // lo que dice la fila: cuánto ha cambiado en el último mes con datos
    var kN=keys.length, vN=function(i){ return snapVal(state.snaps[keys[i]],"total"); }; DICE.cHist=null;
    if(kN>1){ var dm=vN(kN-1)-vN(kN-2), da=vN(kN-1)-vN(Math.max(0,kN-12)); DICE.cHist={f:signed(dm,0),c:cls(dm),t:{k:"En "+MONTHS[+keys[kN-1].slice(5)-1],v:signed(dm,0),s:kN>2?"Desde "+ymLabel(keys[Math.max(0,kN-12)])+", "+signed(da,0):"Tienes "+money(vN(kN-1),0),c:cls(dm)}}; }
    if(quick||!selB||!selA) setQuick(quick||"30");   // con un periodo elegido, hasta la última foto (también la de hoy, que llega con los precios)
    if(selA>selB){ var t=selA; selA=selB; selB=t; }
    var PB=pointAt(pts,selB)||pts[0], PA=pointAt(pts,selA), early=false;
    if(!PA){ PA=pts[0]; early=true; }
    var mA=PA.d.slice(0,7), mB=PB.d.slice(0,7);

    // barras apiladas: últimos 12 meses con foto
    if(keys.length){
      var shown=keys.slice(-12), W=340, H=170, top=14, bot=140, n=shown.length;
      var tots=shown.map(function(k){return snapVal(state.snaps[k],"total")}), max=Math.max.apply(null,tots)||1;
      var slot=(W-8)/Math.max(n,4), bw=Math.min(30,slot*.62), svg='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Patrimonio por mes">';
      svg+='<line x1="0" x2="'+W+'" y1="'+bot+'" y2="'+bot+'" stroke="var(--line)"/>';
      shown.forEach(function(k,i){
        var sn=state.snaps[k], x=4+slot*i+(slot-bw)/2, y=bot, on=k===mB||k===mA;
        svg+='<g class="b" data-k="'+k+'"><rect x="'+(x-4)+'" y="'+top+'" width="'+(bw+8)+'" height="'+(H-top)+'" fill="transparent"/>';
        ELEMENTS.forEach(function(e){ var h=snapVal(sn,e.key)/max*(bot-top); if(h<=0) return; y-=h;
          svg+='<rect opacity="'+(on?1:.45)+'" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(h-1,0.5).toFixed(1)+'" rx="2" fill="var('+e.c+')"/>'; });
        svg+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(bot+16)+'" text-anchor="middle" class="'+(on?"on":"")+'">'+(k.slice(5)==="01"?k.slice(0,4):n<=7||((n-1-i)%2===0&&(shown[i-1]||"").slice(5)!=="01")?MONTHS[+k.slice(5)-1].slice(0,3):"")+'</text>'+'</g>';
      });
      box.innerHTML=svg+'</svg>';
      box.querySelectorAll(".b").forEach(function(g){ g.addEventListener("click",function(){
        var k=g.dataset.k; quick=null; selB=k+"-31"; selA=addMonths(k,-1)+"-31";
        var pb=pointAt(pts,selB); if(pb) selB=pb.d; var pa=pointAt(pts,selA); selA=pa?pa.d:pts[0].d; renderEvol(); }) });
      $("chartNote").textContent="Toca una barra para compararla con el mes anterior.";
    }

    // selectores de día
    var iA=$("selA"), iB=$("selB"), today=dayKey(Date.now());
    [iA,iB].forEach(function(i){ i.min=pts[0].d; i.max=today; });
    iA.value=selA; iB.value=selB;
    $("cmpQuick").querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-pressed",String(b.dataset.days===quick)); });
    var notes=[];
    if(early) notes.push("El primer día guardado es el "+dLabel(pts[0].d)+".");
    else if(PA.d!==selA) notes.push("Del "+dLabel(selA)+" no hay datos: se usa el "+dLabel(PA.d)+".");
    if(PB.d!==selB) notes.push("Del "+dLabel(selB)+" no hay datos: se usa el "+dLabel(PB.d)+".");
    $("cmpUsed").textContent=notes.join(" "); $("cmpUsed").hidden=!notes.length;

    // tabla
    var same=PA.d===PB.d, A=same?null:PA.s, B=PB.s, cmp=$("cmp");
    var html='<span class="h nm"></span><span class="h">'+(A?dLabel(PA.d,true):"—")+'</span><span class="h">'+dLabel(PB.d,true)+'</span><span class="h">Cambio</span>';
    ELEMENTS.concat([{key:"total",name:"Total"}]).forEach(function(e){
      var a=A?snapVal(A,e.key):null, b=snapVal(B,e.key), d=A?b-a:null, p=A&&a>0?d/a*100:null, t=e.key==="total"?" tot":"";
      html+='<span class="nm'+t+'">'+(e.c?'<i class="sw" style="background:var('+e.c+')"></i>':'')+e.name+'</span>'+
        '<span class="num'+t+'">'+(A?money(a,0):"—")+'</span><span class="num'+t+'">'+money(b,0)+'</span>'+
        '<span class="num d '+(d==null?"":cls(d))+t+'">'+(d==null?"—":signed(d,Math.abs(d)<10?2:0))+(p==null?"":"<small>"+pct(p)+"</small>")+'</span>';
    });
    cmp.innerHTML=html;

    // ingresos entre las dos fechas (se apuntan por meses)
    var kv=$("cmpInc"), out="";
    if(same){ kv.innerHTML='<span class="k nota">Elige dos días distintos para comparar.</span>'; return; }
    var dTot=snapVal(B,"total")-snapVal(A,"total");
    out+='<span class="k">Cambio del patrimonio</span><span class="num '+cls(dTot)+'">'+signed(dTot,0)+'</span>';
    if(mA===mB){
      out+='<span class="k nota">Las dos fechas son del mismo mes: el cambio incluye mercado, ingresos y gastos.</span>';
    }else{
      var inc=0, ok=true, m=addMonths(mA,1), list=[];
      while(m<=mB){ var v=monthIncome(m); if(v==null) ok=false; else inc+=v; list.push(m); m=addMonths(m,1); if(list.length>240) break; }
      var period=list.length===1?ymLabel(list[0]):ymLabel(list[0],true)+" – "+ymLabel(list[list.length-1],true);
      out='<span class="k">Ingresos ('+period+')</span><span class="num">'+(ok?money(inc,0):"—")+'</span>'+out;
      // si hay gastos de todos esos meses, se separan: lo que queda es lo que ha hecho el mercado
      var gs=list.map(function(x){ return gMonthData(x); }), conG=ok&&gs.every(function(M){ return M.items.length; }), gasto=conG?gs.reduce(function(t,M){ return t+M.out; },0):0, resto=dTot-inc+gasto;
      if(conG) out=out.replace('<span class="k">Cambio','<span class="k">Gastos</span><span class="num">'+money(gasto,0)+'</span><span class="k">Cambio');
      out+='<span class="k strong">'+(conG?"Mercado e intereses":"Mercado, intereses y gastos")+'</span><span class="num strong '+(ok?cls(resto):"")+'">'+(ok?signed(resto,0):"—")+'</span>';
      out+='<span class="k nota">'+(conG?"El cambio, quitando lo que entró y lo que gastaste.":"Lo que no viene de tus ingresos: mercado e intereses, menos gastos.")+'</span>';
    }
    kv.innerHTML=out;
  }


  /* ---------- foto diaria y mensual (se guarda sola mientras usas la app) ---------- */
  function snapshot(){
    if(!market||!market.rate||Date.now()-market.at>15*60000) return;
    var v={}, h={}, r=market.rate, sp=0, inv=0, invOk=true;
    for(var j=0;j<state.pos.length;j++){ var p=state.pos[j], qt=quoteOf(p.sym);
      if(!qt||qt.old||(!qt.proxy&&!qt.eu&&Date.now()-qt.at>15*60000)) return;   // sin foto si falta algún precio reciente
      sp+=qt.price*p.q; h[p.sym]=[p.q,Math.round(qt.price*1e4)/1e4];
      if(p.avg>0) inv+=p.ccy==="EUR"?p.avg*p.q*r:p.avg*p.q; else invOk=false; }
    v.spx=Math.round(sp*100)/100;
    for(var i=0;i<COINS.length;i++){ var a=COINS[i], pu=coinUSD(a.key), q=state.q[a.key]||0; if(pu==null) return;
      v[a.key]=Math.round(pu*q*100)/100; if(q>0){ h["_"+a.key]=[q,Math.round(pu*1e4)/1e4]; var c=state.cost[a.key]; if(c) inv+=c.cur==="USD"?c.v:c.v*r; else invOk=false; } }
    v.fiat=Math.round(fiatIn("USD",r)*100)/100; if(v.fiat>0){ h._fiat=[v.fiat,1]; inv+=v.fiat; }
    v.dep=Math.round((state.q.dep||0)*r*100)/100; if(v.dep>0){ h._dep=[v.dep,1]; inv+=v.dep; }
    var now=Date.now(), k=ym(), d=dayKey(now), rec={at:now,rate:r,v:v,h:h}, spy=spyPrice();
    if(spy) rec.spy=Math.round(spy*100)/100; if(invOk&&inv>0) rec.inv=Math.round(inv*100)/100;
    function same(o){ return o&&JSON.stringify(o.v)===JSON.stringify(v)&&JSON.stringify(o.h||{})===JSON.stringify(h)&&Math.abs(o.rate-r)<1e-6; }
    var changed=false;
    if(!Object.keys(state.snaps).length&&!Object.keys(v).some(function(x){ return v[x]>0; })) return;   // sin nada apuntado aún, no hay foto que guardar
    if(!same(state.snaps[k])){ state.snaps[k]=rec; changed=true; }    // foto del mes (la última del mes)
    if(!same(state.days[d])){ state.days[d]=rec; changed=true; }      // foto del día (la última del día)
    if(changed) save();
  }
  function snapVal(s,key){ var usd=key==="total"?ELEMENTS.reduce(function(t,e){return t+(s.v[e.key]||0)},0):(s.v[key]||0); return state.cur==="USD"?usd:usd/s.rate; }

