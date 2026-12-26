  /* ---------- render: Ingresos ---------- */
  function monthIncome(k){ var s=0, ok=true; state.income.forEach(function(e){ if(e.month!==k) return; var v=conv(e.amount,e.cur); if(v==null) ok=false; else s+=v; }); return ok?s:null; }
  var iSortPaint=sortChips($("iSort"),state.iSort,function(m){ state.iSort=m; save(); renderIngresos(); });
  function renderIngresos(){
    iSortPaint(state.iSort);
    var cur=ym();
    var ml=ymLabel(incMonth); $("incMonth").textContent=ml.charAt(0).toUpperCase()+ml.slice(1)+(incMonth===cur?" · este mes":"");
    $("incNext").disabled=incMonth>=addMonths(cur,1);
    var items=sortBy(state.income.filter(function(e){return e.month===incMonth}),state.iSort,function(e){ return conv(e.amount,e.cur)||0; },function(e){ return e.d||e.month+"-00"; });
    $("iSort").hidden=items.length<2;
    var tot=monthIncome(incMonth); $("incTotal").textContent=money(tot,2);
    var prevK=addMonths(incMonth,-1), prev=monthIncome(prevK), hasPrev=state.income.some(function(e){return e.month===prevK});
    var ic=$("incChg");
    if(!items.length) ic.textContent="Sin ingresos apuntados en este mes.";
    else if(hasPrev&&tot!=null&&prev!=null){ if(Math.abs(tot-prev)<0.005) ic.textContent="Igual que en "+MONTHS[+prevK.slice(5)-1]; else { ic.innerHTML='<span class="'+cls(tot-prev)+'"></span> frente a '+MONTHS[+prevK.slice(5)-1]; ic.firstChild.textContent=signed(tot-prev,2); } }
    else ic.textContent=items.length+(items.length===1?" entrada":" entradas");

    $("incN").textContent=items.length?pl(items.length,"entrada","entradas"):"";
    var ul=$("incList"); ul.textContent="";
    if(!items.length){ var li0=document.createElement("li"); li0.className="empty"; li0.textContent="Apunta aquí lo que entra cada mes: nómina, alquileres, intereses, dividendos…"; ul.appendChild(li0); }
    items.forEach(function(e){
      var li=document.createElement("li");
      li.innerHTML='<button type="button" class="row r3"><span class="mark" style="--c:var(--up)"></span><span class="info"><span class="name"></span><span class="sub"></span></span><span class="val"><span class="v"></span><span class="q"></span></span></button>';
      li.querySelector(".mark").textContent=e.cur==="EUR"?"€":"$";
      li.querySelector(".name").textContent=e.concept;
      li.querySelector(".sub").textContent=[e.d?dLabel(e.d,true).replace(/ \d{2}$/,""):"",tot>0?num(conv(e.amount,e.cur)/tot*100,0)+" % del mes":""].filter(Boolean).join(" · ");
      li.querySelector(".v").textContent=money(conv(e.amount,e.cur),2);
      li.querySelector(".q").textContent=e.cur!==state.cur?money(e.amount,2,e.cur):"";
      li.querySelector(".row").addEventListener("click",function(){openIncome(e)});
      ul.appendChild(li);
    });

    var bars=$("incBars"); bars.textContent="";
    var months=[]; for(var i=5;i>=0;i--) months.push(addMonths(cur,-i));
    var vals=months.map(monthIncome), gs=state.gastos.length>0, out=months.map(function(k){ return gs?conv(gMonthData(k).out,"EUR"):0; }), max=Math.max.apply(null,vals.concat(out).map(function(v){return v||0}))||1;
    $("incKey").hidden=!gs; $("incKey").lastElementChild.hidden=!gs;
    months.forEach(function(k,i){
      var b=document.createElement("button"), inn=vals[i]||0, o=out[i]||0, q=inn-o; b.type="button"; b.className="bar-r"+(gs?" two2":""); b.setAttribute("aria-current",String(k===incMonth));
      b.innerHTML='<span class="lbl"></span><span class="trk"><i></i></span>'+(gs?'<span class="trk out"><i></i></span>':'')+'<span class="num"></span>';
      b.querySelector(".lbl").textContent=ymLabel(k,true); var is=b.querySelectorAll("i"); is[0].style.width=(inn/max*100)+"%"; if(is[1]) is[1].style.width=(o/max*100)+"%";
      var nu=b.querySelector(".num"); nu.textContent=!gs?money(vals[i],0):!inn&&!o?"—":!inn?signed(-o,0):signed(q,0); if(gs&&inn) nu.classList.add(cls(q)||"flat");
      if(gs) b.setAttribute("aria-label",ymLabel(k)+": entró "+money(inn,0)+", gastaste "+money(o,0));
      b.addEventListener("click",function(){incMonth=k;renderIngresos()});
      bars.appendChild(b);
    });
    // media de los meses ya acabados que tienen ingresos y gastos
    var ok=months.map(function(k,i){return i}).filter(function(i){ return i<5&&vals[i]>0&&out[i]>0; }), av=$("incAvg"); av.hidden=ok.length<2;
    if(ok.length>1){ var mi=0, mo=0; ok.forEach(function(i){ mi+=vals[i]; mo+=out[i]; }); mi/=ok.length; mo/=ok.length;
      av.textContent="De media entran "+money(mi,0)+" al mes y gastas "+money(mo,0)+(state.priv?".":": te queda el "+num(Math.max(0,(mi-mo)/mi*100),0)+" %."); }
  }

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
      box.innerHTML=""; $("chartNote").textContent="Aún no hay fotos. Se guarda una cada día que abres la app.";
      $("cmpCard").hidden=true; return;
    }
    $("cmpCard").hidden=!hayDatos();
    if(!selB||!selA) setQuick(quick);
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
        svg+='<g class="b" data-k="'+k+'" opacity="'+(on?1:.45)+'"><rect x="'+(x-4)+'" y="'+top+'" width="'+(bw+8)+'" height="'+(H-top)+'" fill="transparent"/>';
        ELEMENTS.forEach(function(e){ var h=snapVal(sn,e.key)/max*(bot-top); if(h<=0) return; y-=h;
          svg+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(h-1,0.5).toFixed(1)+'" rx="2" fill="var('+e.c+')"/>'; });
        svg+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(bot+16)+'" text-anchor="middle" class="'+(on?"on":"")+'">'+ymLabel(k,true)+'</text></g>';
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
    var used="Fotos comparadas: "+dLabel(PA.d)+" → "+dLabel(PB.d)+".";
    var notes=[];
    if(early) notes.push("No hay fotos antes del "+dLabel(pts[0].d)+", así que se usa esa.");
    else if(PA.d!==selA) notes.push("El "+dLabel(selA,true)+" no hay foto; se usa la anterior más cercana.");
    if(PB.d!==selB) notes.push("El "+dLabel(selB,true)+" no hay foto; se usa la anterior más cercana.");
    $("cmpUsed").textContent=used+(notes.length?" "+notes.join(" "):"");

    // tabla
    var same=PA.d===PB.d, A=same?null:PA.s, B=PB.s, cmp=$("cmp");
    var html='<span class="h nm">Elemento</span><span class="h">'+(A?dLabel(PA.d,true):"—")+'</span><span class="h">'+dLabel(PB.d,true)+'</span><span class="h">Cambio</span>';
    ELEMENTS.concat([{key:"total",name:"Total"}]).forEach(function(e){
      var a=A?snapVal(A,e.key):null, b=snapVal(B,e.key), d=A?b-a:null, p=A&&a>0?d/a*100:null, t=e.key==="total"?" tot":"";
      html+='<span class="nm'+t+'">'+(e.c?'<i class="sw" style="background:var('+e.c+')"></i>':'')+e.name+'</span>'+
        '<span class="num'+t+'">'+(A?money(a,0):"—")+'</span><span class="num'+t+'">'+money(b,0)+'</span>'+
        '<span class="num d '+(d==null?"":cls(d))+t+'">'+(d==null?"—":signed(d,Math.abs(d)<10?2:0))+(p==null?"":"<small>"+pct(p)+"</small>")+'</span>';
    });
    cmp.innerHTML=html;

    // ingresos entre las dos fechas (se apuntan por meses)
    var kv=$("cmpInc"), out="";
    if(same){ kv.innerHTML='<span class="k" style="grid-column:1/-1;font-size:var(--fs-sm)">Elige dos días con fotos distintas para comparar.</span>'; return; }
    var dTot=snapVal(B,"total")-snapVal(A,"total");
    out+='<span class="k">Cambio del patrimonio</span><span class="num '+cls(dTot)+'">'+signed(dTot,0)+'</span>';
    if(mA===mB){
      out+='<span class="k" style="grid-column:1/-1;font-size:var(--fs-sm)">Las dos fechas son del mismo mes: el cambio incluye mercado, ingresos y gastos.</span>';
    }else{
      var inc=0, ok=true, m=addMonths(mA,1), list=[];
      while(m<=mB){ var v=monthIncome(m); if(v==null) ok=false; else inc+=v; list.push(m); m=addMonths(m,1); if(list.length>240) break; }
      var period=list.length===1?ymLabel(list[0]):ymLabel(list[0],true)+" – "+ymLabel(list[list.length-1],true);
      out='<span class="k">Ingresos ('+period+')</span><span class="num">'+(ok?money(inc,0):"—")+'</span>'+out;
      out+='<span class="k strong">Mercado, intereses y gastos</span><span class="num strong '+(ok?cls(dTot-inc):"")+'">'+(ok?signed(dTot-inc,0):"—")+'</span>';
      out+='<span class="k" style="grid-column:1/-1;font-size:var(--fs-sm)">Lo que no viene de tus ingresos: mercado e intereses, menos gastos.</span>';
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

