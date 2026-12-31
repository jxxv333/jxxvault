  /* ---------- operaciones importadas: FIFO, dividendos, ventas ---------- */
  function eurPer(t){   // euros por 1 unidad de la moneda de la operación, el día de la operación
    if(t.ccy==="EUR") return 1; if(t.eur>0) return t.eur;
    if(t.ccy==="USD"&&HIST.EURUSD){ var r=histAt(HIST.EURUSD,t.d); if(r>0) return 1/r; }
    return null;
  }
  function usdPer(t){ if(t.ccy==="USD") return 1; var e=eurPer(t); if(e==null) return null; var r=HIST.EURUSD?histAt(HIST.EURUSD,t.d):rate(); return r?e*r:null; }
  function toDisp(amt,t){   // importe de una operación en la moneda elegida (con el cambio de ese día si se conoce)
    if(state.cur==="EUR"){ var e=eurPer(t); return e!=null?amt*e:conv(amt,t.ccy==="EUR"?"EUR":"USD"); }
    var u=usdPer(t); return u!=null?amt*u:conv(amt,t.ccy==="EUR"?"EUR":"USD");
  }
  function fifo(tx){
    var lots={}, real=[], warn=[];
    tx.forEach(function(t){
      var L=lots[t.sym]||(lots[t.sym]=[]), px=t.px>0?t.px:(t.q>0&&t.amt>0?t.amt/t.q:null), e=eurPer(t);
      if(t.k==="B"){ if(t.q>0) L.push({q:t.q,px:px,eur:e,ccy:t.ccy,d:t.d}); }
      else if(t.k==="S"){
        var need=t.q, cN=0, cE=0, okN=true, okE=true;
        while(need>1e-9&&L.length){ var l=L[0], take=Math.min(need,l.q);
          if(l.px==null) okN=false; else { cN+=take*l.px; if(l.eur==null) okE=false; else cE+=take*l.px*l.eur; }
          l.q-=take; need-=take; if(l.q<=1e-9) L.shift(); }
        if(need>1e-6){ warn.push(t.sym); okN=okE=false; }
        var proc=px!=null?px*t.q:null;
        real.push({d:t.d,sym:t.sym,q:t.q,ccy:t.ccy,procN:proc,costN:okN?cN:null,procE:proc!=null&&e!=null?proc*e:null,costE:okN&&okE?cE:null});
      }
      else if(t.k==="SPLIT"){ var Q=L.reduce(function(s,l){return s+l.q},0); if(Q>0&&Q+t.q>0){ var f=(Q+t.q)/Q; L.forEach(function(l){ l.q*=f; if(l.px!=null) l.px/=f; }); } }
    });
    var pos=[];
    Object.keys(lots).forEach(function(s){ var L=lots[s], Q=0, cN=0, cE=0, okN=true, okE=true, ccy=null;
      L.forEach(function(l){ Q+=l.q; ccy=ccy||l.ccy; if(l.px==null) okN=false; else { cN+=l.q*l.px; if(l.eur==null) okE=false; else cE+=l.q*l.px*l.eur; } });
      if(Q>1e-6) pos.push({sym:s,q:Math.round(Q*1e6)/1e6,avg:okN?cN/Q:null,cEur:okN&&okE?Math.round(cE*100)/100:null,ccy:ccy==="EUR"?"EUR":"USD"}); });
    return {pos:pos,real:real,warn:warn};
  }
  function txDivs(){ return state.tx.filter(function(t){return t.k==="D"}).map(function(t){ return {d:t.d,sym:t.sym,amt:t.amt,disp:toDisp(t.amt,t)}; }); }

  /* ---------- tú frente al S&P 500 ---------- */
  // cada compra y venta del extracto se repite el mismo día en el S&P 500 (SPY, sin dividendos)
  function bench(b){
    if(!state.tx.length||!HIST.SPY) return null;
    var sh=0, net=0, first=null, syms={};
    state.tx.forEach(function(t){
      if(t.k!=="B"&&t.k!=="S") return; syms[t.sym]=1;
      var u=usdPer(t), px=histAt(HIST.SPY,t.d); if(u==null||!px) return;
      var usd=(t.amt>0?t.amt:(t.px||0)*t.q)*u; if(!(usd>0)) return;
      if(t.k==="B"){ sh+=usd/px; net+=usd; } else { sh=Math.max(0,sh-usd/px); net-=usd; }
      if(!first) first=t.d;
    });
    var spy=spyPrice(); if(!first||!spy) return null;
    var actual=0, ok=true; b.items.forEach(function(it){ if(it.type==="pos"&&syms[it.p.sym]){ if(it.val==null) ok=false; else actual+=it.val; } });
    if(!ok) return null;
    return {first:first,spx:conv(sh*spy,"USD"),actual:actual,net:conv(net,"USD")};
  }
  // rentabilidad diaria encadenada con las fotos (descuenta lo que metes o sacas)
  function twr(){
    var ds=Object.keys(state.days).sort().map(function(d){return {d:d,s:state.days[d]}}).filter(function(x){return x.s.h&&x.s.spy>0});
    if(ds.length<3) return null;
    function tot(s){ return ELEMENTS.reduce(function(t,e){return t+(s.v[e.key]||0)},0); }
    var out=[{d:ds[0].d,me:0,sp:0}], g=1;
    for(var i=1;i<ds.length;i++){
      var a=ds[i-1].s, z=ds[i].s, Va=tot(a), Vz=tot(z), flow=0, keys={};
      Object.keys(a.h).concat(Object.keys(z.h)).forEach(function(k){keys[k]=1});
      Object.keys(keys).forEach(function(k){ var qa=a.h[k]?a.h[k][0]:0, qz=z.h[k]?z.h[k][0]:0, pz=z.h[k]?z.h[k][1]:(a.h[k]?a.h[k][1]:0); flow+=(qz-qa)*pz; });
      if(Va>0) g*=(Vz-flow)/Va;
      out.push({d:ds[i].d,me:(g-1)*100,sp:(z.spy/ds[0].s.spy-1)*100});
    }
    return out;
  }
  function lineChart(series,colors,fmt){   // series: [[{t,y}]], misma escala
    var W=340,H=140, all=[]; series.forEach(function(s){ s.forEach(function(p){ all.push(p) }) });
    var t0=Math.min.apply(null,all.map(function(p){return p.t})), t1=Math.max.apply(null,all.map(function(p){return p.t}));
    var mn=Math.min(0,Math.min.apply(null,all.map(function(p){return p.y}))), mx=Math.max(0,Math.max.apply(null,all.map(function(p){return p.y}))), pad=(mx-mn)*.12||1; mn-=pad; mx+=pad;
    function X(t){return 4+(t-t0)/Math.max(t1-t0,1)*(W-60)} function Y(v){return H-14-(v-mn)/(mx-mn)*(H-24)}
    var fin=series.map(function(s){ return s.length?Y(s[s.length-1].y)+4:0; }); if(fin.length>1&&Math.abs(fin[0]-fin[1])<14){ var md=(fin[0]+fin[1])/2, up=fin[0]<=fin[1]?0:1; fin[up]=md-7; fin[1-up]=md+7; }   // que las dos cifras no se pisen
    var svg='<svg class="chart" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><line x1="4" x2="'+(W-56)+'" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="var(--line)"/>';
    series.forEach(function(s,i){ if(s.length<2) return; var l=s[s.length-1];
      svg+='<path d="'+s.map(function(p,j){return (j?"L":"M")+X(p.t).toFixed(1)+" "+Y(p.y).toFixed(1)}).join(" ")+'" fill="none" stroke="'+colors[i]+'" stroke-width="'+(i?1.6:2)+'" stroke-linejoin="round" stroke-linecap="round"/>'+
        '<circle cx="'+X(l.t).toFixed(1)+'" cy="'+Y(l.y).toFixed(1)+'" r="3" fill="'+colors[i]+'"/>'+
        '<text x="'+(X(l.t)+8).toFixed(1)+'" y="'+fin[i].toFixed(1)+'" style="fill:'+colors[i]+';font-weight:600">'+esc(fmt(l.y))+'</text>'; });
    return svg+'</svg>';
  }
  function renderBench(b){
    var el=$("cBench"), bn=bench(b), tw=twr(), h='<div class="card-h"><h2>Tú frente al S&amp;P 500</h2></div>';
    if(bn){
      var diff=bn.actual-bn.spx, mx=Math.max(bn.actual,bn.spx,bn.net,1);
      h+='<p class="verdict">'+(Math.abs(diff)<0.5?"Vas igual que el S&amp;P 500":'Vas <span class="'+cls(diff)+'">'+esc(money(Math.abs(diff),0))+'</span> '+(diff>0?"por delante":"por detrás")+" del S&amp;P 500")+'</p>'+
        '<div class="vs">'+
        '<div class="vsr"><span>Tus acciones y ETFs</span><b class="num">'+esc(money(bn.actual,0))+'</b><span class="trk"><i style="width:'+(bn.actual/mx*100).toFixed(1)+'%;background:var(--ink)"></i></span></div>'+
        '<div class="vsr"><span>El mismo dinero en el S&amp;P 500</span><b class="num">'+esc(money(bn.spx,0))+'</b><span class="trk"><i style="width:'+(bn.spx/mx*100).toFixed(1)+'%;background:var(--muted)"></i></span></div>'+
        '<div class="vsr"><span>Lo que has metido</span><b class="num">'+esc(money(bn.net,0))+'</b><span class="trk"><i style="width:'+(Math.max(bn.net,0)/mx*100).toFixed(1)+'%;background:var(--on)"></i></span></div></div>'+
        '<p class="muted">Las mismas compras y ventas, los mismos días, desde el '+esc(dLabel(bn.first))+'. Sin dividendos.</p>';
      var ir=irrs(bn);
      if(ir&&!ir.early&&ir.me!=null) h+='<div class="stats">'+statCell("Tu rentabilidad al año",'<span class="'+cls(ir.me)+'">'+esc(pct(ir.me*100,1))+'</span>')+
          statCell("S&P 500, mismo dinero",ir.spx!=null?'<span class="'+cls(ir.spx)+'">'+esc(pct(ir.spx*100,1))+'</span>':"—")+'</div>'+
        '<p class="muted">Tiene en cuenta cuándo metiste cada euro (TIR). La tuya incluye dividendos.</p>';
    }
    if(tw&&tw.length>2){
      h+='<h3>Rentabilidad desde el '+esc(dLabel(tw[0].d))+'</h3>'+
        '<div class="keyrow"><span><i class="ln" style="background:var(--chart)"></i>Tu cartera</span><span><i class="ln" style="background:var(--muted)"></i>S&amp;P 500</span></div>'+
        lineChart([tw.map(function(p){return {t:dayMs(p.d),y:p.me}}),tw.map(function(p){return {t:dayMs(p.d),y:p.sp}})],["var(--chart)","var(--muted)"],function(v){return pct(v,1)})+
        '<p class="muted">Sin contar el dinero que añades o retiras.</p>';
    }
    if(!bn&&!(tw&&tw.length>2)){
      h+='<p class="lead">¿Lo estás haciendo mejor que si lo hubieras metido todo en el índice?</p>'+
        (state.tx.length?'<p class="muted">'+(HIST.SPY?"Falta el precio de alguna de tus posiciones. Vuelve en un momento.":NATIVE?"Cargando el histórico del S&amp;P 500 de Yahoo…":"Sin histórico del S&amp;P 500 en la web.")+'</p>':
          '<p class="muted vac">Importa tu extracto de Revolut para compararte con el S&amp;P 500.</p>'+
          '<div class="actions"><button type="button" class="btn primary" data-imp>Importar de Revolut</button></div>');
    }
    el.innerHTML=h;
  }

  /* ---------- distribución ---------- */
  function donut(parts,total,label){
    var R=58, C=2*Math.PI*R, off=0, gap=parts.length>1?2.2:0, svg='<svg viewBox="0 0 150 150" role="img" aria-label="Distribución"><g transform="rotate(-90 75 75)">';
    parts.forEach(function(p){ var len=p.v/total*C; if(len<=0) return;
      svg+='<circle cx="75" cy="75" r="'+R+'" fill="none" stroke="var('+p.c+')" stroke-width="20" stroke-dasharray="'+Math.max(len-gap,0.6).toFixed(2)+' '+(C-Math.max(len-gap,0.6)).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'"/>'; off+=len; });
    return svg+'</g><text x="75" y="76" text-anchor="middle" class="ctr">'+esc(label)+'</text><text x="75" y="94" text-anchor="middle" class="ctr2">total</text></svg>';
  }
  var POS_COLORS=["--c-stock","--c-etf","--au","--btc","--fiat","--ag","--up","--down"];
  function renderDist(b){
    var el=$("cDist"), parts=[];
    if(state.dview==="pos"){
      var its=b.items.filter(function(it){return it.val>0}).sort(function(x,y){return y.val-x.val}), rest=0;
      its.forEach(function(it,i){ if(i<7) parts.push({n:it.name,v:it.val,c:it.type==="coin"||it.type==="fiat"?ASSET[it.key].c:POS_COLORS[i%POS_COLORS.length]}); else rest+=it.val; });
      if(rest>0) parts.push({n:"Resto",v:rest,c:"--muted"});
    } else {
      var by={}; b.items.forEach(function(it){ if(it.val>0) by[it.cls]=(by[it.cls]||0)+it.val; });
      CLASSES.forEach(function(c){ if(by[c.k]>0) parts.push({n:c.name,v:by[c.k],c:c.c}); });
    }
    var h='<div class="card-h"><h2>Distribución</h2></div><div class="seg fit" role="group" aria-label="Agrupar por"><button type="button" data-d="cls" aria-pressed="'+(state.dview==="cls")+'">Tipo</button><button type="button" data-d="pos" aria-pressed="'+(state.dview==="pos")+'">Posición</button></div>';
    if(!(b.tot>0)){ el.innerHTML=h+'<p class="muted vac">Cuando añadas lo que tienes verás aquí cómo se reparte.</p>'; }
    else{
      var big=state.priv?"••••":(b.tot>=1e6?num(b.tot/1e6,2)+" M":b.tot>=1e4?num(b.tot/1000,1)+" mil":num(Math.round(b.tot),0));
      h+='<div class="donut">'+donut(parts,b.tot,big)+'<ul class="dleg">'+parts.map(function(p){
        return '<li><i class="sw" style="background:var('+p.c+')"></i><span class="n">'+esc(p.n)+'</span><span class="p">'+esc(peso(p.v/b.tot*100))+'</span></li>'; }).join("")+'</ul></div>';
      el.innerHTML=h;
    }
    el.querySelectorAll("[data-d]").forEach(function(x){ x.addEventListener("click",function(){ state.dview=x.dataset.d; save(); renderAnalisis(); }); });
  }

  /* ---------- inversión y ahorro del mes (aportaciones) ----------
     Dinero de tus ingresos que pasa a ser inversión o ahorro: sigue siendo tuyo, no es gasto.
     Cada aportación: {id, d, c (destino), v (euros: + metes, − sacas), n (qué), src ("manual" o "cartera"), s (símbolo, en acciones)}.
     Las compras y ventas del extracto de Revolut cuentan solas (txFlows); al cambiar cantidades en Cartera la app pregunta (askFlow). */
  var FCLS=CLASSES.filter(function(c){return c.k!=="dep"}).map(function(c){ return {k:c.k,name:c.k==="fiat"?"Efectivo y ahorro":c.name,c:c.c}; }).concat([{k:"otro",name:"Otros",c:"--muted"}]);
  var FCL={}; FCLS.forEach(function(c){ FCL[c.k]=c; });
  var FOBJ={stock:"acc",etf:"tarta",gold:"oro",silver:"plata",btc:"btc",fiat:"cash"};   // los mismos objetos que en Cartera; los ETFs, una tarta (un trozo de muchas empresas)
  function fChip(k,size){ var c=FCL[k]||FCL.otro; return '<span class="gico ob'+(size?" "+size:"")+'" style="--c:var('+c.c+')">'+(FOBJ[k]?'<img src="img/'+FOBJ[k]+'.webp" alt="">':'<svg aria-hidden="true"><use href="#gi-tag"/></svg>')+'</span>'; }
  function cleanFlows(list){ return (Array.isArray(list)?list:[]).filter(function(f){ return f&&isDay(f.d)&&FCL[f.c]&&isFinite(f.v)&&+f.v!==0; }).slice(-2000)
    .map(function(f){ var o={id:String(f.id||uid()).slice(0,40),d:f.d,c:f.c,v:Math.round(+f.v*100)/100,n:str(f.n,60),src:f.src==="cartera"?"cartera":"manual"}; if(isSym(f.s)) o.s=String(f.s).toUpperCase(); return o; }); }
  function low1(n){ return n==="ETFs"?n:n.toLowerCase(); }
  function eur(v,cur){ if(v==null||!isFinite(v)) return null; if(cur!=="USD") return v; var r=rate(); return r?v/r:null; }   // a euros
  function txFlows(m){   // compras y ventas de acciones y ETFs del extracto de Revolut en ese mes (o año)
    var out=[];
    state.tx.forEach(function(t){ if((t.k!=="B"&&t.k!=="S")||t.d.slice(0,m.length)!==m) return;
      var a=t.amt>0?t.amt:(t.px||0)*t.q, v=toDisp(a,t); if(v==null||!(v>0)) return;
      var p=state.pos.filter(function(x){return x.sym===t.sym})[0], k=p?p.kind:guessKind(t.sym);
      out.push({d:t.d,c:k,v:t.k==="B"?v:-v,n:(t.k==="B"?"Compra de ":"Venta de ")+(p&&p.name||t.sym),src:"revolut"}); });
    return out;
  }
  // un cambio de cantidad en Cartera que ya está en la cuenta de Revolut: mismo destino, sentido e importe parecido, ±7 días.
  // Puede ser un movimiento, los de un día o los de esos días juntos (dos retiradas y un solo cambio en Cartera).
  function enCuenta(c,v,d){ var a=addDays(d,-7), b=addDays(d,7), dia={}, tot=0;
    function es(x){ return Math.abs(x-v)<=Math.max(1,Math.abs(x)*0.05); }
    return state.gastos.some(function(g){ if(g.d<a||g.d>b||gInv(g)!==c) return false; var x=eur(gInvAmt(g),g.ccy==="USD"?"USD":"EUR"); if(x==null||(x<0)!==(v<0)) return false; tot+=x; dia[g.d]=(dia[g.d]||0)+x; return es(x); })||
      (tot!==0&&(es(tot)||Object.keys(dia).some(function(k){ return es(dia[k]); }))); }
  function monthFlows(m){   // todo lo metido (+) o sacado (−) en el mes (o en el año, «2026»), en la moneda elegida
    var out=state.flows.filter(function(f){ return f.d.slice(0,m.length)===m&&!(f.src==="cartera"&&enCuenta(f.c,f.v,f.d)); })
      .map(function(f){ return {d:f.d,c:f.c,v:conv(f.v,"EUR")||0,n:f.n,src:f.src,f:f}; }).concat(txFlows(m),gFlows(m),metFlows(m));
    return out.sort(function(a,z){ return a.d<z.d?1:a.d>z.d?-1:0; });
  }
  // lo metido y lo sacado van por separado: sacar dinero de una inversión no es «invertir en negativo», es dinero que vuelve
  function sumFlows(fl){ var S={in:0,out:0,by:{}}; fl.forEach(function(x){ var b=S.by[x.c]=S.by[x.c]||{in:0,out:0,fl:[]}; b.fl.push(x); if(x.v>0){ S.in+=x.v; b.in+=x.v; } else { S.out-=x.v; b.out-=x.v; } }); return S; }
  function addFlow(o){ o.id="f"+uid(); state.flows.push(o); }
  // al cambiar una cantidad en Cartera: ¿es dinero nuevo de este mes (o lo has sacado)?
  function askFlow(o){   // o: {c, est (euros, con signo, o null), what, s, si (qué hacer además si es que sí)}
    if(o.est!=null&&Math.abs(o.est)<1) return;
    if(o.est!=null&&enCuenta(o.c,o.est,dayKey(Date.now()))) return;   // ya cuenta: está en el extracto de la cuenta
    var add=o.est==null?o.add:o.est>0, ml=ymLabel(ym());
    setTimeout(function(){
      var f=openSheet({title:add?"¿Es dinero que has invertido?":"¿Has sacado este dinero?",saveLabel:"Sí, contarlo",
        body:'<p class="lead">'+(add?"Has añadido ":"Has quitado ")+'<b>'+esc(o.what)+'</b>.</p>'+
          '<p class="muted">'+(add?"Si es dinero nuevo de "+esc(ml)+", cuenta como inversión. Si ya lo tenías, elige «No».":
            "Si lo has vendido o sacado en "+esc(ml)+", cuenta como retirada. Si solo corriges la cantidad, elige «No».")+'</p>'+
          '<div class="fl"><label for="af-v">'+(add?"Dinero que has metido":"Dinero que has sacado")+'</label><div class="field"><input id="af-v" inputmode="decimal" autocomplete="off" placeholder="500"><span class="unit">€</span></div>'+
          (o.est!=null?'<span class="hint2">'+(o.paid?"Lo que has puesto que pagaste.":"Calculado con el precio de ahora. Cámbialo si fue otra cantidad.")+'</span>':'')+'</div>',
        onSave:function(fm){ var v=parseNum(fm.querySelector("#af-v").value);
          if(v===null||!isFinite(v)||v<=0) return "Escribe el importe, por ejemplo 500.";
          var rec={d:dayKey(Date.now()),c:o.c,v:(add?1:-1)*Math.round(v*100)/100,n:o.what.slice(0,60),src:"cartera"}; if(o.s) rec.s=o.s;
          if(o.si) o.si(); addFlow(rec); save(); }});
      f.querySelector("[data-x]").textContent=add?"No, ya lo tenía":"No, es una corrección";
      if(o.est!=null) f.querySelector("#af-v").value=fmtIn(Math.round(Math.abs(o.est)*100)/100,2);
    },280);
  }
  function posEur(p,q){ var qt=quoteOf(p.sym); if(qt&&qt.price>0) return eur(qt.price*q,"USD"); if(p.avg>0) return eur(p.avg*q,p.ccy||"USD"); return null; }
  // apuntar o cambiar una aportación a mano
  function openFlow(fl){
    if(fl&&fl.src==="met"){ openMet(fl.p.k,fl.p); return; }
    if(fl&&fl.src==="cuenta"){ var gs=fl.gs.slice().sort(function(a,b){ return a.d<b.d?1:-1; }), key=gKey(gs[0].desc), sale=fl.v<0, name=FCL[fl.c].name, auto=INV_AUTO.test(gs[0].desc);
      var f0=openSheet({title:auto?(sale?"Sacado de "+low1(name):fl.c==="btc"?"Redondeos y compras de bitcoin":"Compras de "+low1(name)):fl.n,
        body:'<p class="lead">'+(sale?"Has sacado ":"Has metido ")+'<b>'+esc(money(Math.abs(fl.v),2))+'</b> en '+esc(pl(gs.length,"movimiento","movimientos"))+(sale?". Ha vuelto a tu cuenta.":".")+'</p>'+
        '<ul class="flist">'+gs.slice(0,60).map(function(g){ return '<li><div class="frow"><span class="info"><span class="n">'+esc(dShort(g.d))+'</span></span><span class="a">'+esc(money(Math.abs(conv(gInvAmt(g),g.ccy==="USD"?"USD":"EUR")),2))+'</span></div></li>'; }).join("")+'</ul>'+
        '<button type="button" class="tlink" id="fl-noinv">No es una inversión</button>'});
      f0.querySelector("#fl-noinv").addEventListener("click",function(){ state.gInvR[key]="no"; gs.forEach(function(g){ delete g.inv; }); save(); sheet.close(); render(); });
      return; }
    if(fl&&fl.src==="revolut"){ openSheet({title:fl.n,body:'<p class="lead">'+'<b>'+esc(money(Math.abs(fl.v),2))+'</b>, el '+esc(dLabel(fl.d))+'</p><p class="muted">Viene de tu extracto de Revolut. Para cambiarla, impórtalo de nuevo.</p>'}); return; }
    var rec=fl&&fl.f, isNew=!rec, sel=rec?rec.c:null, out=rec?rec.v<0:false;
    var f=openSheet({title:"Inversión o ahorro",head:isNew?apHead("inv"):null,saveLabel:isNew?"Añadir":"Guardar",
      body:'<div class="two"><div class="fl"><label for="fl-v">Importe</label><div class="field big1"><input id="fl-v" inputmode="decimal" autocomplete="off" placeholder="0"><span class="unit">€</span></div></div>'+
        '<label class="fl">Día<div class="field"><input type="date" id="fl-d"></div></label></div>'+
        '<div class="seg fit" data-k="'+(out?"out":"in")+'" role="group" aria-label="Tipo"><button type="button" data-v="in" aria-pressed="'+(!out)+'">Meto dinero</button><button type="button" data-v="out" aria-pressed="'+out+'">Saco dinero</button></div>'+
        '<div class="fl"><span>Dónde</span><div class="gpick" role="radiogroup" aria-label="Dónde">'+FCLS.map(function(c){ return '<button type="button" role="radio" data-fc="'+c.k+'" aria-checked="'+(c.k===sel)+'">'+fChip(c.k,"sm")+'<span>'+esc(c.name)+'</span></button>'; }).join("")+'</div></div>'+
        (isNew?'<button type="button" class="btn" id="fl-met" hidden><svg aria-hidden="true"><use href="#i-plus"/></svg><span></span></button>':'')+
        '<label class="fl">Nota (opcional)<div class="field"><input type="text" id="fl-n" maxlength="60" autocomplete="off" placeholder="Compra de oro…"></div></label>',
      onSave:function(fm){
        var v=parseNum(fm.querySelector("#fl-v").value), d=fm.querySelector("#fl-d").value, n=fm.querySelector("#fl-n").value.trim().slice(0,60), o=fm.querySelector(".seg[data-k]").dataset.k==="out";
        if(!sel) return "Elige dónde lo has metido o de dónde lo has sacado.";
        if(v===null||!isFinite(v)||v<=0) return "Escribe el importe, por ejemplo 500.";
        if(!isDay(d)) return "Elige el día.";
        var r=rec||{}; r.d=d; r.c=sel; r.v=(o?-1:1)*Math.round(v*100)/100; r.n=n||FCL[sel].name; if(isNew){ r.src="manual"; addFlow(r); }
        gMonth=d.slice(0,7); save(); if(isNew) apuntado(o?"Retirada apuntada":"Inversión apuntada","flows",r);
      },
      onDelete:isNew?null:function(){ state.flows=state.flows.filter(function(x){return x!==rec}); save(); }});
    f.querySelectorAll("[data-fc]").forEach(function(b){ b.addEventListener("click",function(){ sel=b.dataset.fc; f.querySelectorAll("[data-fc]").forEach(function(x){ x.setAttribute("aria-checked",String(x===b)); }); metBtn(); }); });
    // oro y plata: mejor apuntar la pieza, que entra en Cartera y cuenta sola en su mes
    var mb=f.querySelector("#fl-met"); function metBtn(){ if(!mb) return; mb.hidden=!(METALS.indexOf(sel)>-1&&f.querySelector(".seg[data-k]").dataset.k==="in"); mb.lastChild.textContent="Elegir la moneda o el lingote"; }
    if(mb){ f.querySelector(".seg[data-k]").addEventListener("change",metBtn);
      mb.addEventListener("click",function(){ openMet(sel,null,{c:parseNum(f.querySelector("#fl-v").value),d:f.querySelector("#fl-d").value}); }); }
    var today=dayKey(Date.now()); f.querySelector("#fl-d").max=today;
    f.querySelector("#fl-d").value=rec?rec.d:(gMonth===ym()?today:addDays(addMonths(gMonth,1)+"-01",-1));
    if(rec){ f.querySelector("#fl-v").value=fmtIn(Math.abs(rec.v),2); f.querySelector("#fl-n").value=rec.n||""; }
    else setTimeout(function(){ f.querySelector("#fl-v").focus(); },60);
    return f;
  }

  /* ---------- reparto objetivo y dinero nuevo ----------
     Tu reparto ideal por tipo de activo (sin la fianza, que no se puede mover). La app enseña cuánto te desvías
     y cómo repartir el dinero nuevo para acercarte sin vender nada. */
  var TCLS=CLASSES.filter(function(c){return c.k!=="dep"}), newMoney=null;
  function cleanTarget(o){ var out={}, t=0; if(o&&typeof o==="object") TCLS.forEach(function(c){ var v=+o[c.k]; if(isFinite(v)&&v>0){ out[c.k]=Math.round(v*10)/10; t+=out[c.k]; } });
    return Math.abs(t-100)<0.6?out:{}; }
  function tgHoldings(b){ var by={}, tot=0; b.items.forEach(function(it){ if(it.val>0&&it.cls!=="dep"){ by[it.cls]=(by[it.cls]||0)+it.val; tot+=it.val; } }); return {by:by,tot:tot}; }
  function tgPlan(H,X){   // reparte X entre lo que más falta para llegar al objetivo (sin vender)
    var tg=state.target, T=H.tot+X, need={}, sum=0, out={};
    Object.keys(tg).forEach(function(k){ var d=tg[k]/100*T-(H.by[k]||0); if(d>0){ need[k]=d; sum+=d; } });
    Object.keys(need).forEach(function(k){ out[k]=X*need[k]/sum; }); return out;
  }
  function renderTarget(b){
    var el=$("cTarget"), tg=state.target, has=Object.keys(tg).length>0, H=tgHoldings(b);
    var h='<div class="card-h"><h2>Reparto objetivo</h2></div>';
    if(!(H.tot>0)){ el.innerHTML=h+'<p class="muted vac">Cuando añadas lo que tienes podrás fijar cómo quieres repartirlo.</p>'; return; }
    if(!has){
      el.innerHTML=h+'<p class="lead">Di cómo quieres repartir tu dinero (por ejemplo, 60 % ETFs y 40 % efectivo) y verás dónde meter el dinero nuevo.</p>'+
        '<div class="actions"><button type="button" class="btn primary" data-tedit>Fijar mi reparto</button></div>';
      el.querySelector("[data-tedit]").addEventListener("click",openTarget); return;
    }
    var keys=TCLS.filter(function(c){ return tg[c.k]||H.by[c.k]>0; }), worst=0;
    h+='<div class="tgs">'+keys.map(function(c){ var cur=H.by[c.k]||0, cp=cur/H.tot*100, tp=tg[c.k]||0, diff=tp/100*H.tot-cur; worst=Math.max(worst,Math.abs(cp-tp));
      return '<div class="tg"><span class="n"><i class="sw" style="background:var('+c.c+')"></i>'+esc(c.name)+'</span><span class="p"><b>'+esc(peso(cp))+'</b> de '+esc(peso(tp))+'</span>'+
        '<span class="trk"><i style="width:'+Math.min(cp,100).toFixed(1)+'%;background:var('+c.c+')"></i>'+(tp>0?'<em style="left:'+Math.min(tp,100).toFixed(1)+'%"></em>':'')+'</span>'+
        '<span class="x">'+(Math.abs(cp-tp)<1?"En su sitio":diff>0?"Faltan "+esc(money(diff,0)):"Sobran "+esc(money(-diff,0)))+'</span></div>'; }).join("")+'</div>'+
      '<p class="muted">'+(worst<2?"Estás en tu objetivo.":"La raya es tu objetivo.")+' No cuenta la fianza.</p>'+
      '<div class="tplan"><h3>¿Dónde meto el dinero nuevo?</h3><div class="inline"><div class="field"><input id="tNew" inputmode="decimal" autocomplete="off" placeholder="500" aria-label="Dinero nuevo"><span class="unit">'+(state.cur==="EUR"?"€":"$")+'</span></div></div><div class="kv" id="tPlan"></div></div>'+
      '<div class="cfoot"><button type="button" class="btn" data-tedit>Cambiar el objetivo</button></div>';
    el.innerHTML=h;
    el.querySelector("[data-tedit]").addEventListener("click",openTarget);
    var inp=el.querySelector("#tNew");
    function plan(){ var X=parseNum(inp.value), box=el.querySelector("#tPlan"); newMoney=inp.value;
      if(X===null||!isFinite(X)||X<=0){ box.innerHTML='<span class="k nota">Escribe cuánto vas a meter y te digo cómo repartirlo.</span>'; return; }
      var pl2=tgPlan(H,X), ks=Object.keys(pl2).filter(function(k){return pl2[k]>=0.5}).sort(function(a,z){return pl2[z]-pl2[a]});
      box.innerHTML=ks.map(function(k){ var c=TCLS.filter(function(x){return x.k===k})[0]; return '<span class="k"><i class="sw" style="background:var('+c.c+');"></i>'+esc(c.name)+'</span><span class="num">'+esc(money(pl2[k],0))+'</span>'; }).join(""); }
    if(newMoney) inp.value=newMoney;
    inp.addEventListener("input",plan); plan();
  }
  function openTarget(){
    var H=tgHoldings(book()), tg=state.target;
    var f=openSheet({title:"Reparto objetivo",saveLabel:"Guardar",
      body:'<p class="muted">El porcentaje que quieres de cada cosa.</p><div class="gbud">'+
        TCLS.map(function(c){ var cp=H.tot>0?(H.by[c.k]||0)/H.tot*100:0;
          return '<label class="gb"><i class="sw" style="background:var('+c.c+')"></i><span class="n">'+esc(c.name)+'</span><span class="x">Ahora, '+esc(peso(cp))+'</span><span class="field"><input inputmode="decimal" data-k="'+c.k+'" placeholder="0" autocomplete="off" aria-label="Objetivo de '+esc(c.name)+'"><span class="unit">%</span></span></label>'; }).join("")+'</div><p class="tsum" id="tSum"></p>'+
        (Object.keys(tg).length?'<button type="button" class="tlink" id="tDel">Quitar el objetivo</button>':''),
      onSave:function(fm){
        var out={}, t=0, bad=false;
        fm.querySelectorAll(".gbud input").forEach(function(inp){ var v=parseNum(inp.value); if(v===null) return; if(!isFinite(v)||v<0||v>100){ bad=true; return; } if(v>0){ out[inp.dataset.k]=Math.round(v*10)/10; t+=out[inp.dataset.k]; } });
        if(bad) return "Cada porcentaje tiene que estar entre 0 y 100.";
        if(Math.abs(t-100)>=0.6) return "Los porcentajes suman "+num(t,1)+" %. Tienen que sumar 100 %.";
        state.target=out; save();
      }});
    var ins=f.querySelectorAll(".gbud input");
    function sum(){ var t=0; ins.forEach(function(i){ var v=parseNum(i.value); if(v>0) t+=v; }); var e=f.querySelector("#tSum"); e.textContent=Math.abs(t-100)<0.6?"Suma 100 %":t<100?"Falta un "+num(100-t,1)+" % por repartir":"Te pasas un "+num(t-100,1)+" %"; e.className="tsum"+(Math.abs(t-100)<0.6?"":" bad"); }
    ins.forEach(function(i){ var v=tg[i.dataset.k]; if(v>0) i.value=fmtIn(v,v%1?1:0); i.addEventListener("input",sum); }); sum();
    var del=f.querySelector("#tDel"); if(del) del.addEventListener("click",function(){ state.target={}; save(); sheet.close(); render(); });
  }

  /* ---------- rentabilidad anual (TIR) ----------
     Tasa interna de retorno: la rentabilidad al año que explica tus compras, ventas y dividendos y lo que vale hoy,
     teniendo en cuenta cuándo metiste o sacaste cada euro. */
  function xirr(fl){
    if(fl.length<2) return null; var t0=fl[0].t;
    function f(r){ var s=0; for(var i=0;i<fl.length;i++) s+=fl[i].v/Math.pow(1+r,(fl[i].t-t0)/31557600000); return s; }
    var lo=-0.99, hi=10, flo=f(lo), fhi=f(hi); if(!isFinite(flo)||!isFinite(fhi)||flo*fhi>0) return null;
    for(var i=0;i<200;i++){ var mid=(lo+hi)/2, fm=f(mid); if(Math.abs(fm)<1e-6) return mid; if(flo*fm<0){ hi=mid; } else { lo=mid; flo=fm; } }
    return (lo+hi)/2;
  }
  function irrs(bn){
    if(!bn) return null; var fl=[];
    state.tx.forEach(function(t){ if(t.k!=="B"&&t.k!=="S"&&t.k!=="D") return;
      var a=t.k==="D"?t.amt:(t.amt>0?t.amt:(t.px||0)*t.q), v=toDisp(a,t); if(v==null||!(v>0)) return;
      fl.push({t:dayMs(t.d),v:t.k==="B"?-v:v,d:t.k==="D"}); });
    fl.sort(function(a,z){return a.t-z.t}); if(!fl.length) return null;
    var days=(Date.now()-fl[0].t)/864e5; if(days<180) return {early:true};
    var now=Date.now();
    return {me:xirr(fl.concat([{t:now,v:bn.actual}])),spx:xirr(fl.filter(function(x){return !x.d}).concat([{t:now,v:bn.spx}]))};
  }

  /* ---------- mejores y peores ---------- */
  function renderMovers(b){
    var el=$("cMovers"), its=b.items.filter(function(it){return it.type==="pos"&&it.gp!=null}).sort(function(x,y){return y.gp-x.gp});
    var h='<div class="card-h"><h2>Mejores y peores</h2></div>';
    if(!its.length){ el.innerHTML=h+'<p class="muted vac">Pon el precio medio de tus posiciones o importa el extracto.</p>'; return; }
    var list=its.length<=6?its:its.slice(0,3).concat(its.slice(-3));
    h+='<div class="movers">'+list.map(function(it,i){ return '<button type="button" class="mv" data-i="'+i+'"><span class="lg"></span><span class="n">'+esc(it.name)+'<small>'+esc(money(it.val,0))+'</small></span>'+
      '<span class="g '+cls(it.gp)+'">'+esc(pct(it.gp,1))+'<small>'+esc(signed(it.gain,0))+'</small></span></button>'+(its.length>6&&i===2?'<div class="sep"></div>':''); }).join("")+'</div>';
    el.innerHTML=h;
    el.querySelectorAll(".mv").forEach(function(x){ var it=list[+x.dataset.i]; x.querySelector(".lg").replaceWith(logoNode(it.p)); x.addEventListener("click",function(){ openPos(it.p); }); });
  }

  /* ---------- sectores y exposición real ---------- */
  function ixOf(p){ var s=ALIAS[p.sym]||p.sym; return EU_CAT[s]?EU_CAT[s].ix:US_IX[s]||null; }
  function renderSect(b){
    var el=$("cSect"), by={}, eq=0, nodata=0, pending=0;
    b.items.forEach(function(it){ if(it.type!=="pos"||!(it.val>0)) return; eq+=it.val;
      if(it.p.kind==="etf"){ var f=FONDOS[ixOf(it.p)]; if(f&&Object.keys(f.sec).length){ var ss=0; Object.keys(f.sec).forEach(function(k){ss+=f.sec[k]});
          Object.keys(f.sec).forEach(function(k){ var key=SECT_ES[k]?k:"other"; by[key]=(by[key]||0)+it.val*f.sec[k]/ss; }); }
        else { by.etf_nd=(by.etf_nd||0)+it.val; nodata++; } }
      else { var s=sectorOf(it.p.ind); if(!s){ s="pending"; pending++; } by[s]=(by[s]||0)+it.val; } });
    var h='<div class="card-h"><h2>Sectores</h2></div>';
    if(!(eq>0)){ el.innerHTML=h+'<p class="muted vac">Aparecen cuando tengas acciones o ETFs con precio.</p>'; return; }
    var name={other:"Otros",etf_nd:"ETFs sin desglose",pending:"Cargando sector…"}, rows=Object.keys(by).sort(function(a,z){return by[z]-by[a]});
    h+='<div class="hbars">'+rows.map(function(k){ var p=by[k]/eq*100;
      return '<div class="hb"><span class="n">'+esc(SECT_ES[k]||name[k]||k)+'</span><span class="p">'+esc(peso(p))+'</span><span class="trk"><i class="a" style="width:'+p.toFixed(1)+'%"></i></span></div>'; }).join("")+'</div>'+
      (nodata?'<p class="muted">'+pl(nodata,"ETF aún sin desglose","ETFs aún sin desglose")+'.</p>':'');
    el.innerHTML=h;
  }
  var XKEY={"BRK-B":"BRK.B","BRK/B":"BRK.B","GOOG":"GOOGL","FB":"META"};
  function renderXray(b){
    var el=$("cXray"), ex={}, eq=0, etfV=0, covered=0, missing=[], names={};
    b.items.forEach(function(it){ if(it.type!=="pos"||!(it.val>0)) return; eq+=it.val; var p=it.p;
      if(p.kind!=="etf"){ var k=XKEY[p.sym]||p.sym; ex[k]=ex[k]||{d:0,e:0}; ex[k].d+=it.val; names[k]=p.name||p.sym; return; }
      etfV+=it.val; var f=FONDOS[ixOf(p)]; if(!f||!f.top.length){ missing.push(p.sym); return; }
      f.top.forEach(function(t){ var k=XKEY[t[0]]||t[0]; ex[k]=ex[k]||{d:0,e:0}; ex[k].e+=it.val*t[2]; if(!names[k]) names[k]=nice(t[1])||k; covered+=it.val*t[2]; });
    });
    var h='<div class="card-h"><h2>Exposición real</h2></div>';
    if(!(etfV>0)){ el.hidden=true; return; } el.hidden=false;
    if(!Object.keys(FONDOS).length){ el.innerHTML=h+'<p class="muted">Tus ETFs también tienen acciones dentro. Para verlo hace falta la composición de los índices'+(NATIVE?', que se está cargando de Yahoo.':'. En la web ya no se actualiza: en la app de Android llega sola.')+'</p>'; return; }
    state.pos.forEach(function(p){ if(names[XKEY[p.sym]||p.sym]&&p.name) names[XKEY[p.sym]||p.sym]=p.name; });
    var rows=Object.keys(ex).map(function(k){return {k:k,d:ex[k].d,e:ex[k].e,t:ex[k].d+ex[k].e}}).sort(function(a,z){return z.t-a.t}).slice(0,10), mx=rows.length?rows[0].t:1;
    h+='<p class="muted">Las empresas que más pesan, contando las que hay dentro de tus ETFs.</p>'+
      '<div class="keyrow"><span><i style="background:var(--bar)"></i>Directo</span><span><i style="background:color-mix(in srgb,var(--bar) 45%,transparent)"></i>Dentro de tus ETFs</span></div>'+
      '<div class="hbars">'+rows.map(function(r){
        return '<div class="hb"><span class="n">'+esc(names[r.k]||r.k)+'</span><span class="p">'+esc(peso(r.t/eq*100))+'</span>'+
          '<span class="trk"><i class="a" style="width:'+(r.d/mx*100).toFixed(1)+'%"></i><i class="b" style="width:'+(r.e/mx*100).toFixed(1)+'%"></i></span>'+
          '<span class="x">'+(r.d>0?esc(money(r.d,0))+" directo":"")+(r.d>0&&r.e>0?" y ":"")+(r.e>0?esc(money(r.e,0))+" en ETFs":"")+'</span></div>'; }).join("")+'</div>'+
      '<p class="muted">Solo se conocen las 10 mayores de cada ETF: el otro '+esc(num(Math.max(0,(etfV-covered)/etfV*100),0))+'\u00a0% está en cientos de empresas.'+(missing.length?" Sin composición todavía: "+esc(missing.join(", "))+".":"")+'</p>';
    el.innerHTML=h;
  }

  /* ---------- dividendos ---------- */
  function renderDivs(){
    var el=$("cDivs"), h='<div class="card-h"><h2>Dividendos</h2></div>';
    if(!state.tx.length){ el.innerHTML=h+'<p class="muted vac">Importa el extracto de Revolut para ver tus dividendos.</p>'; return; }
    var dv=txDivs(); if(!dv.length){ el.innerHTML=h+'<p class="muted vac">Tu extracto no tiene dividendos.</p>'; return; }
    var y=String(new Date().getFullYear()), py=String(+y-1), ty=0, tp=0, all=0, bySym={}, byM={};
    dv.forEach(function(t){ var v=t.disp||0; all+=v; if(t.d.slice(0,4)===y) ty+=v; if(t.d.slice(0,4)===py) tp+=v; bySym[t.sym]=(bySym[t.sym]||0)+v; byM[t.d.slice(0,7)]=(byM[t.d.slice(0,7)]||0)+v; });
    var months=[]; for(var i=11;i>=0;i--) months.push(addMonths(ym(),-i)); var mx=Math.max.apply(null,months.map(function(m){return byM[m]||0}))||1;
    h+='<div class="stats">'+statCell("En "+y,esc(money(ty,2)))+statCell("En "+py,esc(money(tp,2)))+statCell("Últimos 12 meses",esc(money(months.reduce(function(s,m){return s+(byM[m]||0)},0),2)))+statCell("Desde el principio",esc(money(all,2)))+'</div>'+
      '<div class="mbars" aria-label="Dividendos por mes">'+months.map(function(m){ var v=byM[m]||0; return '<div><i class="'+(v>0?"":"z")+'" style="height:'+(v>0?Math.max(v/mx*70,4):2).toFixed(0)+'px"></i><span>'+esc(MONTHS[+m.slice(5)-1].slice(0,1).toUpperCase())+'</span></div>'; }).join("")+'</div>'+
      '<div class="kv">'+Object.keys(bySym).sort(function(a,z){return bySym[z]-bySym[a]}).slice(0,6).map(function(s){
        var p=state.pos.filter(function(x){return x.sym===s})[0]; return '<span class="k">'+esc(p&&p.name||s)+'</span><span class="num">'+esc(money(bySym[s],2))+'</span>'; }).join("")+'</div>'+
      '<p class="muted">Tal como aparecen en el extracto, con la retención aplicada.</p>';
    el.innerHTML=h;
  }

  /* ---------- ganancias realizadas (ventas) ---------- */
  function renderReal(){
    var el=$("cReal"), h='<div class="card-h"><h2>Ganancias realizadas</h2></div>';
    if(!state.tx.length){ el.innerHTML=h+'<p class="muted vac">Importa el extracto de Revolut para ver, por años, lo ganado o perdido al vender.</p>'; return; }
    var r=fifo(state.tx), by={};
    if(!r.real.length){ el.innerHTML=h+'<p class="muted vac">Aún no has vendido nada.</p>'; return; }
    r.real.forEach(function(x){ var yr=x.d.slice(0,4), o=by[yr]||(by[yr]={n:0,g:0,ok:true,proc:0});
      o.n++; var g=null;
      if(state.cur==="EUR"&&x.procE!=null&&x.costE!=null){ g=x.procE-x.costE; o.proc+=x.procE; }
      else if(x.procN!=null&&x.costN!=null){ g=conv(x.procN-x.costN,x.ccy==="EUR"?"EUR":"USD"); o.proc+=conv(x.procN,x.ccy==="EUR"?"EUR":"USD")||0; }
      if(g==null) o.ok=false; else o.g+=g; });
    h+='<div class="ytable"><span class="h">Año</span><span class="h r">Ventas</span><span class="h r">Resultado</span>'+Object.keys(by).sort().reverse().map(function(yr){ var o=by[yr];
      return '<span>'+yr+'</span><span class="r muted">'+o.n+' por '+esc(money(o.proc,0))+'</span><span class="r num '+(o.ok?cls(o.g):"")+'"><b>'+(o.ok?esc(signed(o.g,2)):"—")+'</b></span>'; }).join("")+'</div>'+
      '<p class="muted">Orientativo y sin comisiones. Para la renta, usa el informe de Revolut.'+(r.warn.length?" Hay ventas de "+esc(r.warn.filter(function(s,i,a){return a.indexOf(s)===i}).join(", "))+" sin compras anteriores en el extracto: descarga el extracto desde el principio.":"")+'</p>';
    el.innerHTML=h;
  }

  function renderAnalisis(){
    if(state.tab!=="analisis") return;
    Promise.resolve().then(foldAll);
    var b=book();
    renderBench(b); renderDist(b); renderTarget(b); renderMovers(b); renderSect(b); renderXray(b); renderDivs(); renderReal();
    ["cBench","cDist","cTarget","cMovers","cSect","cXray","cDivs","cReal"].forEach(function(id){ var el=$(id); el.hidden=(!el.innerHTML||!!el.querySelector(".vac"))&&!pg.contains(el); });
    renderCuads(b); [["spx","cBench"],["reparto","cDist"],["reparto","cTarget"]].forEach(function(x){ var el=$(x[1]); if(!pg.contains(el)&&$("cuads").querySelector('[data-q="'+x[0]+'"]')) el.hidden=true; });   // lo que tiene cuadro se abre desde él
    var algo=hayDatos(), falta=[]; $("cHist").hidden=!algo; if(!algo) $("cmpCard").hidden=true;
    if(!state.tx.length) falta=["si le ganas al S&P 500","tus dividendos","lo ganado al vender"]; if($("cMovers").hidden) falta.push("tus mejores y peores posiciones");
    $("cMore").hidden=!falta.length;
    if(falta.length) $("cMore").innerHTML='<h3>'+(algo?"Ver más":"Aún no hay nada que analizar")+'</h3><p class="muted">'+(algo?"":"Añade lo que tienes en Cartera. ")+(state.tx.length?"Pon el precio medio de tus acciones y ETFs para ver ":"Importa tu extracto de inversiones de Revolut para ver ")+
      esc(falta.slice(0,-1).join(", ")+(falta.length>1?" y ":"")+falta[falta.length-1])+'.</p><div class="cfoot">'+(state.tx.length?"":'<button type="button" class="btn" data-imp>Importar de Revolut</button>')+(algo?"":'<button type="button" class="btn" data-gocart>Ir a Cartera</button>')+'</div>';
    document.querySelectorAll("#tab-analisis [data-gocart]").forEach(function(x){ x.addEventListener("click",function(){ showTab("cartera"); }); });
    document.querySelectorAll("#tab-analisis [data-imp]").forEach(function(x){ x.addEventListener("click",function(){ $("revFile").click(); }); });
  }

