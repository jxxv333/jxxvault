  /* ---------- state ---------- */
  var state = {q:{spx:0,gold:0,btc:0,silver:0,fiat:0,dep:0}, fiatCur:"EUR", cur:"EUR", income:[], snaps:{}, days:{}, tab:"cartera",
               pos:[], fh:"", cost:{}, tx:[], imp:null, priv:false, pview:"total", rng:{}, gSort:"amt", iSort:"amt", dview:"cls", range:"30", gastos:[], gRules:{}, gInvR:{}, gNext:{}, gImp:null, gCats:[], aOrder:[], banks:[], gBud:{}, target:{}, gLim:0, gLimM:{}, bkAt:0, lockAfter:300000, nBk:false, nExt:false, flows:[], fold:{}, mOrder:[], sOrder:{}, iv:"todo", iGoal:0, gFixR:{}, gView:"cal", theme:"", v41:false, anoV:"", auto:{on:false}, inbox:[], lq:{}, rec:[], cAuto:true, cAt:0, bkTo:null, met:[]};
  // posiciones: {id, sym, kind:"etf"|"stock", q, name, avg (precio medio en su moneda), ccy, cEur (coste total en € con el cambio de cada compra), logo, ind, ctry, meta}
  function cleanPos(list){ return (Array.isArray(list)?list:[]).filter(function(p){return p&&isSym(p.sym)&&isFinite(p.q)&&p.q>0})
    .map(function(p){
      var sym=String(p.sym).toUpperCase(), o={id:String(p.id||uid()),sym:sym,kind:p.kind==="etf"?"etf":"stock",q:+p.q,name:str(p.name,60),ccy:isCur(p.ccy)?p.ccy:nativeCcy(sym)};
      if(+p.avg>0) o.avg=+p.avg; if(+p.cEur>0) o.cEur=+p.cEur;
      if(typeof p.logo==="string"&&/^https:\/\/[^\s"'<>]+$/.test(p.logo)) o.logo=p.logo.slice(0,300);
      if(p.ind) o.ind=str(p.ind,48); if(p.ctry) o.ctry=str(p.ctry,4); if(p.meta) o.meta=1;
      return o; }) }
  function cleanCost(o){ var out={}; if(o&&typeof o==="object") ["gold","btc","silver"].forEach(function(k){ var c=o[k]; if(c&&+c.v>0&&isCur(c.cur)) out[k]={v:+c.v,cur:c.cur}; }); return out; }
  function cleanTx(list){ return (Array.isArray(list)?list:[]).filter(function(t){return t&&isDay(t.d)&&isSym(t.sym)&&/^(B|S|D|SPLIT)$/.test(t.k)&&isFinite(t.q)&&isFinite(t.amt)})
    .map(function(t){ var o={d:t.d,sym:t.sym,k:t.k,q:+t.q,amt:+t.amt,ccy:/^[A-Z]{3}$/.test(t.ccy)?t.ccy:"USD"}; if(+t.px>0) o.px=+t.px; if(+t.eur>0) o.eur=+t.eur; return o; }) }
  function cleanIncome(list){ return (Array.isArray(list)?list:[]).filter(function(e){return e&&isYM(e.month)&&isFinite(e.amount)&&e.amount>=0&&isCur(e.cur)})
    .map(function(e){var o={id:String(e.id||uid()),month:e.month,concept:String(e.concept||"Ingreso").slice(0,40),amount:+e.amount,cur:e.cur}; if(isDay(e.d)) o.d=e.d; if(typeof e.rec==="string"&&/^[a-z0-9]{4,30}$/.test(e.rec)) o.rec=e.rec; return o}) }   // d: día en que entró (opcional; month es el mes en que cuenta)
  /* orden de las listas de gastos e ingresos: importe, fecha (lo último arriba) o fecha (lo primero arriba) */
  var SORTS=["amt","new","old"];
  function sortBy(list,mode,amt,day){ return list.sort(function(a,b){ var x=day(a), y=day(b);
    if(mode==="amt") return amt(b)-amt(a)||(x<y?1:x>y?-1:0);
    return (x<y?-1:x>y?1:amt(b)-amt(a))*(mode==="new"?-1:1); }); }
  // botones «Importe · Fecha ↓»: tocar Fecha otra vez le da la vuelta
  function sortChips(el,mode,onChange){
    el.innerHTML='<button type="button" data-s="amt">Importe</button><button type="button" data-s="date"></button>';
    function paint(m){ mode=m; el.querySelector('[data-s="amt"]').setAttribute("aria-pressed",String(m==="amt"));
      var d=el.querySelector('[data-s="date"]'); d.setAttribute("aria-pressed",String(m!=="amt")); d.textContent="Fecha "+(m==="old"?"↑":"↓");
      d.setAttribute("aria-label",m==="old"?"Fecha: primero lo más antiguo":"Fecha: primero lo más reciente"); }
    paint(mode);
    el.addEventListener("click",function(ev){ var b=ev.target.closest("button"); if(!b) return;
      var m=b.dataset.s==="amt"?"amt":mode==="new"?"old":"new"; paint(m); onChange(m); });
    return paint; }
  // efectivo repartido en bancos o cuentas: {id, name, amount, cur}. state.q.fiat guarda la suma (compatibilidad con copias antiguas)
  function cleanBanks(list){ return (Array.isArray(list)?list:[]).filter(function(b){return b&&isFinite(b.amount)&&+b.amount>=0&&isCur(b.cur)})
    .slice(0,50).map(function(b){return {id:String(b.id||uid()).slice(0,40),name:str(b.name,40).trim()||"Cuenta",amount:Math.round(+b.amount*100)/100,cur:b.cur}}) }
  function fiatIn(cur,r){ var t=0; state.banks.forEach(function(b){ t+=b.cur===cur?b.amount:(cur==="EUR"?b.amount/r:b.amount*r); }); return t; }
  function syncFiat(){
    var r=(market&&market.rate)||1.15;
    state.fiatCur=state.banks.length&&state.banks.every(function(b){return b.cur==="USD"})?"USD":"EUR";
    state.q.fiat=Math.round(fiatIn(state.fiatCur,r)*100)/100;
  }
  function fiatVal(){ var t=0; for(var i=0;i<state.banks.length;i++){ var v=conv(state.banks[i].amount,state.banks[i].cur); if(v==null) return null; t+=v; } return t; }
  function cleanSnaps(o,test){ test=test||isYM; var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var s=o[k];
    if(test(k)&&s&&isFinite(s.rate)&&s.rate>0&&s.v&&typeof s.v==="object"){ var v={}; ELEMENTS.forEach(function(e){ v[e.key]=isFinite(s.v[e.key])?+s.v[e.key]:0 });
      var r={at:+s.at||0,rate:+s.rate,v:v};
      if(s.h&&typeof s.h==="object"){ var h={}; Object.keys(s.h).forEach(function(x){ var a=s.h[x]; if(Array.isArray(a)&&isFinite(a[0])&&isFinite(a[1])) h[x]=[+a[0],+a[1]]; }); r.h=h; }
      if(+s.spy>0) r.spy=+s.spy; if(s.inv!=null&&isFinite(s.inv)) r.inv=+s.inv;
      out[k]=r; } }); return out }
  function applySaved(saved){
    if(!saved) return;
    if(saved.q) for(var k in state.q){ var n=Number(saved.q[k]); if(isFinite(n)&&n>=0) state.q[k]=n; }
    if(isCur(saved.cur)) state.cur=saved.cur;
    if(isCur(saved.fiatCur)) state.fiatCur=saved.fiatCur;
    if(Array.isArray(saved.fiat)&&saved.fiat.length&&!(saved.q&&isFinite(saved.q.fiat))){   // old deposit list → one cash balance
      var c0=isCur(saved.fiat[0].cur)?saved.fiat[0].cur:"EUR", r0=(market&&market.rate)||1.15, t0=0;
      saved.fiat.forEach(function(d){ var a=+d.amount||0; t0+=d.cur===c0?a:(c0==="EUR"?a/r0:a*r0); });
      state.q.fiat=Math.round(t0*100)/100; state.fiatCur=c0;
    }
    state.banks=cleanBanks(saved.banks);
    if(!state.banks.length&&state.q.fiat>0) state.banks=[{id:uid(),name:"Mi cuenta",amount:state.q.fiat,cur:state.fiatCur}];   // saldo único de antes → primera cuenta
    state.income=cleanIncome(saved.income); state.snaps=cleanSnaps(saved.snaps); state.days=cleanSnaps(saved.days,isDay);
    // un mes sin su foto se completa con la última foto diaria de ese mes
    Object.keys(state.days).forEach(function(d){ var m=d.slice(0,7), s=state.snaps[m]; if(!s||s.at<state.days[d].at) state.snaps[m]=state.days[d]; });
    if(typeof saved.fh==="string") state.fh=saved.fh.trim().slice(0,80);
    if(Array.isArray(saved.pos)) state.pos=cleanPos(saved.pos);
    else if(state.q.spx>0) state.pos=[{id:uid(),sym:"SPY",kind:"etf",q:state.q.spx,name:"SPDR S&P 500 ETF Trust",ccy:"USD"}];   // versión 0: acciones de SPY
    state.q.spx=0;
    state.cost=cleanCost(saved.cost); metLoad(saved.met); state.tx=cleanTx(saved.tx);
    if(saved.imp&&typeof saved.imp==="object") state.imp={at:+saved.imp.at||0,file:str(saved.imp.file,80),from:isDay(saved.imp.from)?saved.imp.from:"",to:isDay(saved.imp.to)?saved.imp.to:"",n:+saved.imp.n||0};
    state.priv=saved.priv===true;
    if(["day","total","30","180","365"].indexOf(saved.pview)>-1) state.pview=saved.pview;
    state.gSort=SORTS.indexOf(saved.gSort)>-1?saved.gSort:"amt"; state.iSort=SORTS.indexOf(saved.iSort)>-1?saved.iSort:"amt";
    state.rng={}; if(saved.rng&&typeof saved.rng==="object") Object.keys(saved.rng).forEach(function(k){ if(/^[A-Za-z0-9:._-]{1,30}$/.test(k)&&R_SHORT[saved.rng[k]]) state.rng[k]=saved.rng[k]; });
    if(saved.dview==="pos"||saved.dview==="cls") state.dview=saved.dview;
    if(["7","30","90","365","all"].indexOf(saved.range)>-1) state.range=saved.range;
    state.gastos=cleanGastos(saved.gastos); sortGastos(); state.gRules=cleanGRules(saved.gRules); state.gInvR=cleanGInvR(saved.gInvR); state.gNext=cleanGNext(saved.gNext); state.gFixR=cleanGFixR(saved.gFixR); state.gView=saved.gView==="lista"?"lista":"cal"; state.gCats=cleanGCats(saved.gCats); state.gBud=cleanGBud(saved.gBud); state.target=cleanTarget(saved.target);
    state.gLim=+saved.gLim>0&&isFinite(saved.gLim)?Math.round(+saved.gLim*100)/100:0; state.gLimM=cleanGLimM(saved.gLimM); state.flows=cleanFlows(saved.flows); state.rec=cleanRec(saved.rec);
    state.mOrder=cleanSOrder("gastos",saved.mOrder); state.sOrder={}; if(saved.sOrder&&typeof saved.sOrder==="object") ["analisis","ingresos","cuads"].forEach(function(t){ var o=cleanSOrder(t,saved.sOrder[t]); if(o.length) state.sOrder[t]=o; });
    state.iv=["todo","ano","mes"].indexOf(saved.iv)>-1?saved.iv:"todo"; state.iGoal=+saved.iGoal>0&&isFinite(saved.iGoal)?Math.round(+saved.iGoal*100)/100:0;
    state.fold={}; if(saved.fold&&typeof saved.fold==="object") Object.keys(saved.fold).forEach(function(k){ if(/^[a-z0-9-]{1,40}$/i.test(k)&&saved.fold[k]===true) state.fold[k]=true; });
    if(saved.gImp&&typeof saved.gImp==="object") state.gImp={at:+saved.gImp.at||0,file:str(saved.gImp.file,80),from:isDay(saved.gImp.from)?saved.gImp.from:"",to:isDay(saved.gImp.to)?saved.gImp.to:"",n:+saved.gImp.n||0};
    if(TABS.indexOf(saved.tab)>-1) state.tab=saved.tab;
    state.aOrder=cleanAOrder(saved.aOrder);
    if(typeof saved.theme==="string"&&/^[a-z]{2,10}$/.test(saved.theme)) state.theme=saved.theme;
    state.v41=saved.v41===true; state.anoV=/^\d{4}$/.test(saved.anoV)?String(saved.anoV):"";
    state.bkAt=+saved.bkAt>0&&isFinite(saved.bkAt)?+saved.bkAt:0;
    state.lockAfter=LOCK_OPTS.some(function(o){ return o.v===+saved.lockAfter; })&&saved.lockAfter!=null?+saved.lockAfter:300000;
    state.nBk=saved.nBk===true; state.nExt=saved.nExt===true;
    state.auto=cleanAuto(saved.auto); state.inbox=cleanInbox(saved.inbox); state.lq=cleanLQ(saved.lq);
    var bt=saved.bkTo; state.bkTo=bt&&typeof bt==="object"&&/^content:\/\//.test(bt.u)?{u:String(bt.u).slice(0,1000),n:str(bt.n,40),at:+bt.at||0,tk:bt.tk===true,err:bt.err===true}:null;
    state.cAuto=saved.cAuto!==false; state.cAt=+saved.cAt>0&&isFinite(saved.cAt)?+saved.cAt:0;
  }
  function cleanLQ(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var a=o[k];
    if(isSym(k)&&Array.isArray(a)&&+a[0]>0&&isFinite(a[0])&&+a[1]>0) out[k]=[+a[0],+a[1]]; }); return out; }
  function cleanAOrder(a){ var out=[]; (Array.isArray(a)?a:[]).forEach(function(k){ if(ASSET[k]&&out.indexOf(k)<0) out.push(k); }); return out; }
  // activos en el orden que ha elegido la persona; los que no estén en su orden (nuevos) van al final
  function orderedAssets(){ var o=state.aOrder||[];
    return ASSETS.slice().sort(function(a,b){ var i=o.indexOf(a.key), j=o.indexOf(b.key); return (i<0?99+ASSETS.indexOf(a):i)-(j<0?99+ASSETS.indexOf(b):j); }); }
  function stateData(){ syncFiat(); return {banks:state.banks,q:state.q,fiatCur:state.fiatCur,cur:state.cur,income:state.income,snaps:state.snaps,days:state.days,tab:state.tab,
    pos:state.pos,fh:state.fh,cost:state.cost,tx:state.tx,imp:state.imp,priv:state.priv,pview:state.pview,rng:state.rng,gSort:state.gSort,iSort:state.iSort,dview:state.dview,range:state.range,
    gastos:state.gastos,gRules:state.gRules,gInvR:state.gInvR,gNext:state.gNext,gFixR:state.gFixR,gView:state.gView,gImp:state.gImp,gCats:state.gCats,gBud:state.gBud,target:state.target,gLim:state.gLim,gLimM:state.gLimM,flows:state.flows,rec:state.rec,fold:state.fold,mOrder:state.mOrder,sOrder:state.sOrder,iv:state.iv,iGoal:state.iGoal,aOrder:state.aOrder,theme:state.theme,v41:state.v41,anoV:state.anoV,bkAt:state.bkAt,lockAfter:state.lockAfter,nBk:state.nBk,nExt:state.nExt,auto:state.auto,inbox:state.inbox,lq:state.lq,cAuto:state.cAuto,cAt:state.cAt,bkTo:state.bkTo,met:state.met}; }
  var saveFail=false;
  // si el almacenamiento está lleno, primero se sueltan las cachés (precios públicos, se vuelven a pedir)
  function putData(rec){
    if(put(ENC,rec)) return true;
    try{ localStorage.removeItem(LS_MKT); localStorage.removeItem("micartera.yhist.v1"); }catch(e){}
    return put(ENC,rec);
  }
  function saved_(ok){ saveFail=!ok;
    if(!ok) toast("No se ha podido guardar. Libera espacio en el móvil y guarda una copia."); }
  function save(){
    pasada=null;   // han cambiado los datos: lo calculado para pintar (deUna) ya no vale
    if(!DEK||!REC) return saveQ;
    var text=JSON.stringify(stateData()), dek=DEK, rec=REC;
    saveQ=saveQ.then(function(){
      var iv=rnd(12);
      return SUB.encrypt({name:"AES-GCM",iv:iv},dek,new TextEncoder().encode(text)).then(function(ct){
        rec.iv=b64(iv); rec.ct=b64(new Uint8Array(ct)); saved_(putData(rec)); });
    }).catch(function(){ saved_(false); });
    return saveQ;
  }

  var market = null;   // {base:"USD", at, rate, by:{id:{price,pct,spark}}}  (prices in USD)
  var cm = get(LS_MKT); if(cm&&cm.base==="USD"&&cm.by) market=cm;
  var lastVals = {}, openKey = null, timer = null, inflight = false;
  // colores del aura (el fondo de arriba): [mancha 1, 2, 3] según la pestaña y tus datos (auraSet())
  var AURAS={calm:["#6D4AFF","#FF5C8A","#22B8CF"], ok:["#10B981","#3B82F6","#06B6D4"], mid:["#F5A524","#FF6A3D","#7C5CFF"],
    near:["#FF6A3D","#F43F5E","#F5A524"], over:["#F43F5E","#A855F7","#FB923C"], up:["#12B886","#4F6BFF","#E3BC4D"],
    down:["#F43F5E","#7C5CFF","#FB923C"], flat:["#D4A93A","#4F6BFF","#14B8A6"], ingresos:["#22C55E","#3B82F6","#E3BC4D"],
    analisis:["#7C5CFF","#3B82F6","#EC4899"]};
  var auraKey={cartera:"flat",gastos:"calm"};
  var incMonth = ym(), selA = null, selB = null, quick = "30";

  /* ---------- money ---------- */
  function rate(){return market&&market.rate>0?market.rate:null}           // USD per 1 EUR
  function conv(v,from,r){ if(v==null) return null; r=r||rate(); if(from===state.cur) return v; if(!r) return null; return from==="USD"?v/r:v*r; }
  function money(v,dec,cur){
    if(v==null||!isFinite(v)) return "—";
    if(state.priv) return (cur||state.cur)==="USD"?"•••• US$":"•••• €";
    if(dec==null) dec=Math.abs(v)>=1000?0:2;
    return new Intl.NumberFormat("es-ES",{style:"currency",currency:cur||state.cur,minimumFractionDigits:dec,maximumFractionDigits:dec}).format(v).replace(/^-/,"−");
  }
  function num(v,max){return new Intl.NumberFormat("es-ES",{maximumFractionDigits:max}).format(v)}
  function peso(v){ return num(v,Math.abs(v)<9.95?1:0)+"\u00a0%"; }   // cuánto pesa algo: «36 %», «8,5 %»
  function qty(v,max){return state.priv?"•••":num(v,max)}
  function pct(p,dec){ if(p==null||!isFinite(p)) return "—"; dec=dec==null?2:dec; return (p>0.0005?"+":p<-0.0005?"−":"")+new Intl.NumberFormat("es-ES",{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(Math.abs(p))+" %"}
  function signed(v,dec){return v==null?"—":(v>0?"+":v<0?"−":"")+money(Math.abs(v),dec==null?2:dec)}
  function cls(v){return v>0.005?"up":v<-0.005?"down":""}
  // hora corta para «de dónde y a qué hora es el precio»: 17:48 · ayer 22:00 · vie 7 nov 22:00
  function hm(ms){ if(!ms) return ""; var d=new Date(ms), t=d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
    if(d.toDateString()===new Date().toDateString()) return t;
    if(d.toDateString()===new Date(Date.now()-86400000).toDateString()) return "ayer "+t;
    return d.toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"})+" "+t; }
  var COIN_SRC={gold:"XAUT, 1 onza por token", silver:"KAG, 1 onza por token", btc:"media de los exchanges"};
  function pillCls(p){return "pill "+(p==null?"flat":p>0.005?"up":p<-0.005?"down":"flat")}
  function clock(t){return new Date(t).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"})}
  function dayClock(t){var d=new Date(t);return d.toDateString()===new Date().toDateString()?clock(t):d.toLocaleString("es-ES",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
  function when(ms){ var d=new Date(ms), hm=d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
    return d.toDateString()===new Date().toDateString()?"hoy a las "+hm:d.toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"})+", "+hm; }
  var DF_S=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short",year:"2-digit"}), DF_L=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"long",year:"numeric"});
  function dLabel(d,short){ var p=d.split("-"); return (short?DF_S:DF_L).format(new Date(+p[0],+p[1]-1,+p[2])); }
  function deA(a,z){   // «del 3 al 29 de noviembre», «del 4 de marzo de 2025 al 10 de febrero de 2026» o «del 10 de noviembre»
    var Y=String(new Date().getFullYear()), y=a.slice(0,4)===z.slice(0,4), con=!(y&&a.slice(0,4)===Y);
    var f=function(d,m,yr){ return dDate(d).toLocaleDateString("es-ES",{day:"numeric",month:m?"long":undefined,year:yr?"numeric":undefined}); };
    return "del "+(a===z?f(a,1,con):f(a,a.slice(0,7)!==z.slice(0,7),con&&!y)+" al "+f(z,1,con)); }
  function dDate(d){ var p=d.split("-"); return new Date(+p[0],+p[1]-1,+p[2]); }
  var DF_C=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short"}), DF_D=new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long"}), DF_DA=new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"});   // hechos una vez: crearlos es lo que tarda
  function dShort(d){ return DF_C.format(dDate(d)); }                                          // «30 nov»
  function dayLong(d){ var s=(d.slice(0,4)===String(new Date().getFullYear())?DF_D:DF_DA).format(dDate(d)); return s.charAt(0).toUpperCase()+s.slice(1); }   // «Viernes, 12 de diciembre»
  function parseNum(raw){
    raw=String(raw==null?"":raw).trim().replace(/\s/g,"").replace(/[€$%]/g,"");
    if(!raw) return null;
    if(raw.indexOf(",")>-1) raw=raw.replace(/\./g,"").replace(",",".");
    else if(/^\d{1,3}(\.\d{3})+$/.test(raw)) raw=raw.replace(/\./g,"");   // 10.000 → 10000
    var n=Number(raw); return isFinite(n)?n:NaN;
  }
  function fmtIn(n,dec){ if(n==null||!isFinite(n)) return ""; var s=dec==null?String(+n.toFixed(8)):n.toFixed(dec); return s.replace(".",","); }
  // cifra grande: los céntimos y el símbolo van más pequeños
  // y las cifras que cambian entran rodando (ya: sin rodar, mientras se desliza)
  function bigMoney(el,v,ya){ var antes=el.textContent; bigTxt(el,v); fitBig(el); if(!ya) rueda(el,antes); }
  function fitBig(el){ el.style.fontSize=""; var w=el.clientWidth, s=el.scrollWidth; if(w&&s>w) el.style.fontSize=Math.floor(parseFloat(getComputedStyle(el).fontSize)*w/s*10)/10+"px"; }   // más de un millón: cabe más pequeño
  function fitBigs(){ document.querySelectorAll("main.tab:not([hidden]) .big").forEach(fitBig); }
  function rueda(el,antes){ var t=el.textContent; if(t===antes||!el.offsetParent||still()) return;
    var n=t.length, k=antes.length, i=0, d=0;
    (function anda(nodo){ [].slice.call(nodo.childNodes).forEach(function(h){ if(h.nodeType!==3){ anda(h); return; } var fr=document.createDocumentFragment();
      h.data.split("").forEach(function(c){ var igual=antes.charAt(k-(n-i))===c; i++; if(igual||!/[\d•]/.test(c)){ fr.appendChild(document.createTextNode(c)); return; } var s=document.createElement("span"); s.className="dg"; s.style.setProperty("--i",d++); s.textContent=c; fr.appendChild(s); }); nodo.replaceChild(fr,h); }); })(el); }
  function bigTxt(el,v){
    if(v==null||!isFinite(v)){ el.textContent="—"; return; }
    if(state.priv){ el.textContent=money(v); return; }
    var parts=new Intl.NumberFormat("es-ES",{style:"currency",currency:state.cur,minimumFractionDigits:2,maximumFractionDigits:2}).formatToParts(v), a="", b="", dec=false;
    parts.forEach(function(p){ if(p.type==="decimal") dec=true; if(dec||p.type==="currency"&&a==="") b+=p.value; else a+=p.value; });
    if(/^\D/.test(b)&&!dec){ el.textContent=a+b; return; }
    el.innerHTML=esc(a.trim())+'<span class="dec">'+esc(b)+'</span>';
  }
