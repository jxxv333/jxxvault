  /* ---------- cuentas de la cartera (todo en la moneda elegida) ---------- */
  function coinUSD(k){ var a=ASSET[k], c=market&&market.by[a.id], sp=a.grams?metSpot(k):null; if(sp) return sp.v/OZ; if(!c||typeof c.price!=="number") return null; return a.grams?c.price/OZ:c.price; }
  function posCost(p){ if(state.cur==="EUR"&&p.cEur>0) return p.cEur; if(p.avg>0) return conv(p.avg*p.q,p.ccy||"USD"); return null; }
  function assetCost(k){ var c=state.cost[k]; return c&&c.v>0?conv(c.v,c.cur):null; }
  function book(){
    var items=[], tot=0, chg=0, gain=0, cost=0, missCost=0, miss=0, eq=0, priced=false, part=false;
    function add(it){ if(it.val!=null){ tot+=it.val; priced=true; if(it.dch!=null) chg+=it.dch;
        if(it.cost!=null){ if(it.part<1) part=true; it.gain=it.val*(it.part==null?1:it.part)-it.cost; it.gp=it.cost>0?it.gain/it.cost*100:null; gain+=it.gain; cost+=it.cost; } else if(it.type!=="fiat") missCost++; }
      else miss++; items.push(it); }
    state.pos.forEach(function(p){
      var qt=quoteOf(p.sym), pu=qt?conv(qt.price,"USD"):null, val=pu==null?null:pu*p.q, dp=qt&&typeof qt.pct==="number"?qt.pct:null;
      add({type:"pos",p:p,key:p.sym,name:p.name||p.sym,cls:p.kind,qt:qt,price:pu,val:val,cost:posCost(p),dp:dp,dch:val!=null&&dp!=null?val-val/(1+dp/100):null});
      if(val!=null) eq+=val;
    });
    COINS.forEach(function(a){
      var k=a.key, q=state.q[k]||0; if(!(q>0)) return;
      var pu=coinUSD(k), c=market&&market.by[a.id], pd=pu==null?null:conv(pu,"USD"), val=pd==null?null:pd*q, dp=c&&typeof c.pct==="number"?c.pct:null, mc=a.grams?metCost(k):null;
      add({type:"coin",key:k,name:a.name,cls:k,price:pd,val:val,cost:mc?mc.c:assetCost(k),part:mc?mc.part:1,dp:dp,dch:val!=null&&dp!=null?val-val/(1+dp/100):null});
    });
    if(state.banks.some(function(x){return x.amount>0})) add({type:"fiat",key:"fiat",name:"Efectivo",cls:"fiat",val:fiatVal(),cost:null,dp:null,dch:null});
    if(state.q.dep>0) add({type:"fiat",key:"dep",name:"Fianza alquiler",cls:"dep",val:conv(state.q.dep,"EUR"),cost:null,dp:null,dch:null});
    return {items:items,tot:tot,chg:chg,gain:gain,cost:cost,missCost:missCost,miss:miss,part:part,eq:eq,priced:priced};
  }

  /* ---------- logos ----------
     Parqet (icono cuadrado; los ETFs europeos por ISIN, con el logo de su gestora), si no Financial Modeling Prep, si no el de Finnhub
     y, si ninguno carga, las siglas. Todas las direcciones de logos salen de logoUrls() (CLAUDE.md, regla 4). */
  function logoUrls(p){
    var sym=String(p.sym||"").toUpperCase(), cat=EU_CAT[sym]||EU_CAT[ALIAS[sym]], y=sym.replace(/\./g,"-"), out=[];
    if(!sym) return out;
    if(cat&&cat.isin) out.push({u:"https://assets.parqet.com/logos/isin/"+cat.isin+"?format=png",full:true});
    else out.push({u:"https://assets.parqet.com/logos/symbol/"+encodeURIComponent(y)+"?format=png",full:true});
    out.push({u:"https://financialmodelingprep.com/image-stock/"+encodeURIComponent(cat?y+".DE":y)+".png"});
    if(p.logo) out.push({u:p.logo});
    return out;
  }
  var logoOk={};   // qué fuente funcionó para cada símbolo (en esta sesión), para no repetir intentos fallidos
  function logoNode(p,big){
    var s=document.createElement("span"), mono=(p.sym||"?").slice(0,5), urls=logoUrls(p), i=logoOk[p.sym]||0;
    s.className="logo"+(big?" lg":""); s.style.setProperty("--c","var("+(p.kind==="etf"?"--c-etf":"--c-stock")+")"); s.textContent=mono;
    if(mono.length>=4) s.style.fontSize=big?(mono.length>4?"12px":"13px"):(mono.length>4?"9px":"10.5px");
    function next(){
      if(i>=urls.length){ logoOk[p.sym]=urls.length; return; }
      var src=urls[i], img=new Image(); img.alt=""; img.referrerPolicy="no-referrer"; img.decoding="async"; if(src.full) img.className="full";
      img.onload=function(){ if(img.naturalWidth<8){ i++; next(); return; } logoOk[p.sym]=i; s.textContent=""; s.appendChild(img); s.classList.add("img"); };
      img.onerror=function(){ i++; next(); };
      img.src=src.u;
    }
    next();
    return s;
  }

  /* ---------- filas de la cartera ---------- */
  function buildRows(){
    var ul=$("assets");
    orderedAssets().forEach(function(a){
      var li=document.createElement("li"); li.id="a-"+a.key;
      if(a.group){
        li.innerHTML='<button type="button" class="row" aria-expanded="false" aria-controls="f-spx">'+
            '<span class="mark" style="--c:var('+a.c+')"><svg aria-hidden="true"><use href="#i-stocks"/></svg></span>'+
            '<span class="info"><span class="name"></span><span class="sub"></span></span>'+
            '<span class="val"><span class="v">—</span><span class="pill flat">—</span></span></button>'+
          '<div class="panel" id="f-spx" hidden>'+
            '<div class="bchart" id="bchart"></div>'+
            '<div class="ptools"><h3>Rentabilidad de cada una</h3><div class="seg" id="pview" role="group" aria-label="Rentabilidad que se muestra">'+
              '<button type="button" data-v="total">Total</button><button type="button" data-v="day">Hoy</button><button type="button" data-v="30">1M</button><button type="button" data-v="180">6M</button><button type="button" data-v="365">1A</button></div></div>'+
            '<ul class="subs" aria-label="Acciones y ETFs"></ul>'+
            '<div class="keybox" hidden><p>Para ver el precio de tus acciones de EE. UU. falta la <b>clave gratuita de Finnhub</b>. Solo se pone una vez.</p>'+
              '<div class="actions"><button type="button" class="btn primary" data-key>Poner la clave</button></div></div>'+
            '<div class="pbtns"><button type="button" class="add" data-addpos><svg aria-hidden="true"><use href="#i-plus"/></svg>Acción o ETF</button></div>'+
            '<div class="pfoot"></div>'+
          '</div>';
        li.querySelector(".row").addEventListener("click",function(){ togglePanel(); });
        li.querySelector("[data-addpos]").addEventListener("click",function(){ openAdd(); });
        li.querySelector("[data-key]").addEventListener("click",function(){ openKeySheet(); });
        li.querySelectorAll("#pview button").forEach(function(b){ b.addEventListener("click",function(){ state.pview=b.dataset.v; save(); renderCartera(); }); });
      }else{
        li.innerHTML='<button type="button" class="row">'+
            '<span class="mark" style="--c:var('+a.c+')"></span>'+
            '<span class="info"><span class="name"></span><span class="sub"><span>Cargando…</span></span></span>'+
            '<span class="val"><span class="v">—</span><span class="pill flat">—</span></span></button>';
        if(a.icon) li.querySelector(".mark").innerHTML='<svg aria-hidden="true"><use href="#'+a.icon+'"/></svg>'; else li.querySelector(".mark").textContent=a.sym;
        if(a.key==="fiat"){
          var rb=li.querySelector(".row"); rb.setAttribute("aria-expanded","false"); rb.setAttribute("aria-controls","f-fiat");
          li.insertAdjacentHTML("beforeend",'<div class="panel" id="f-fiat" hidden><ul class="subs" aria-label="Bancos y cuentas"></ul>'+
            '<div class="pbtns"><button type="button" class="add" data-addbank><svg aria-hidden="true"><use href="#i-plus"/></svg>Banco o cuenta</button></div>'+
            '</div>');
          li.querySelector("[data-addbank]").addEventListener("click",function(){ openBank(null); });
        }
        if(a.grams){
          var rm=li.querySelector(".row"); rm.setAttribute("aria-expanded","false"); rm.setAttribute("aria-controls","f-"+a.key);
          li.insertAdjacentHTML("beforeend",'<div class="panel" id="f-'+a.key+'" hidden><div class="bchart"></div><div class="stats"></div><ul class="subs" aria-label="Monedas y lingotes de '+a.name.toLowerCase()+'"></ul>'+
            '<div class="pbtns"><button type="button" class="add" data-addmet><svg aria-hidden="true"><use href="#i-plus"/></svg>Moneda o lingote</button></div><div class="pfoot"></div></div>');
          li.querySelector("[data-addmet]").addEventListener("click",function(){ openMet(a.key); });
        }
        li.querySelector(".row").addEventListener("click",function(){ if(a.key==="fiat") toggleFiat(); else if(a.key==="dep") openDep(); else if(a.grams) toggleMet(a.key); else openCoin(a.key); });
      }
      li.querySelector(".name").textContent=a.name;
      ul.appendChild(li);
    });
    wireReorder(ul,{sel:":scope>li",key:function(el){return el.id.slice(2)},
      onStart:function(){ if(openKey==="spx") togglePanel(); if(fiatOpen) toggleFiat(); METALS.forEach(function(k){ if(metOpen[k]) toggleMet(k); }); },
      onOrder:function(keys){ state.aOrder=keys; save(); }});
  }
  function togglePanel(){
    var open=openKey!=="spx", li=$("a-spx");
    openKey=open?"spx":null; $("f-spx").hidden=!open; li.querySelector(".row").setAttribute("aria-expanded",String(open));
    if(open){ renderPanel(book()); loadStocks(); mountChart($("bchart"),basketSeries,{key:"spx",color:"--c-stock",title:"Evolución del valor de tus acciones y ETFs"}); }
  }
  function closeEdit(){ if(openKey==="spx") togglePanel(); }
  var fiatOpen=false;
  function toggleFiat(){
    fiatOpen=!fiatOpen; $("f-fiat").hidden=!fiatOpen; $("a-fiat").querySelector(".row").setAttribute("aria-expanded",String(fiatOpen));
    if(fiatOpen) renderFiatPanel();
  }
  function bankInitials(n){ var w=String(n||"?").trim().split(/\s+/).filter(Boolean); return ((w[0]||"?").charAt(0)+(w.length>1?w[1].charAt(0):(w[0]||"").charAt(1))).toUpperCase(); }
  function renderFiatPanel(){
    var li=$("a-fiat"); if(!li) return;
    var ul=li.querySelector(".subs"), tot=fiatVal(); ul.textContent="";
    if(!state.banks.length){ var e0=document.createElement("li"); e0.className="empty";
      e0.textContent="Añade tus bancos o cuentas y aquí se suman."; ul.appendChild(e0); }
    state.banks.forEach(function(bk){
      var el=document.createElement("li"), v=conv(bk.amount,bk.cur);
      el.innerHTML='<button type="button" class="srow"><span class="logo" style="--c:var(--fiat)"></span><span class="info"><span class="name"></span><span class="sub"><span></span></span></span><span class="val"><span class="v"></span><span class="q"></span></span></button>';
      el.querySelector(".logo").textContent=bankInitials(bk.name);
      el.querySelector(".name").textContent=bk.name;
      el.querySelector(".sub span").textContent=(bk.cur==="EUR"?"":"En dólares, ")+(tot>0&&v!=null&&state.banks.length>1?num(v/tot*100,0)+" % del efectivo":bk.cur==="EUR"?"En euros":"");
      el.querySelector(".v").textContent=money(v,2);
      el.querySelector(".q").textContent=bk.cur!==state.cur?money(bk.amount,2,bk.cur):"";
      el.querySelector(".srow").addEventListener("click",function(){ openBank(bk); });
      ul.appendChild(el);
    });
  }

  function gainSpan(g,gp,small,short){
    if(g==null) return "";
    return '<span class="'+cls(g)+'">'+esc(signed(g,Math.abs(g)<(short?100:1000)?2:0))+(gp!=null?(small?' <small>(':' (')+esc(pct(gp,1))+(small?')</small>':')'):"")+'</span>';
  }
  // bajo el nombre: cuánto tienes y qué parte es del total; sin nada, la invitación a añadirlo
  function rowSub(li,txt,val,tot){ var e=li.querySelector(".sub"); e.innerHTML='<span class="'+(txt?"":"q hint")+'"></span>';
    e.firstChild.textContent=txt?txt+(val>0&&tot>0?" · "+peso(val/tot*100):""):"Toca para añadir"; li.querySelector(".val").hidden=!txt; }
  function renderSpx(b){
    var li=$("a-spx"), n=state.pos.length, val=0, ch=0, any=false, miss=0;
    b.items.forEach(function(it){ if(it.type!=="pos") return; if(it.val!=null){ val+=it.val; any=true; if(it.dch!=null) ch+=it.dch; } else miss++; });
    var v=li.querySelector(".v"), pill=li.querySelector(".pill");
    rowSub(li,n?n+(n===1?" posición":" posiciones"):"",val,b.tot);
    v.textContent=!n?money(0,2):(any?money(val,2):"—");
    if(n&&miss&&!any){ pill.className="pill warn"; pill.textContent=!usSrc()?"Falta la clave":"Cargando…"; }
    else if(any){ if(!retPill(pill,"spx",basketSeries)){ var p=val-ch>0?ch/(val-ch)*100:0; pill.className=pillCls(p); pill.textContent=pct(p)+" hoy"; } }
    else { pill.className="pill flat"; pill.textContent="—"; }
    if(any){ var prev=lastVals["spx"+state.cur]; if(prev!=null&&Math.abs(prev-val)>0.004&&!state.priv) flash(v,val>prev); lastVals["spx"+state.cur]=val; }
    if(openKey==="spx") renderPanel(b);
  }
  function renderPanel(b){
    var li=$("a-spx"); if(!li) return;
    var ul=li.querySelector(".subs"), rows=b.items.filter(function(it){return it.type==="pos"}), view=state.pview==="total"&&!rows.some(function(it){return it.gp!=null})?"day":state.pview;
    li.querySelectorAll("#pview button").forEach(function(x){ x.setAttribute("aria-pressed",String(x.dataset.v===view)); });
    rows.sort(function(x,y){ return (y.val||0)-(x.val||0); });
    $("pview").parentNode.hidden=!rows.length;
    ul.textContent="";
    if(!rows.length){ var e0=document.createElement("li"); e0.className="empty";
      e0.textContent="Busca tus acciones y ETFs o importa el extracto de Revolut."; ul.appendChild(e0); }
    rows.forEach(function(it){
      var p=it.p, qt=it.qt, s=stocks[p.sym], el=document.createElement("li");
      el.innerHTML='<button type="button" class="srow"><span class="lg"></span><span class="info"><span class="name"></span><span class="sub"><span></span></span></span><span class="val"><span class="v"></span><span class="pill flat"></span></span></button>';
      el.querySelector(".lg").replaceWith(logoNode(p));
      el.querySelector(".name").textContent=p.name||p.sym;
      el.querySelector(".sub span").textContent=qty(p.q,6)+(p.kind==="etf"?" part.":" acc.")+(it.price!=null?" · "+(qt.est?"≈":"")+money(it.price,2):"");
      el.querySelector(".v").textContent=it.val==null?"—":money(it.val,2);
      var pill=el.querySelector(".pill");
      if(!qt&&s&&s.missing){ pill.className="pill down"; pill.textContent="No encontrado"; }
      else if(!qt){ pill.className="pill warn"; pill.textContent=usSrc()?(stkErr?"Sin precio":"Cargando…"):"Falta la clave"; }
      else if(view==="total"){ if(it.gp!=null){ pill.className=pillCls(it.gp); pill.textContent=pct(it.gp,2); } else { pill.className="pill flat"; pill.textContent="Sin precio medio"; } }
      else if(view==="day"){ pill.className=pillCls(it.dp); pill.textContent=it.dp==null?"—":pct(it.dp)+(qt.proxy?" 24 h":""); }
      else { var rp=rangeRet("pos:"+p.sym,view,function(r){ return posSeries(p,r); }); pill.className=rp==null?"pill flat":pillCls(rp); pill.textContent=rp===undefined?"…":rp==null?"—":pct(rp,1); }
      el.querySelector(".srow").addEventListener("click",function(){ openPos(p); });
      ul.appendChild(el);
    });
    li.querySelector(".keybox").hidden=!!usSrc()&&stkErr!=="key";
    if(stkErr==="key"){ li.querySelector(".keybox p").textContent="Finnhub ya no acepta la clave guardada. Pon una clave válida."; }
    var notes=[];
    var srcN=usSrc()==="yh"?"Yahoo":"Finnhub";
    if(usSrc()) notes.push(stkErr==="busy"?srcN+" pide esperar un poco; reintento en un minuto.":stkErr==="net"?srcN+" no responde; se muestran los últimos precios.":"Precios de EE. UU.: "+srcN+", en directo.");
    var eus=rows.filter(function(it){return it.qt&&it.qt.eu});
    if(eus.length){ var e=EU[eus[0].p.sym], old=Date.now()/1000-e.t>4*86400;
      notes.push(eus.map(function(it){return it.p.sym}).join(", ")+": Yahoo ("+(e.y||"Europa")+"), último precio "+when(e.t*1000)+"."+(eus.some(function(it){return it.qt.est})?" Desde entonces, ≈ ajustado con el S&P 500.":"")+(old?" Hace días que no llega un precio nuevo"+(NATIVE?": comprueba la conexión.":"; en la app de Android se actualiza solo."):"")); }
    if(state.imp) notes.push("Extracto de Revolut importado "+when(state.imp.at)+".");
    var ft=li.querySelector(".pfoot"); ft.textContent=""; notes.forEach(function(t){ var p=document.createElement("p"); p.textContent=t; ft.appendChild(p); });
  }

  function renderCartera(){
    var b=book(), mk=market;
    renderSpx(b);
    COINS.forEach(function(a){
      var li=$("a-"+a.key), coin=mk&&mk.by[a.id], q=state.q[a.key]||0;
      var v=li.querySelector(".v"), pill=li.querySelector(".pill"), pu=coinUSD(a.key), u=pu==null?null:conv(pu,"USD");
      rowSub(li,q>0?qty(q,a.dec)+" "+a.unit:"",u==null?0:u*q,b.tot);
      if(u==null){ v.textContent="—"; pill.className="pill flat"; pill.textContent=mk?"Sin precio ahora":"Cargando…"; }
      else{
        var p=coin&&coin.pct; if(!retPill(pill,a.key,function(r){ return coinSeries(a.key,r); })){ pill.className=pillCls(typeof p==="number"?p:null); pill.textContent=typeof p==="number"?pct(p)+" 24 h":"—"; }
        var val=u*q; v.textContent=money(val,2);
        if(q>0){ var prev=lastVals[a.key+state.cur]; if(prev!=null&&Math.abs(prev-val)>0.004&&!state.priv) flash(v,val>prev); lastVals[a.key+state.cur]=val; }
      }
      if(a.grams&&metOpen[a.key]) renderMet(a.key,b);
    });
    // efectivo: saldo manual, sin precio ni cambio de 24 h
    var fl=$("a-fiat"), nb=state.banks.length, fv=fiatVal(), allUsd=nb&&state.banks.every(function(x){return x.cur==="USD"});
    fl.querySelector(".mark").textContent=allUsd?"$":"€";
    rowSub(fl,nb?nb+(nb===1?" cuenta":" cuentas"):"",fv,b.tot);
    fl.querySelector(".v").textContent=money(fv,2); fl.querySelector(".pill").hidden=true;
    if(fiatOpen) renderFiatPanel();
    // fianza del alquiler: importe fijo en euros, sin precio ni cambio
    var dl=$("a-dep"), dq=state.q.dep||0, dv=conv(dq,"EUR");
    rowSub(dl,dq>0?"Depósito del piso":"",dv,b.tot);
    dl.querySelector(".v").textContent=money(dv,2); var dp=dl.querySelector(".pill"); dp.hidden=state.cur==="EUR"; dp.className="pill flat"; dp.textContent=money(dq,2,"EUR");

    // cabecera
    var anyQ=state.pos.length>0||ASSETS.some(function(a){return state.q[a.key]>0});
    if(mk||b.priced) bigMoney($("total"),b.tot); else $("total").textContent="—";
    var kt=$("kToday"), kg=$("kGain"), kh=$("kHint"); kh.textContent="";
    kt.closest(".kpis").hidden=!anyQ;
    if(!anyQ) kh.textContent="Toca cada activo para decir cuánto tienes.";
    else{
      var base=b.tot-b.chg, pp=base>0?b.chg/base*100:0;
      auraKey.cartera=!b.priced?"flat":pp>0.05?"up":pp<-0.05?"down":"flat";
      kt.innerHTML=b.priced?'<span class="'+cls(b.chg)+'">'+esc(signed(b.chg,Math.abs(b.chg)<1000?2:0))+' <small>('+esc(pct(pp))+')</small></span>':"—";
      if(b.cost>0){ kg.innerHTML=gainSpan(b.gain,b.gain/b.cost*100,true); if(b.part) kh.textContent="La ganancia no cuenta lo que no tiene precio de compra."; else if(b.missCost) kh.textContent="La ganancia no cuenta "+pl(b.missCost,"activo","activos")+" sin precio de compra."; }
      else{ kg.textContent="—"; kh.textContent="Para ver la ganancia, añade el precio de compra o importa tu extracto."; }
    }
    // reparto por tipo de activo: la barra; el porcentaje va en cada fila
    var alloc=$("alloc"), byC={}; alloc.textContent="";
    b.items.forEach(function(it){ if(it.val>0) byC[it.cls]=(byC[it.cls]||0)+it.val; });
    if(b.tot>0) CLASSES.forEach(function(c){
      var val=byC[c.k]||0; if(val<=0) return;
      var s=document.createElement("span"); s.style.flexGrow=String(val); s.style.background="var("+c.c+")"; alloc.appendChild(s);
    });
    alloc.hidden=!(b.tot>0);
    renderHero(); renderTarro();
  }

  /* ---------- dibujo común de los gráficos de línea ----------
     s: [{t,v,inv?}]. La línea, la cifra del punto más alto y del más bajo, y al tocar, el valor de ese momento (onAt/onOut).
     inv (lo que has metido) va en línea discontinua. */
  function drawLine(box,s,o){
    var W=340, H=o.H||150, T=20, B=20, t0=s[0].t, t1=s[s.length-1].t, vals=[], hi=0, lo=0;
    s.forEach(function(p,i){ vals.push(p.v); if(p.inv!=null) vals.push(p.inv); if(p.v>s[hi].v) hi=i; if(p.v<s[lo].v) lo=i; });
    var mn=Math.min.apply(null,vals), mx=Math.max.apply(null,vals); if(mx-mn<Math.abs(mx)*1e-6){ mn-=1; mx+=1; }
    function X(t){ return 1+(t-t0)/Math.max(t1-t0,1)*(W-7); } function Y(v){ return H-B-(v-mn)/(mx-mn)*(H-T-B); }
    function path(l,k){ return l.map(function(p,i){ return (i?"L":"M")+X(p.t).toFixed(1)+" "+Y(p[k]).toFixed(1); }).join(" "); }
    var inv=s.filter(function(p){ return p.inv!=null; }), last=s[s.length-1], col="var("+(o.color||"--chart")+")", fmt=o.fmt||function(v){ return money(v,Math.abs(v)>=1000?0:2); };
    function mark(i,dy){ var p=s[i], x=X(p.t); return '<text x="'+x.toFixed(1)+'" y="'+(Y(p.v)+dy).toFixed(1)+'" text-anchor="'+(x<46?"start":x>W-46?"end":"middle")+'">'+esc(fmt(p.v))+'</text>'; }
    box.innerHTML='<svg class="pc chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.title||"Evolución")+'">'+
      (inv.length>1?'<path d="'+path(inv,"inv")+'" fill="none" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="4 4"/>':'')+
      '<path d="'+path(s,"v")+'" fill="none" stroke="'+col+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+
      '<circle cx="'+X(last.t).toFixed(1)+'" cy="'+Y(last.v).toFixed(1)+'" r="3.5" fill="'+col+'"/>'+
      (s[hi].v>s[lo].v?'<g class="ext">'+mark(hi,-8)+mark(lo,16)+'</g>':'')+
      '<g class="scrub" visibility="hidden"><line y1="0" y2="'+H+'" stroke="var(--muted)" stroke-width="1"/><circle r="4.5" fill="var(--bg)" stroke="'+col+'" stroke-width="2"/></g>'+
      '<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="transparent" class="hit"/></svg>';
    var svg=box.querySelector("svg"), g=svg.querySelector(".scrub"), ln=g.querySelector("line"), dot=g.querySelector("circle"), hit=svg.querySelector(".hit"), ext=svg.querySelector(".ext"), tm=0;
    function at(ev){ var r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*W, best=0, bd=1e9; clearTimeout(tm);
      s.forEach(function(p,i){ var dd=Math.abs(X(p.t)-x); if(dd<bd){ bd=dd; best=i; } });
      var p=s[best]; g.setAttribute("visibility","visible"); if(ext) ext.setAttribute("visibility","hidden");
      ln.setAttribute("x1",X(p.t)); ln.setAttribute("x2",X(p.t)); dot.setAttribute("cx",X(p.t)); dot.setAttribute("cy",Y(p.v)); o.onAt(p,best===s.length-1); }
    function out(){ g.setAttribute("visibility","hidden"); if(ext) ext.setAttribute("visibility","visible"); o.onOut(); }
    hit.addEventListener("pointerdown",at); hit.addEventListener("pointermove",function(ev){ if(ev.pointerType==="mouse"||ev.buttons) at(ev); });
    hit.addEventListener("pointerleave",function(ev){ if(ev.pointerType==="mouse") out(); });
    hit.addEventListener("pointercancel",out);
    hit.addEventListener("pointerup",function(ev){ if(ev.pointerType!=="mouse"){ clearTimeout(tm); tm=setTimeout(out,1500); } });
  }

  /* ---------- gráfico del patrimonio (la línea del icono) ---------- */
  var heroData=null;
  function heroSeries(){
    var pts=points(), from=state.range==="all"?null:dayKey(Date.now()-Number(state.range)*86400000);
    return pts.filter(function(p){return !from||p.d>=from}).map(function(p){
      return {d:p.d,t:dayMs(p.d),v:snapVal(p.s,"total"),inv:p.s.inv!=null?(state.cur==="USD"?p.s.inv:p.s.inv/p.s.rate):null}; });
  }
  var RANGE_TXT={"7":"en la última semana","30":"en el último mes","90":"en 3 meses","365":"en el último año","all":"desde el principio"};
  function heroLabel(){
    var s=heroData, lab=$("pLabel");
    if(!s||s.length<2){ lab.textContent=state.priv||!hayDatos()?"":"Mañana verás aquí cuánto ha cambiado."; return; }
    var a=s[0].v, z=s[s.length-1].v, d=z-a;
    lab.innerHTML='<b class="'+cls(d)+'">'+esc(signed(d,Math.abs(d)<1000?2:0))+(a>0?" ("+esc(pct(d/a*100,1))+")":"")+'</b> '+RANGE_TXT[state.range];
  }
  function renderHero(){
    $("ranges").querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-pressed",String(b.dataset.r===state.range)); });
    var s=heroSeries(), box=$("pchart"); heroData=s;
    $("ranges").hidden=points().length<2; heroLabel();
    if(s.length<2){ box.innerHTML=points().length<2?'':'<div class="cload">Aún no hay dos días guardados en este periodo.</div>'; return; }
    drawLine(box,s,{H:168,title:"Evolución del patrimonio",onOut:heroLabel,
      onAt:function(p){ $("pLabel").innerHTML='<b>'+esc(money(p.v,2))+'</b> el '+esc(dLabel(p.d))+(p.inv!=null?', con '+esc(money(p.inv,0))+' metidos':''); }});
    if(s.some(function(p){ return p.inv!=null; })) box.insertAdjacentHTML("beforeend",'<p class="keyrow"><span><i class="ln" style="background:var(--chart)"></i>Lo que vale</span><span><i class="ln" style="background:repeating-linear-gradient(90deg,var(--muted) 0 4px,transparent 4px 6px)"></i>Lo que has metido</span></p>');
  }

  function flash(el,up){el.classList.remove("flash-up","flash-down");void el.offsetWidth;el.classList.add(up?"flash-up":"flash-down");setTimeout(function(){el.classList.remove("flash-up","flash-down")},700)}

  /* ---------- históricos de precios y gráficos de evolución ----------
     Oro, plata y bitcoin: CoinGecko (hasta 1 año). Acciones y ETFs: los archivos que publica el robot «Históricos»
     de GitHub en la rama «datos». Es un catálogo amplio, así el repositorio público no revela lo que tienes;
     la app solo descarga los de tus posiciones. En la APK, stockHist() los pide directamente a Yahoo (yahooStock)
     y la rama «datos» no hace falta. El último punto de cada gráfico es siempre el precio en directo. */
  var HREPO=(function(){ var m=location.hostname.match(/^([^.]+)\.github\.io$/i), r=location.pathname.split("/")[1]; return m&&r?m[1]+"/"+r:"jxxv333/jxxvault"; })();
  var hCache={}, chartRange="30";
  var CRANGES=[["1","1D"],["7","1S"],["30","1M"],["90","3M"],["180","6M"],["365","1A"]], R_SHORT={};
  CRANGES.forEach(function(r){ R_SHORT[r[0]]=r[1]; });
  var CR_TXT={"1":"en el último día","7":"en la última semana","30":"en el último mes","90":"en 3 meses","180":"en 6 meses","365":"en el último año"};
  /* Rentabilidad de cada activo en el periodo que hayas elegido en su gráfico (state.rng[clave]): la píldora de su fila la enseña.
     Sale del primer y el último punto de la serie (el precio de entonces y el de ahora, con la cantidad que tienes hoy). */
  var retCache={}, retTimer=0;
  function rangeRet(key,r,loader){
    var c=retCache[key+"|"+r];
    if(c&&(c.loading||Date.now()-c.at<30*60000)) return c.loading?undefined:c.pct;
    retCache[key+"|"+r]={loading:true,at:Date.now(),pct:c?c.pct:null};
    loader(r).then(function(s){ var p=null; if(s&&s.pts&&s.pts.length>1&&s.pts[0].v>0) p=(s.pts[s.pts.length-1].v/s.pts[0].v-1)*100; retCache[key+"|"+r]={at:Date.now(),pct:p}; })
      .catch(function(){ retCache[key+"|"+r]={at:Date.now(),pct:null}; })
      .then(function(){ clearTimeout(retTimer); retTimer=setTimeout(renderCartera,60); });
    return c?c.pct:undefined;
  }
  function retPill(pill,key,loader){   // true si la píldora enseña el periodo elegido
    var r=state.rng[key]; if(!r||r==="1") return false;
    var p=rangeRet(key,r,loader);
    pill.className=p==null?"pill flat":pillCls(p); pill.textContent=(p===undefined?"…":p==null?"—":pct(p,1))+" "+R_SHORT[r];
    return true;
  }
  function cached(key,ttl,fn){ var c=hCache[key]; if(c&&Date.now()-c.at<ttl) return c.p;
    var p=fn().catch(function(){ delete hCache[key]; return null; }); hCache[key]={at:Date.now(),p:p}; return p; }
  function stockHist(sym){
    return cached("s:"+sym,30*60000,function(){
      return (NATIVE?yahooStock(sym):fetch("https://raw.githubusercontent.com/"+HREPO+"/datos/h/"+encodeURIComponent(sym)+".json",{cache:"no-store"})
        .then(function(r){ if(r.status===404) return null; if(!r.ok) throw new Error("http "+r.status); return r.json(); }))
        .then(function(j){ if(!j) return null; var d=cleanSeries({d:j.d,c:j.c}); if(!d) return null;
          var o={cur:j.cur==="EUR"?"EUR":"USD",d:d.d,c:d.c,dt:d.d.map(dayMs),at:+j.t*1000||0,ht:[],hc:[]};
          if(Array.isArray(j.ht)&&Array.isArray(j.hc)&&j.ht.length===j.hc.length)
            j.ht.forEach(function(t,i){ if(+t>0&&+j.hc[i]>0){ o.ht.push(+t*1000); o.hc.push(+j.hc[i]); } });
          return o; });
    });
  }
  function coinHist(id,days){
    return cached("c:"+id+":"+days,days==="1"?5*60000:30*60000,function(){
      return fetch("https://api.coingecko.com/api/v3/coins/"+encodeURIComponent(id)+"/market_chart?vs_currency=usd&days="+days,{cache:"no-store"})
        .then(function(r){ if(!r.ok) throw new Error("http "+r.status); return r.json(); })
        .then(function(j){ var t=[],p=[]; (j&&Array.isArray(j.prices)?j.prices:[]).forEach(function(x){ if(Array.isArray(x)&&+x[0]>0&&+x[1]>0){ t.push(+x[0]); p.push(+x[1]); } });
          return t.length>1?{t:t,p:p}:null; });
    });
  }
  function fxAt(ms){ var v=HIST.EURUSD?histAt(HIST.EURUSD,dayKey(ms)):null; return v>0?v:rate(); }   // dólares por euro ese día
  function toCur(v,cur,ms){ if(v==null) return null; if(cur===state.cur) return v; var r=fxAt(ms); if(!r) return null; return cur==="USD"?v/r:v*r; }
  function stepAt(ts,vs,t){ if(!ts.length) return null; if(t<ts[0]) return vs[0]; var lo=0,hi=ts.length-1;   // último valor conocido en t
    while(lo<hi){ var m=(lo+hi+1)>>1; if(ts[m]<=t) lo=m; else hi=m-1; } return vs[lo]; }
  // puntos de un histórico de acción en el rango: por horas hasta 1 semana, por días a partir de ahí
  function histWindow(h,range){
    var now=Date.now();
    if((range==="1"||range==="7")&&h.ht.length>1){
      var from=range==="1"?h.ht[h.ht.length-1]-24*3600000:now-7*86400000;   // 1D: la última sesión, aunque hoy no haya bolsa
      var ts=[],vs=[]; h.ht.forEach(function(t,i){ if(t>=from){ ts.push(t); vs.push(h.hc[i]); } }); if(ts.length>1) return {t:ts,v:vs,hourly:true};
    }
    var f=now-Math.max(Number(range),7)*86400000, ts2=[],vs2=[]; h.dt.forEach(function(t,i){ if(t>=f){ ts2.push(t); vs2.push(h.c[i]); } });
    return {t:ts2,v:vs2,hourly:false};
  }
  function coinSeries(k,range){
    var a=ASSET[k];
    return coinHist(a.id,range).then(function(hh){
      if(!hh) return {err:"CoinGecko no ha devuelto el histórico. Inténtalo en un momento."};
      // el histórico es el del token de oro o plata: se ajusta al spot de ahora para que no haya un salto al final
      var c0=market&&market.by[a.id], sp=a.grams?metSpot(k):null, aj=sp&&c0&&c0.price>0?sp.v/c0.price:1;
      var pts=[]; hh.t.forEach(function(t,i){ var v=toCur(hh.p[i]*aj/(a.grams?OZ:1),"USD",t); if(v!=null) pts.push({t:t,v:v}); });
      var live=coinUSD(k); if(live!=null) pts.push({t:Date.now(),v:conv(live,"USD")});
      return {pts:pts,hourly:range==="1"||range==="7"||range==="30",note:""};
    });
  }
  function posSeries(p,range){
    return stockHist(p.sym).then(function(h){
      if(!h) return {err:hCache["s:"+p.sym]?(NATIVE?"Yahoo no tiene histórico de "+p.sym+".":"No hay histórico de "+p.sym+" en la web. En la app de Android se pide a Yahoo."):"No se pudo descargar el histórico. Inténtalo en un momento."};
      var w=histWindow(h,range), pts=[]; w.t.forEach(function(t,i){ var v=toCur(w.v[i],h.cur,t); if(v!=null) pts.push({t:t,v:v}); });
      var qt=quoteOf(p.sym); if(qt&&qt.price>0) pts.push({t:Date.now(),v:conv(qt.price,"USD")});
      return {pts:pts,hourly:w.hourly,note:"Yahoo, "+(range==="1"||range==="7"?"por horas":"al cierre de cada día")+"."};
    });
  }
  // valor de las acciones y ETFs que tienes hoy, con el precio de cada momento
  function basketSeries(range){
    var b=book(), its=b.items.filter(function(it){return it.type==="pos"});
    if(!its.length) return Promise.resolve({err:"Cuando añadas acciones o ETFs verás aquí cómo ha evolucionado su valor."});
    return Promise.all(its.map(function(it){ return stockHist(it.p.sym); })).then(function(hs){
      var wins=hs.map(function(h){ return h?histWindow(h,range):null; }), hourly=wins.some(function(w){return w&&w.hourly});
      if(hourly) wins=hs.map(function(h,i){ var w=wins[i]; return w&&!w.hourly&&h?{t:h.dt,v:h.c,hourly:false}:w; });   // los que no tienen horas, por días
      var grid=[], miss=[], fixed=0;
      wins.forEach(function(w,i){ if(w&&w.t.length) w.t.forEach(function(t){ grid.push(t); }); else { miss.push(its[i].p.sym); if(its[i].val!=null) fixed+=its[i].val; } });
      if(!grid.length) return {err:"Todavía no hay históricos de tus acciones."};
      var from=hourly?Math.min.apply(null,wins.filter(function(w){return w&&w.hourly}).map(function(w){return w.t[0]})):Date.now()-Number(range)*86400000;
      grid=grid.filter(function(t){return t>=from}).sort(function(x,y){return x-y}).filter(function(t,i,a){return !i||t!==a[i-1]});
      var pts=grid.map(function(t){ var v=fixed;
        wins.forEach(function(w,i){ if(!w||!w.t.length) return; var px=stepAt(w.t,w.v,t), c=toCur(px*its[i].p.q,hs[i].cur,t); if(c!=null) v+=c; });
        return {t:t,v:v}; });
      var live=0, ok=true; its.forEach(function(it){ if(it.val!=null) live+=it.val; else ok=false; }); if(ok) pts.push({t:Date.now(),v:live});
      return {pts:pts,hourly:hourly,note:"Valor de lo que tienes hoy con el precio de cada "+(hourly?"hora":"día")+" (Yahoo)."+
        (miss.length?" Sin histórico: "+miss.join(", ")+"; se cuentan a su valor actual.":"")};
    });
  }
  // gráfico con rangos: loader(rango) → Promise({pts:[{t,v}], hourly, note} | {err})
  function mountChart(box,loader,o){
    if(!box) return; var seq=0, rg=o.key&&state.rng[o.key]||chartRange;
    box.innerHTML='<p class="plabel"></p><div class="pchart"><div class="cload">Cargando…</div></div>'+
      '<div class="ranges" role="group" aria-label="Periodo">'+CRANGES.map(function(r){return '<button type="button" data-r="'+r[0]+'">'+r[1]+'</button>'}).join("")+'</div><p class="cnote"></p>';
    var lab=box.querySelector(".plabel"), area=box.querySelector(".pchart"), note=box.querySelector(".cnote"), data=null;
    box.querySelectorAll("[data-r]").forEach(function(b){ b.addEventListener("click",function(ev){ ev.preventDefault(); rg=chartRange=b.dataset.r;
      if(o.key){ state.rng[o.key]=rg; save(); renderCartera(); } go(); }); });   // cada activo recuerda su periodo
    function tlabel(t){ var d=new Date(t); return data.hourly?d.toLocaleString("es-ES",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"}); }
    function label(){ var s=data.pts, a=s[0].v, z=s[s.length-1].v, d=z-a;
      lab.innerHTML='<b class="'+cls(d)+'">'+esc(signed(d,Math.abs(d)<1000?2:0))+(a>0?" ("+esc(pct(d/a*100,1))+")":"")+'</b> '+CR_TXT[rg]; }
    function go(){
      var my=++seq; box.querySelectorAll("[data-r]").forEach(function(b){ b.setAttribute("aria-pressed",String(b.dataset.r===rg)); });
      area.innerHTML='<div class="cload">Cargando…</div>'; lab.textContent=""; note.textContent="";
      loader(rg).then(function(r){ if(my!==seq) return; data=r;
        if(!r||r.err||!r.pts||r.pts.length<2){ area.innerHTML='<div class="cload">'+esc(r&&r.err?r.err:"No hay datos para este periodo.")+'</div>'; return; }
        draw(); label(); note.textContent=r.note||""; });
    }
    function draw(){ drawLine(area,data.pts,{color:o.color,title:o.title,fmt:o.fmt,onOut:label,
      onAt:function(p,now){ lab.innerHTML='<b>'+esc(o.fmt?o.fmt(p.v):money(p.v,2))+'</b> '+esc(now?"ahora":tlabel(p.t)); }}); }
    go();
  }

