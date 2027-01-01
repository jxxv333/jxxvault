  /* ---------- oro y plata: monedas y lingotes ----------
     state.met es la lista de lo que tienes: {id, k ("gold"|"silver"), t ("coin"|"bar"|"g"), m (modelo del catálogo u "otra"), n (nombre
     entero), z (tamaño, corto), g (gramos de metal FINO de cada una), u (cuántas), c y cur (lo que pagaste en total, opcional), nt (nota)}.
     t "g" son gramos sin detallar (g=1): ahí va lo que se apuntaba antes. Todo vale su metal fino a precio spot, sin prima.
     state.q y state.cost se calculan de esta lista (metSync) y los siguen usando el resto de la app y las versiones anteriores. */
  function metOz(){ var N={"1":1,"1/2":1/2,"1/4":1/4,"1/10":1/10,"1/20":1/20,"1/25":1/25,"2":2,"5":5,"10":10,"100":100};
    return [].slice.call(arguments).map(function(x){ return {z:x+" oz",g:N[x]*OZ}; }); }
  function metG(){ return [].slice.call(arguments).map(function(x){ return {z:x>=1000?num(x/1000,1)+" kg":num(x,1)+" g",g:x}; }); }
  // el peso es el del oro o la plata que llevan: un Krugerrand de 1 oz pesa 33,9 g, pero tiene 31,1 g de oro. x: 1 = va en «Más monedas»
  var MET_COINS={
    gold:[
      {m:"krug",n:"Krugerrand",s:metOz("1","1/2","1/4","1/10")}, {m:"maple",n:"Maple Leaf",s:metOz("1","1/2","1/4","1/10","1/20").concat(metG(1))},
      {m:"phil",n:"Filarmónica",s:metOz("1","1/2","1/4","1/10","1/25")}, {m:"brit",n:"Britannia",s:metOz("1","1/2","1/4","1/10")},
      {m:"kang",n:"Canguro",s:metOz("1","1/2","1/4","1/10")}, {m:"eagle",n:"American Eagle",s:metOz("1","1/2","1/4","1/10")},
      {m:"buff",n:"Buffalo",s:metOz("1")}, {m:"sov",n:"Soberano",s:[{z:"Entero",g:7.3224,n:"Soberano",b:"1 £"},{z:"Medio",g:3.6612,n:"Medio soberano",b:"½ £"}]},
      {m:"panda",n:"Panda",x:1,s:metG(30,15,8,3,1).concat(metOz("1","1/2","1/4","1/10","1/20"))}, {m:"lib",n:"Libertad",x:1,s:metOz("1","1/2","1/4","1/10","1/20")},
      {m:"lunar",n:"Lunar",x:1,s:metOz("1","1/2","1/4","1/10","1/20")},
      {m:"fr",n:"Francos",x:1,s:[{z:"20 francos",g:5.8064,n:"20 francos",b:"20 F"},{z:"10 francos",g:2.9032,n:"10 francos",b:"10 F"}]},
      {m:"pes",n:"Pesetas (Alfonso)",x:1,s:[{z:"25 pesetas",g:7.2581,n:"25 pesetas",b:"25 pta"},{z:"20 pesetas",g:5.8064,n:"20 pesetas",b:"20 pta"}]},
      {m:"cent",n:"Centenario",x:1,s:[{z:"50 pesos",g:37.5,n:"Centenario 50 pesos",b:"50 $"}]}, {m:"cor",n:"100 coronas",x:1,s:[{z:"100 coronas",g:30.4878,n:"100 coronas",b:"100 K"}]},
      {m:"duc",n:"Ducados",x:1,s:[{z:"4 ducados",g:13.77,n:"4 ducados",b:"4 D"},{z:"1 ducado",g:3.4424,n:"1 ducado",b:"1 D"}]}, {m:"de",n:"Double Eagle",x:1,s:[{z:"20 dólares",g:30.0926,n:"Double Eagle 20 $",b:"20 $"}]}
    ],
    silver:[
      {m:"maple",n:"Maple Leaf",s:metOz("1")}, {m:"phil",n:"Filarmónica",s:metOz("1")}, {m:"brit",n:"Britannia",s:metOz("1")}, {m:"krug",n:"Krugerrand",s:metOz("1")},
      {m:"eagle",n:"American Eagle",s:metOz("1")}, {m:"kang",n:"Canguro",s:metOz("1")}, {m:"kook",n:"Kookaburra",s:metOz("1","2","10").concat(metG(1000))},
      {m:"arca",n:"Arca de Noé",s:metOz("1/4","1/2","1","5","10").concat(metG(1000))},
      {m:"koala",n:"Koala",x:1,s:metOz("1").concat(metG(1000))}, {m:"lunar",n:"Lunar",x:1,s:metOz("1/2","1","2","5","10").concat(metG(1000))},
      {m:"panda",n:"Panda",x:1,s:metG(30).concat(metOz("1"))}, {m:"lib",n:"Libertad",x:1,s:metOz("1/20","1/10","1/4","1/2","1","2","5")},
      {m:"eur",n:"12, 20 o 30 €",x:1,s:[{z:"18 g de ley 925",g:16.65,n:"Moneda de 12, 20 o 30 €",b:"€"}]},
      {m:"pes",n:"Pesetas",x:1,s:[{z:"2.000 pesetas",g:16.65,n:"2.000 pesetas",b:"2000"},{z:"100 pesetas (1966)",g:15.2,n:"100 pesetas",b:"100"},{z:"Duro (5 pesetas)",g:22.5,n:"Duro de plata",b:"5 pta"}]},
      {m:"dol",n:"Dólar Morgan o Peace",x:1,s:[{z:"1 dólar",g:24.057,n:"Dólar Morgan o Peace",b:"1 $"}]}, {m:"tal",n:"Tálero María Teresa",x:1,s:[{z:"1 tálero",g:23.389,n:"Tálero María Teresa",b:"1 T"}]}
    ]
  };
  var MET_BARS={ gold:metG(1,2,2.5,5,10,20).concat(metOz("1"),metG(50,100,250,500,1000)), silver:metOz("1").concat(metG(50,100,250),metOz("10"),metG(500,1000),metOz("100"),metG(5000)) };
  var METALS=["gold","silver"], metOpen={};
  function cleanMet(list){ return (Array.isArray(list)?list:[]).filter(function(p){ return p&&(p.k==="gold"||p.k==="silver")&&/^(coin|bar|g)$/.test(p.t)&&+p.g>0&&isFinite(p.g)&&+p.u>0&&isFinite(p.u); }).slice(0,500)
    .map(function(p){ var o={id:String(p.id||uid()).slice(0,40),k:p.k,t:p.t,g:p.t==="g"?1:+p.g,u:+p.u};
      if(p.t!=="g"){ o.m=/^[a-z]{1,12}$/.test(p.m)?p.m:"otra"; o.n=str(p.n,60).trim()||(p.t==="bar"?"Lingote":"Moneda"); o.z=str(p.z,24); }
      if(+p.c>0&&isFinite(p.c)&&isCur(p.cur)){ o.c=+p.c; o.cur=p.cur; }
      if(typeof p.nt==="string"&&p.nt.trim()) o.nt=p.nt.trim().slice(0,80);
      if(isDay(p.d)) o.d=p.d;                                                      // día de compra: con lo pagado, cuenta como inversión de su mes
      if(typeof p.pg==="string"&&p.pg) o.pg=p.pg.slice(0,140);                     // el pago en la cuenta (id del gasto)
      return o; }); }
  /* Cada pieza con lo pagado y su día es una inversión de ese mes (no hace falta apuntarla aparte). Si se pagó con la cuenta de
     Revolut, «pg» es ese movimiento: cuenta la pieza y el pago deja de ser gasto (g.inv) sin sumar dos veces. */
  function metPagos(){ var o={}; state.met.forEach(function(p){ if(p.pg&&p.c>0&&p.d) o[p.pg]=1; }); return o; }
  function metFlows(m){ return state.met.filter(function(p){ return p.c>0&&p.d&&p.d.slice(0,m.length)===m; }).map(function(p){ return {d:p.d,c:p.k,v:conv(p.c,p.cur)||0,n:metN(p),src:"met",p:p}; }); }
  function metN(p){ return p.t==="g"?num(p.u,2)+" g de "+ASSET[p.k].name.toLowerCase():p.u===1?p.n:num(p.u,2)+" × "+p.n; }
  // el pago de una pieza entre los movimientos de la cuenta: mismo importe (al céntimo, «x») o casi, ±10 días
  function metPago(k,c,d,yo,antes){ var a=addDays(d,-(antes||10)), b=addDays(d,10), us=metPagos(), l=[]; if(yo&&yo.pg) delete us[yo.pg];
    state.gastos.forEach(function(g){ if(g.k!=="out"||g.d<a||g.d>b||us[g.id]) return; var i=gInv(g); if(i&&i!==k) return;
      var v=eur(g.amt,g.ccy==="USD"?"USD":"EUR"), dif=v==null?1e9:Math.abs(v-c); if(dif>Math.max(0.01,c*0.01)) return; l.push({g:g,x:dif<0.011,s:dif+Math.abs(dDate(g.d)-dDate(d))/864e7}); });
    return l.sort(function(p,q){ return p.s-q.s; })[0]||null; }
  function metOf(k){ return state.met.filter(function(p){ return p.k===k; }); }
  function metLoose(k){ return state.met.filter(function(p){ return p.k===k&&p.t==="g"; })[0]||null; }
  // al abrir los datos: lo que se apuntaba en gramos (o viene de una copia antigua) pasa a la lista, con lo que se pagó
  function metLoad(list){
    state.met=cleanMet(list);
    METALS.forEach(function(k){ var l=metOf(k), sum=l.reduce(function(s,p){ return s+p.g*p.u; },0), rest=(state.q[k]||0)-sum, c=state.cost[k];
      if(rest<=0.005) return;
      var g=metLoose(k); if(g){ g.u+=rest; return; }
      g={id:uid(),k:k,t:"g",g:1,u:rest}; if(!l.length&&c){ g.c=c.v; g.cur=c.cur; } state.met.push(g); });
    metSync();
  }
  function metSync(){   // total en gramos y lo pagado (solo si se sabe de todo)
    METALS.forEach(function(k){ var l=metOf(k), g=0, c=0, all=l.length>0, cur=l.length&&l.every(function(p){ return p.cur===l[0].cur; })?l[0].cur:"EUR", r=(market&&market.rate)||1.15;
      l.forEach(function(p){ g+=p.g*p.u; if(!(p.c>0)) all=false; else c+=p.cur===cur?p.c:cur==="EUR"?p.c/r:p.c*r; });
      state.q[k]=Math.round(g*1e8)/1e8;
      if(all) state.cost[k]={v:Math.round(c*100)/100,cur:cur}; else delete state.cost[k]; });
  }
  // lo pagado que se conoce y qué parte del metal cubre: la ganancia solo se calcula sobre esa parte
  function metCost(k){ var c=null, g=0, t=0; metOf(k).forEach(function(p){ t+=p.g*p.u; if(!(p.c>0)) return; var v=conv(p.c,p.cur); if(v==null) return; c=(c||0)+v; g+=p.g*p.u; }); return {c:c,part:t>0?g/t:1}; }
  function metName(p){ return p.t==="g"?"Sin detallar":p.n; }
  // spot de verdad (CoinGecko, loadSpot()); si falta, es viejo o no cuadra con el token de oro o plata, null y se usa el token
  function metSpot(k){ var s=market&&market.spot, c=market&&market.by[ASSET[k].id]; if(!s||!(s[k]>0)||market.at-s.at>6*3600000) return null;
    return c&&c.price>0&&Math.abs(s[k]/c.price-1)>0.1?null:{v:s[k],at:s.at}; }
  function metPrice(k){ var pu=coinUSD(k); return pu==null?null:conv(pu,"USD"); }   // un gramo fino
  function metAmt(p){ return (p.t==="g"?"":qty(p.u,0)+(p.u===1&&!state.priv?" unidad, ":" unidades, "))+qty(p.g*p.u,2)+" g"; }
  // la marca redonda (moneda) o cuadrada (lingote) lleva el tamaño: 1/4, 10 g, ½ £…
  function metBadge(p){ var s=document.createElement("span"), z=p.t==="g"?"g":p.z||"";
    if(p.t==="coin"){ var c=MET_COINS[p.k].filter(function(x){ return x.m===p.m; })[0], sz=c&&c.s.filter(function(x){ return x.z===p.z; })[0]; if(sz&&sz.b) z=sz.b; }
    s.className="logo met"+(p.t==="bar"?" bar":""); s.style.setProperty("--c","var("+ASSET[p.k].c+")"); s.textContent=z||ASSET[p.k].sym; if(z.length>4) s.classList.add("sm"); return s; }

  /* Oro y Plata se abren en su página: el estuche con cada pieza en su hueco y, debajo, el gráfico, las cifras y la lista */
  function pgMet(k){
    metOpen[k]=true; $("f-"+k).dataset.v="";
    openPg({k:"met",t:ASSET[k].name,cards:["f-"+k],add:{l:"Añadir moneda o lingote",f:function(){ openMet(k); }},draw:function(box,primera){ drawMet(k,box,primera); },fin:function(){ metOpen[k]=false; $("f-"+k).hidden=true; }});
  }
  function drawMet(k,box,primera){
    var b=book(), e=$("metE"), l=metOf(k), it=b.items.filter(function(x){ return x.key===k; })[0]||{}, c={coin:0,bar:0}, n=[];
    if(!e){ e=document.createElement("div"); e.id="metE"; e.innerHTML='<div class="pg-fig"><p class="hl"></p><div class="big"></div><p class="chg"></p></div><div class="est"></div>'; e.querySelector(".hl").textContent="En "+ASSET[k].name.toLowerCase(); box.prepend(e); }
    bigMoney(e.querySelector(".big"),it.val==null?(l.length?null:0):it.val);
    l.forEach(function(p){ if(c[p.t]!=null) c[p.t]+=p.u; }); if(c.coin) n.push(pl(c.coin,"moneda","monedas")); if(c.bar) n.push(pl(c.bar,"lingote","lingotes"));
    e.querySelector(".chg").textContent=[state.priv?"":n.join(" y "),it.val>0&&b.tot>0?peso(it.val/b.tot*100)+" de lo que tienes":""].filter(Boolean).join(" · ");
    estuche(k,e.querySelector(".est"),l,primera); renderMet(k,b);
  }
  // cuánto abulta cada pieza al lado de las otras: una onza, 1; un décimo, la mitad
  function metTam(p){ return p.t==="g"?.8:Math.max(.5,Math.min(1.12,Math.pow(p.g/OZ,.27)))*(p.t==="bar"?1.12:1); }
  /* El estuche: un hueco por pieza (con más de 12, uno por modelo y cuántas hay) y el primero libre, para añadir. Con los importes ocultos, cerrado */
  function estuche(k,box,l,primera){
    var s=[k,state.priv,box.clientWidth].concat(state.priv?[]:l.map(function(p){ return p.id+pzClave(p)+p.u; })).join("/"); if(box.dataset.s===s) return; box.dataset.s=s; box.textContent=""; box.classList.toggle("cerrado",state.priv); box.classList.toggle("cae",!!primera&&!state.priv&&!still());
    if(state.priv){ box.innerHTML='<button type="button" aria-label="Mostrar importes"><img src="img/estuche-cerrado.webp" alt="" width="760" height="531"></button>'; box.firstChild.addEventListener("click",function(){ $("privBtn").click(); }); return; }
    var H=[], tot=l.reduce(function(a,p){ return a+(p.t==="g"?1:Math.max(1,Math.round(p.u))); },0), or={coin:0,bar:1,g:2};
    l.slice().sort(function(x,y){ return or[x.t]-or[y.t]||y.g-x.g||(x.m<y.m?-1:x.m>y.m?1:0); }).forEach(function(p){ var n=p.t==="g"?1:Math.max(1,Math.round(p.u)); if(tot>12) H.push({p:p,n:n}); else while(n--) H.push({p:p,n:1}); });
    var N=H.length+1, col=N<=4?2:N<=9?3:4, max=H.reduce(function(a,h){ return Math.max(a,metTam(h.p)); },0)||1, W=Math.min(box.clientWidth||328,400)-40, lado=Math.floor((W-(col-1)*8)/col); if(!H.length) col=3, lado=Math.floor((W-16)/3);
    box.style.setProperty("--col",col); box.style.setProperty("--l",lado+"px");
    for(var i=0;i<Math.ceil(N/col)*col;i++) (function(i){ var h=H[i], b=document.createElement(i<N?"button":"i"), y=document.createElement("span"); y.className="hoyo"; b.appendChild(y); b.className="hu"; b.style.setProperty("--i",i);
      if(h){ var p=h.p, t=pzEs(p), d=Math.round(lado*Math.min(1,metTam(p)/max)), o={rz:t==="coin"?[-.05,.03,.09,-.02,.05,-.08][i%6]:0,luz:[((i%col)/(col-1||1)-.5)*.3,(.5-Math.floor(i/col)/Math.max(1,Math.ceil(N/col)-1))*.16]};
        y.classList.add(t); y.style.width=Math.round(d*(t==="bar"?.62:1))+"px"; y.style.height=d+"px"; b.setAttribute("aria-label",(h.n>1?num(h.n,0)+" × ":"")+metName(p));
        for(var j=Math.min(3,h.n);j--;){ var z=pieza(p,d,o); if(j) z.style.marginTop=-j*3+"px"; if(j) z.classList.add("atras"); y.appendChild(z); }
        if(h.n>1){ var q=document.createElement("small"); q.textContent="×"+num(h.n,0); b.appendChild(q); }
        b.addEventListener("click",function(){ openPieza(k,p); }); }
      else { y.classList.add("coin"); y.style.width=y.style.height=Math.round(lado*(H.length?Math.min(1,.94/max):1))+"px"; if(i===H.length){ b.setAttribute("aria-label","Añadir moneda o lingote"); y.innerHTML='<svg aria-hidden="true"><use href="#i-plus"/></svg>'; b.addEventListener("click",function(){ openMet(k); }); } }
      if(b.tagName==="BUTTON") b.type="button"; box.appendChild(b); })(i);
  }
  // la ficha de una pieza: la moneda en grande, que se gira con el dedo, y lo suyo
  function openPieza(k,p){
    if(p.t==="g"){ openMet(k,p); return; }
    var u=metPrice(k), v=u==null?null:u*p.g*p.u, c=p.c>0?conv(p.c,p.cur):null, g=v!=null&&c!=null?v-c:null, tres=!!g3();
    var f=openSheet({head:(tres?'<button type="button" class="gira" aria-label="Girar para ver el otro lado"><canvas></canvas></button>':'')+'<h2 id="sheetTitle"></h2>',
      body:'<div class="gh"><b class="gh-v">'+(v==null?"—":esc(money(v,2)))+'</b><span class="gh-s">'+(g!=null?gainSpan(g,c>0?g/c*100:null)+" desde que "+(p.u>1?"las":p.t==="bar"?"lo":"la")+" compraste":"a precio spot")+'</span></div><div class="rstats">'+
        (p.u>1?statRow("Tienes",qty(p.u,0),v==null?"":money(v/p.u,2)+" cada un"+(p.t==="bar"?"o":"a")):"")+statRow((k==="gold"?"Oro fino":"Plata fina"),qty(p.g*p.u,2)+" g",qty(p.g*p.u/OZ,2)+" oz")+
        (c!=null?statRow("Pagaste",money(c,2)):"")+(p.d?statRow("Día de compra",dLabel(p.d,true)):"")+(p.nt?statRow("Nota",p.nt):"")+'</div>',
      pie:'<button type="button" class="btn primary" data-cam>Cambiar</button>'});
    f.classList.add("fpz"); f.querySelector("#sheetTitle").textContent=metN(p); if(tres) giro(f.querySelector(".gira"),p);
    f.querySelector("[data-cam]").addEventListener("click",function(){ openMet(k,p); });
  }
  function metChart(k){ mountChart($("f-"+k).querySelector(".bchart"),function(r){ return coinSeries(k,r); },{key:k,color:ASSET[k].c,title:"Evolución del precio de "+ASSET[k].name,fmt:function(v){ return money(v,2)+"/g"; }});
  }
  function renderMet(k,b){
    var box=$("f-"+k), vw=state.cur+state.priv; if(box.dataset.v!==vw){ box.dataset.v=vw; metChart(k); }   // al abrir y al cambiar de moneda
    var a=ASSET[k], l=metOf(k), u=metPrice(k), it=b.items.filter(function(x){ return x.key===k; })[0]||{}, g=state.q[k]||0, noC=l.filter(function(p){ return !(p.c>0); }).length;
    box.querySelector(".stats").innerHTML=statCell("Onza a precio spot",u==null?"—":esc(money(u*OZ,2)))+statCell("Gramo",u==null?"—":esc(money(u,2)))+
      (g>0?statCell(a.name+" fin"+(k==="gold"?"o":"a"),esc(qty(g,2))+" g <small>("+esc(qty(g/OZ,2))+" oz)</small>")+statCell("Ganancia",it.gain!=null?gainSpan(it.gain,it.gp,true):"—"):"");
    var ul=box.querySelector(".subs"); ul.textContent="";
    if(!l.length){ var e0=document.createElement("li"); e0.className="empty"; e0.textContent="Añade tus monedas y lingotes: irán al estuche."; ul.appendChild(e0); }
    l.slice().sort(function(x,y){ return (x.t==="g")-(y.t==="g")||y.g*y.u-x.g*x.u; }).forEach(function(p){
      var li=document.createElement("li"), v=u==null?null:u*p.g*p.u, c=p.c>0?conv(p.c,p.cur):null, gp=v!=null&&c>0?(v/c-1)*100:null;
      li.innerHTML='<button type="button" class="srow"><span class="lg"></span><span class="info"><span class="name"></span><span class="sub"><span></span></span></span><span class="val"><span class="v"></span><span class="pill flat"></span></span></button>';
      li.querySelector(".lg").replaceWith(pieza(p,36));
      li.querySelector(".name").textContent=metName(p);
      li.querySelector(".sub span").textContent=metAmt(p)+(p.d?", "+dShort(p.d)+(p.d.slice(0,4)===ym().slice(0,4)?"":" "+p.d.slice(0,4)):"");
      if(p.nt){ var nt=document.createElement("span"); nt.textContent=p.nt; li.querySelector(".sub").appendChild(nt); }
      li.querySelector(".v").textContent=v==null?"—":money(v,2);
      var pill=li.querySelector(".pill"); if(gp==null) pill.hidden=true; else { pill.className=pillCls(gp); pill.textContent=pct(gp,1); }
      li.querySelector(".srow").addEventListener("click",function(){ openPieza(k,p); });
      ul.appendChild(li);
    });
    var ft=box.querySelector(".pfoot"), sp=metSpot(k), c0=market&&market.by[a.id], n=[]; ft.textContent="";
    if(l.length) n.push("Cuenta el metal fino a precio spot, sin la prima de la moneda."+(noC&&noC<l.length?" La ganancia es solo de lo que tiene precio de compra.":""));
    if(sp) n.push("Spot de CoinGecko, "+hm(sp.at)+"."); else if(c0) n.push("Precio de "+COIN_SRC[k]+" (CoinGecko), "+hm(c0.t||market.at)+".");
    n.forEach(function(t){ var p=document.createElement("p"); p.textContent=t; ft.appendChild(p); });
  }

  /* añadir o cambiar una moneda, un lingote o unos gramos */
  function openMet(k,pc,pre){   // pre: {c, d} si viene de «Apuntar»
    var a=ASSET[k], isNew=!pc, tp=pc?pc.t:"coin", coins=MET_COINS[k], loose=isNew?metLoose(k):null, low=a.name.toLowerCase(), fino=k==="gold"?"oro fino":"plata fina";
    var sel={coin:null,cz:null,bar:null}, more=false, lt=false;   // coin: modelo u "otra"; cz: su tamaño; bar: índice u "otro"
    if(pc&&pc.t==="coin"){ sel.coin=coins.some(function(c){ return c.m===pc.m; })?pc.m:"otra"; var c1=coinOf(sel.coin); if(c1){ sel.cz=c1.s.findIndex(function(s){ return s.z===pc.z; }); if(sel.cz<0) sel.cz=null; more=!!c1.x; if(sel.cz==null) sel.coin="otra"; } }
    if(pc&&pc.t==="bar"){ var bi=MET_BARS[k].findIndex(function(s){ return Math.abs(s.g-pc.g)<1e-6; }); sel.bar=bi<0?"otro":bi; }
    function coinOf(m){ return coins.filter(function(c){ return c.m===m; })[0]||null; }
    var body=(isNew?'':'<div hidden>')+'<div class="seg mtp" data-k="'+tp+'" role="group" aria-label="Qué es">'+[["coin","Moneda"],["bar","Lingote"],["g","Gramos"]].map(function(x){ return '<button type="button" data-v="'+x[0]+'" aria-pressed="'+(x[0]===tp)+'">'+x[1]+'</button>'; }).join("")+'</div>'+(isNew?'':'</div>')+(tp==="g"&&!isNew?'<button type="button" class="tlink" id="m-det">Detallar en monedas o lingotes</button>':'')+
      '<div class="fl" data-p="coin"><span>Moneda</span><div class="mons" id="m-coins" role="group" aria-label="Moneda"></div></div>'+
      '<div class="fl" id="m-szw"><span>Tamaño</span><div class="chips" id="m-sizes" role="group" aria-label="Tamaño"></div></div>'+
      '<div class="fl" id="m-nw"><label for="m-n">Nombre</label><div class="field"><input type="text" id="m-n" maxlength="40" autocomplete="off" placeholder="Ej. Lince ibérico"></div></div>'+
      '<div class="fl" id="m-gw"><label for="m-g"></label><div class="inline"><div class="field"><input id="m-g" inputmode="decimal" autocomplete="off" placeholder="31,1"></div><div class="seg" data-k="g" id="m-gu" role="group" aria-label="Unidad"><button type="button" data-v="g" aria-pressed="true">g</button><button type="button" data-v="oz" aria-pressed="false">oz</button></div></div></div>'+
      '<div class="fl" id="m-uw"><label for="m-u">Cuántas</label><div class="step"><button type="button" data-d="-1" aria-label="Una menos">−</button><input id="m-u" inputmode="numeric" autocomplete="off" value="1"><button type="button" data-d="1" aria-label="Una más">+</button></div></div>'+
      '<div class="fl" id="m-qw"><label for="m-q">Gramos de '+fino+'</label><div class="field"><input id="m-q" inputmode="decimal" autocomplete="off" placeholder="0"><span class="unit">g</span></div></div>'+
      '<div class="mprev" id="m-prev" aria-live="polite"></div>'+
      (loose?'<label class="inline gremember" id="m-lw"><input type="checkbox" id="m-l" checked> <span></span></label>':'')+
      '<div class="fl"><label for="m-c">Lo que pagaste en total</label><div class="inline"><div class="field"><input id="m-c" inputmode="decimal" autocomplete="off" placeholder="0"></div>'+curSeg(pc&&pc.cur||"EUR")+'</div>'+
        '<button type="button" class="tlink" id="m-now" hidden></button></div>'+
      '<label class="fl">Día de compra<div class="field"><input type="date" id="m-d"></div></label>'+
      '<label class="inline gremember" id="m-pw" hidden><input type="checkbox" id="m-pg"> <span></span></label>'+
      '<p class="hint2" id="m-h" aria-live="polite"></p>'+
      '<div class="fl"><label for="m-nt">Nota (opcional)</label><div class="field"><input type="text" id="m-nt" maxlength="80" autocomplete="off" placeholder="Año, marca, dónde la guardas…"></div></div>';
    var f=openSheet({title:isNew?"Añadir "+low:metName(pc),saveLabel:isNew?"Añadir":"Guardar",body:body,
      onSave:function(){
        var r=read(), c=parseNum(q("#m-c").value), cur=f.querySelector(".seg[data-cur]").dataset.cur; if(r.err) return r.err;
        if(c!==null&&(!isFinite(c)||c<0)) return "Escribe lo que pagaste, por ejemplo 1.250, o déjalo vacío.";
        var o=r.p, now=o.g*o.u, dq=pc?now-pc.g*pc.u:0, lw=q("#m-l"), used=0, day=q("#m-d").value, pg=pago&&!q("#m-pw").hidden&&q("#m-pg").checked?pago.g:null;
        if(c>0){ o.c=Math.round(c*100)/100; o.cur=cur; }
        if(isDay(day)){ if(day>dayKey(Date.now())) return "El día de compra no puede ser futuro."; o.d=day; }
        if(pg&&o.c>0&&o.d){ o.pg=pg.id; if(gInv(pg)!==k) pg.inv=k; }   // deja de contar como gasto
        var nt=q("#m-nt").value.trim().slice(0,80); if(nt) o.nt=nt;
        if(loose&&tp!=="g"&&lw.checked){   // ya contaba en los gramos: se resta de ahí, y con ello su parte de lo pagado
          var todo=now>loose.u-Math.min(loose.u*0.005,0.2), part=todo?1:now/loose.u; used=Math.min(now,loose.u);   // 31,1 g apuntados son una onza (31,1035)
          if(loose.c>0){ var mv=loose.c*part; if(!o.c){ o.c=Math.round(mv*100)/100; o.cur=loose.cur; } loose.c-=mv; }
          loose.u=part===1?0:loose.u-used; if(!(loose.c>0.005)){ delete loose.c; delete loose.cur; }
          if(loose.u<0.005) state.met=state.met.filter(function(x){ return x!==loose; });
        }
        if(pc){ o.id=pc.id; state.met[state.met.indexOf(pc)]=o; }
        else{
          var same=state.met.filter(function(x){ return x.k===k&&x.t===o.t&&x.m===o.m&&x.n===o.n&&Math.abs(x.g-o.g)<1e-6&&(x.nt||"")===(o.nt||"")&&(x.d||"")===(o.d||"")&&!x.pg&&!o.pg&&(x.c>0)===(o.c>0)&&(x.cur||"")===(o.cur||""); })[0];
          if(same){ same.u+=o.u; if(same.c>0) same.c=Math.round((same.c+o.c)*100)/100; }
          else { o.id=uid(); state.met.push(o); }
        }
        // lo que se preguntó al apuntarla (hasta la versión 37) sobra ahora que la pieza lleva su día
        if(pc&&o.d&&o.c>0&&!pc.d) state.flows=state.flows.filter(function(x){ return !(x.src==="cartera"&&x.c===k&&(x.n===metN(pc)||x.n===metN(o))); });
        metSync(); save(); 
        if(isNew){ toast((o.t==="g"?"Añadido":o.n+(o.u>1?" × "+o.u:""))+(o.c>0&&o.d?": cuenta en "+(o.d.slice(0,4)===ym().slice(0,4)?MONTHS[+o.d.slice(5,7)-1]:ymLabel(o.d.slice(0,7))):", en Cartera")); return; }
        if(dq<-0.02) vendida(o,-dq/(pc.g*pc.u),Math.abs(dq));
      },
      onDelete:isNew?null:function(){ state.met=state.met.filter(function(x){ return x!==pc; }); metSync(); save(); vendida(null,1,pc.g*pc.u); },
      delAsk:pc?"¿Quitar "+(pc.t==="g"?"los gramos sin detallar":pl2(pc.u,pc.n))+"?":""});
    /* Hay menos: ¿se ha vendido? Si es que sí, la venta cuenta hoy y la compra se queda en su mes (la parte vendida pasa a ser una aportación suelta) */
    function pl2(n,name){ return n===1?name:num(n,2)+" × "+name; }
    function vendida(o,part,gr){ var pu=coinUSD(k), un=Math.round(gr/pc.g*100)/100;
      askFlow({c:k,est:pu!=null?eur(-gr*pu,"USD"):null,add:false,what:pc.t==="g"?num(gr,2)+" g de "+low:pl2(un,pc.n),si:function(){
        if(!(pc.c>0)) return; var ce=eur(pc.c,pc.cur)*part;
        if(pc.d&&!(pc.pg&&!o)) addFlow({d:pc.d,c:k,v:Math.round(ce*100)/100,n:pc.t==="g"?ASSET[k].name:pc.n,src:"manual"});
        if(o&&o.c===pc.c){ o.c=Math.round(o.c*(1-part)*100)/100; metSync(); } }}); }
    var pago=null, pagoTocado=false, diaTocado=!isNew||!!pre;
    // bajo el precio: qué va a pasar con ese dinero
    function cuenta(){
      var c=parseNum(q("#m-c").value), cur=f.querySelector(".seg[data-cur]").dataset.cur, d=q("#m-d").value, r=read(), u=coinUSD(k), h=q("#m-h"), nw=q("#m-now"), ce=c>0?eur(c,cur):null, usada=q("#m-lw")&&!q("#m-lw").hidden&&q("#m-l").checked;
      if(!diaTocado){   // de entrada, hoy; si hay un pago de ese mismo importe en los 2 últimos meses, su día. Lo que ya tenías sin detallar no es dinero de hoy
        var hoy=dayKey(Date.now()), ig=ce>0&&!usada?metPago(k,ce,hoy,null,60):null; q("#m-d").value=d=usada?"":ig&&ig.x?ig.g.d:hoy; }
      nw.hidden=!!(c>0)||r.err||u==null; if(!nw.hidden){ nw._v=eur(r.p.g*r.p.u*u,"USD"); nw.textContent="Poner el precio de ahora: "+new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"}).format(nw._v); }
      pago=ce>0&&isDay(d)?metPago(k,ce,d,pc):null; q("#m-pw").hidden=!pago;
      if(pago){ q("#m-pw span").innerHTML="Es el pago a "+esc(gDesc(pago.g))+"<small>"+esc(money(eur(pago.g.amt,pago.g.ccy==="USD"?"USD":"EUR"),2,"EUR")+", "+dShort(pago.g.d))+". Dejará de contar como gasto</small>"; if(!pagoTocado) q("#m-pg").checked=pc?pc.pg===pago.g.id:pago.x; }
      var mas=pc&&!r.err&&r.p.g*r.p.u>pc.g*pc.u+0.02&&c===pc.c;
      h.textContent=mas?"Si has comprado más, añádelo aparte: cada compra lleva su precio y su día.":!(c>0)?"Sin lo que pagaste no se sabe la ganancia ni cuenta como inversión.":!isDay(d)?"Sin el día no cuenta como inversión de ningún mes.":"Cuenta como inversión de "+ymLabel(d.slice(0,7))+".";
    }
    function q(s){ return f.querySelector(s); }
    function chip(t,on,fn){ var b=document.createElement("button"); b.type="button"; b.textContent=t; b.setAttribute("aria-pressed",String(on)); b.addEventListener("click",fn); return b; }
    // lo que hay escrito: {p: pieza} o {err}
    function read(){
      var o={k:k,t:tp}, u=parseNum(q("#m-u").value), w=parseNum(q("#m-g").value); if(w>0&&q("#m-gu").dataset.k==="oz") w*=OZ;
      if(tp==="g"){ var n=qm.get(); if(n===null||!isFinite(n)||n<=0) return {err:"Escribe cuántos gramos tienes, por ejemplo 31,1."}; o.g=1; o.u=Math.round(n*1e6)/1e6; return {p:o}; }
      if(tp==="coin"){
        if(!sel.coin) return {err:"Elige la moneda."};
        var c=coinOf(sel.coin); o.m=sel.coin;
        if(c){ var s=c.s[sel.cz]; if(!s) return {err:"Elige el tamaño."}; o.n=s.n||c.n+" "+s.z; o.z=s.z; o.g=s.g; }
        else { var nm=q("#m-n").value.trim().slice(0,40); if(!nm) return {err:"Ponle un nombre a la moneda."}; if(!(w>0)||!isFinite(w)) return {err:"Escribe cuánto "+fino+" lleva cada una, por ejemplo 31,1 g."}; o.n=nm; o.z=wz(); o.g=w; }
      }else{
        if(sel.bar==null) return {err:"Elige el tamaño del lingote."}; o.m="lingote";
        if(sel.bar==="otro"){ if(!(w>0)||!isFinite(w)) return {err:"Escribe el peso del lingote, por ejemplo 20."}; o.z=wz(); o.g=w; } else { o.z=MET_BARS[k][sel.bar].z; o.g=MET_BARS[k][sel.bar].g; }
        o.n="Lingote de "+o.z;
      }
      function wz(){ return num(parseNum(q("#m-g").value),2)+" "+q("#m-gu").dataset.k; }
      if(u===null||!isFinite(u)||u<1||u!==Math.round(u)) return {err:"Escribe cuántas tienes, por ejemplo 3."};
      o.u=u; return {p:o};
    }
    function prev(){ prev0(); cuenta(); }
    function prev0(){
      var r=read(), pr=q("#m-prev"), u=metPrice(k); pr.textContent=""; if(r.err||tp==="g"){ pr.hidden=true; if(q("#m-lw")) q("#m-lw").hidden=true; return; }
      pr.hidden=false; var b=document.createElement("b"), s=document.createElement("span"), g=r.p.g*r.p.u;
      b.textContent=u==null?num(g,2)+" g":new Intl.NumberFormat("es-ES",{style:"currency",currency:state.cur}).format(g*u); s.textContent=(u==null?"":"a precio spot, "+num(g,2)+" g de "+fino); var nt=q("#m-nt").value; pr.appendChild(pieza(nt?Object.assign({},r.p,{nt:nt}):r.p,64)); pr.appendChild(b); pr.appendChild(s);   // tal como quedará: con su tamaño y su año
      if(q("#m-lw")){ q("#m-lw").hidden=false; if(!lt) q("#m-l").checked=g<=loose.u*1.005; }
    }
    function paint(){
      f.querySelector('[data-p="coin"]').hidden=tp!=="coin"; q("#m-qw").hidden=tp!=="g"; q("#m-uw").hidden=tp==="g";
      if(q("#m-lw")) q("#m-lw").hidden=tp==="g";
      var bx=q("#m-coins"), sz=q("#m-sizes"), c=coinOf(sel.coin), own=tp==="coin"&&sel.coin==="otra", ownB=tp==="bar"&&sel.bar==="otro"; bx.textContent=""; sz.textContent="";
      // cada moneda, con su dibujo
      function mon(t,on,fn,x){ var b=chip(t,on,fn), i=x?pieza({k:k,t:"coin",m:x.m,n:x.n,z:(x.s.filter(function(s){ return s.z==="1 oz"; })[0]||x.s[0]).z,g:OZ},56):document.createElement("i"); if(!x) i.dataset.t=t==="Otra"?"?":"+"; b.prepend(i); bx.appendChild(b); }
      if(tp==="coin") coins.forEach(function(x){ if(x.x&&!more) return; mon(x.n,sel.coin===x.m,function(){ sel.coin=x.m; sel.cz=Math.max(0,x.s.map(function(s){ return s.z; }).indexOf("1 oz")); paint(); },x); });
      if(!more) mon("Más…",false,function(){ more=true; paint(); });
      mon("Otra",own,function(){ sel.coin="otra"; paint(); q("#m-n").focus(); });
      if(tp==="coin"&&c) c.s.forEach(function(s,i){ sz.appendChild(chip(s.z,sel.cz===i,function(){ sel.cz=i; paint(); })); });
      if(tp==="bar"){ MET_BARS[k].forEach(function(s,i){ sz.appendChild(chip(s.z,sel.bar===i,function(){ sel.bar=i; paint(); })); }); sz.appendChild(chip("Otro peso",ownB,function(){ sel.bar="otro"; paint(); q("#m-g").focus(); })); }
      q("#m-szw").hidden=!(tp==="bar"||tp==="coin"&&c); q("#m-nw").hidden=!own; q("#m-gw").hidden=!(own||ownB);
      q("#m-gw label").textContent=own?(k==="gold"?"Oro fino":"Plata fina")+" que lleva cada una":"Peso del lingote";
      prev();
    }
    if(pc){ q("#m-u").value=String(pc.u); q("#m-c").value=pc.c>0?fmtIn(pc.c,2):""; q("#m-nt").value=pc.nt||""; q("#m-d").value=pc.d||"";
      if(pc.t==="g") q("#m-q").value=fmtIn(Math.round(pc.u*100)/100);
      if(sel.coin==="otra"||sel.bar==="otro"){ q("#m-n").value=pc.n; if(/ oz$/.test(pc.z||"")){ q('#m-gu [data-v="oz"]').click(); q("#m-g").value=fmtIn(Math.round(pc.g/OZ*1e4)/1e4); } else q("#m-g").value=fmtIn(Math.round(pc.g*1e4)/1e4); } }
    if(loose) q("#m-lw span").textContent="Ya está en mis "+qty(loose.u,2)+" g sin detallar (se resta de ahí)";
    if(loose) q("#m-l").addEventListener("change",function(){ lt=true; cuenta(); });
    q("#m-d").max=dayKey(Date.now()); if(pre){ if(pre.c>0) q("#m-c").value=fmtIn(pre.c,2); if(isDay(pre.d)) q("#m-d").value=pre.d; }
    q("#m-c").addEventListener("input",cuenta); q("#m-q").addEventListener("input",cuenta); f.querySelector(".seg[data-cur]").addEventListener("change",cuenta);
    q("#m-d").addEventListener("change",function(){ diaTocado=true; cuenta(); }); q("#m-pg").addEventListener("change",function(){ pagoTocado=true; });
    q("#m-now").addEventListener("click",function(){ q("#m-c").value=fmtIn(Math.round(this._v*100)/100,2); var e=f.querySelector('.seg[data-cur] [data-v="EUR"]'); if(e) e.click(); cuenta(); });
    if(q("#m-det")) q("#m-det").addEventListener("click",function(){ openMet(k); });
    var qm=qtyMoney(q("#m-q"),"g",function(){ return metPrice(k); },2);
    q(".mtp").addEventListener("change",function(){ tp=this.dataset.k; paint(); });
    q("#m-gu").addEventListener("change",prev); ["#m-u","#m-g","#m-n","#m-nt"].forEach(function(s){ q(s).addEventListener("input",prev); });
    q(".step").addEventListener("click",function(ev){ var b=ev.target.closest("[data-d]"); if(!b) return; var i=q("#m-u"), n=parseNum(i.value); i.value=String(Math.max(1,(n>0&&isFinite(n)?Math.round(n):0)+Number(b.dataset.d))); prev(); });
    paint();
  }
