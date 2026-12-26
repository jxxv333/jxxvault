  /* ---------- acciones y ETFs (precios de Finnhub) ---------- */
  var FH="https://finnhub.io/api/v1", stocks={}, stkErr="", stkBusy=false, metaTried={};
  // fuente de las acciones de EE. UU.: Finnhub si hay clave; en la APK, si no, Yahoo (sin clave)
  function usSrc(){ return state.fh?"fh":NATIVE?"yh":""; }
  function spxRef(){ var c=market&&market.by[SPX_ID]; return c&&typeof c.price==="number"?{price:c.price,pct:c.pct,spark:c.spark,proxy:true}:null; }
  function liveQuote(sym){
    if(EU[sym]&&EU[sym].price>0) return euQuote(sym,EU[sym]);
    var s=stocks[sym]; if(s&&s.price>0) return s; if(sym==="SPY") return spxRef(); return null;   // SPY sin clave: precio de referencia de CoinGecko
  }
  // si no hay precio de ahora (sin conexión), el último que se vio: state.lq, cifrado porque dice qué tienes
  function quoteOf(sym){
    var q=liveQuote(sym); if(q) return q;
    var l=state.lq[sym]; return l?{price:l[0],pct:null,at:l[1],t:Math.floor(l[1]/1000),old:true}:null;
  }
  function keepQuotes(){
    var out={}, changed=false;
    state.pos.forEach(function(p){ var q=liveQuote(p.sym), l=state.lq[p.sym];
      if(q&&!q.proxy&&q.price>0){ var px=Math.round(q.price*1e4)/1e4, at=q.t>0?q.t*1000:q.at;
        if(!l||at-l[1]>600000){ out[p.sym]=[px,at]; changed=true; return; } }
      if(l) out[p.sym]=l; });
    if(changed||Object.keys(out).length!==Object.keys(state.lq).length){ state.lq=out; save(); }
  }
  // de dónde sale el precio de una posición y de qué hora es
  function qSrc(qt){
    if(!qt) return null;
    if(qt.old){ var od=new Date(qt.at), tx=od.toDateString()===new Date().toDateString()?hm(qt.at):od.getDate()+" "+MONTHS[od.getMonth()].slice(0,3);
      return {n:"Último precio",t:qt.at,txt:"Último precio · "+tx,long:"el último que se pudo consultar ("+tx+")"}; }
    if(qt.eu) return {n:"Yahoo",t:qt.t*1000,txt:"Yahoo · "+hm(qt.t*1000)+(qt.est?" ≈ S&P 500 ahora":""),
      long:"Yahoo Finance ("+(qt.y||"bolsa europea")+"), precio de las "+hm(qt.t*1000)+(qt.est?". Desde entonces se ajusta con el S&P 500 en directo (≈)":"")};
    if(qt.yh){ var ty=qt.t>0?qt.t*1000:qt.at; return {n:"Yahoo",t:ty,txt:"Yahoo · "+hm(ty),long:"Yahoo Finance, último precio "+(ty&&new Date(ty).toDateString()===new Date().toDateString()?"a las ":"el ")+hm(ty)}; }
    if(qt.proxy) return {n:"CoinGecko",t:market&&market.at,txt:"CoinGecko (ref.) · "+hm(market&&market.at),long:"CoinGecko, precio de referencia del S&P 500 (sin clave de Finnhub)"};
    var t=qt.t>0?qt.t*1000:qt.at;
    return {n:"Finnhub",t:t,txt:"Finnhub · "+hm(t),long:"Finnhub, último precio negociado "+(t&&new Date(t).toDateString()===new Date().toDateString()?"a las ":"el ")+hm(t)};
  }
  function spyPrice(){ var s=stocks.SPY; if(s&&s.price>0) return s.price; var r=spxRef(); if(r) return r.price;
    return HIST.SPY&&HIST.SPY.c.length?HIST.SPY.c[HIST.SPY.c.length-1]:null; }

  /* ---------- ETFs europeos ----------
     En la APK se piden directamente a Yahoo (yahooEU, más arriba). En la web,
     Yahoo no deja que el navegador le pida precios, así que un proceso de GitHub (Actions) los descarga
     cada 15 minutos y los guarda en data/precios.json de este mismo repositorio. Entre una descarga y otra,
     los que siguen al S&P 500 se mueven con el SPY de Finnhub. El mismo archivo trae el histórico del S&P 500
     y del euro, y la composición de los índices (para «Tú frente al S&P 500» y «Exposición real»). */
  var EU={}, euAt=0, euTried=0, HIST={}, FONDOS={};
  function euQuote(sym,e){
    var usdRef=e.cur==="USD"?e.price:e.price*(e.eurusd>0?e.eurusd:(rate()||0));
    if(!(usdRef>0)) return null;
    var spy=stocks.SPY, usd=usdRef, est=false, cat=EU_CAT[sym];
    if(cat&&cat.ix==="SPY"&&spy&&spy.price>0&&e.spy>0&&spy.t&&spy.t>e.t+60){ usd=usdRef*spy.price/e.spy; est=true; }
    var p=null, r=rate();
    if(e.prev>0){ var now=e.cur==="USD"?usd:(r?usd/r:usd/(e.eurusd||1)); p=(now/e.prev-1)*100; }
    return {price:usd, pct:p, at:Date.now(), eu:true, est:est, t:e.t, y:e.y};
  }
  function cleanSeries(o){ if(!o||!Array.isArray(o.d)||!Array.isArray(o.c)||o.d.length!==o.c.length||o.d.length<2) return null;
    var d=[],c=[]; for(var i=0;i<o.d.length;i++){ if(isDay(o.d[i])&&+o.c[i]>0){ d.push(o.d[i]); c.push(+o.c[i]); } } return d.length>1?{d:d,c:c}:null; }
  function histAt(h,d){ if(!h) return null; var lo=0, hi=h.d.length-1; if(d<h.d[0]) return h.c[0];
    while(lo<hi){ var m=(lo+hi+1)>>1; if(h.d[m]<=d) lo=m; else hi=m-1; } return h.c[lo]; }
  function repoFetch(file,test){   // el archivo de la propia web y, por si aún no se ha regenerado, el del repositorio
    var urls=["data/"+file], m=location.hostname.match(/^([^.]+)\.github\.io$/i), repo=location.pathname.split("/")[1];
    if(m&&repo) urls.push("https://raw.githubusercontent.com/"+m[1]+"/"+repo+"/main/data/"+file);
    return Promise.all(urls.map(function(u){ return fetch(u,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null}); }))
      .then(function(list){ var best=null; list.forEach(function(j){ if(j&&test(j)&&+j.fetched_utc>0&&(!best||j.fetched_utc>best.fetched_utc)) best=j; }); return best; });
  }
  /* ---------- Yahoo directo (APK) ----------
     En la APK no hace falta el robot de GitHub: el móvil pide a Yahoo lo mismo que pedía el robot (precios de los ETFs
     europeos, histórico del S&P 500 y del euro, composición de los índices e históricos de cada posición), con HTTP nativo,
     que no tiene el bloqueo CORS del navegador. Todas las llamadas pasan por yahooGet() (CLAUDE.md, regla 4).
     En la web Yahoo no deja y se siguen usando los archivos del robot. */
  var YH="https://query1.finance.yahoo.com", YUA="Mozilla/5.0";   // Yahoo rechaza (429) los user-agent de navegador completos
  var EU_Y={VUAA:["VUAA.DE","VUAA.MI"],VUSA:["VUSA.DE","VUSA.AS"],SXR8:["SXR8.DE"],EUNL:["EUNL.DE"],XDWD:["XDWD.DE"],VWCE:["VWCE.DE"],
            VGWL:["VGWL.DE"],EQQQ:["EQQQ.DE"],SXRV:["SXRV.DE"],QDVE:["QDVE.DE"],IS3N:["IS3N.DE"],"4GLD":["4GLD.DE"]};
  var FUND_IX=["SPY","QQQ","URTH","VT","XLK","EEM"], LS_YH="micartera.yhist.v1", yAuth=null;
  function yahooGet(path,auth){
    var H=plugin("CapacitorHttp"); if(!H) return Promise.reject(new Error("web"));
    function go(a){
      var h={"User-Agent":YUA,"Accept":"application/json"}; if(a&&a.cookie) h.Cookie=a.cookie;
      return H.get({url:YH+path+(a?(path.indexOf("?")>-1?"&":"?")+"crumb="+encodeURIComponent(a.crumb):""),headers:h,responseType:"json",connectTimeout:15000,readTimeout:30000})
        .then(function(r){
          if(r.status===429){ var e=new Error("busy"); e.busy=true; throw e; }
          if(a&&(r.status===401||r.status===403)) yAuth=null;
          if(r.status<200||r.status>299) throw new Error("http "+r.status);
          return typeof r.data==="string"?JSON.parse(r.data):r.data; });
    }
    return auth?yahooAuth().then(go):go(null);
  }
  // cookie y «crumb» que Yahoo pide para la composición de los fondos (se piden una vez por sesión)
  function yahooAuth(){
    if(yAuth) return yAuth;
    var H=plugin("CapacitorHttp");
    yAuth=H.get({url:"https://fc.yahoo.com",headers:{"User-Agent":YUA},responseType:"text"}).then(function(r){
      var hs=r.headers||{}, sc=""; Object.keys(hs).forEach(function(k){ if(k.toLowerCase()==="set-cookie") sc+=","+hs[k]; });
      var m=sc.match(/\bA3=[^;,\s]+/), cookie=m?m[0]:"";
      return H.get({url:YH+"/v1/test/getcrumb",headers:{"User-Agent":YUA,"Cookie":cookie},responseType:"text"}).then(function(r2){
        var crumb=String(r2.data==null?"":r2.data).trim();
        if(r2.status!==200||!crumb||crumb.length>40||/[\s<{]/.test(crumb)) throw new Error("crumb");
        return {cookie:cookie,crumb:crumb}; });
    });
    yAuth.catch(function(){ yAuth=null; });
    return yAuth;
  }
  // velas de un gráfico de Yahoo: {meta, b:[[segundos, cierre]…]} sin huecos
  function yChart(ysym,range,interval){
    return yahooGet("/v8/finance/chart/"+encodeURIComponent(ysym)+"?range="+range+"&interval="+interval).then(function(j){
      var r=j&&j.chart&&j.chart.result&&j.chart.result[0]; if(!r||!Array.isArray(r.timestamp)) return null;
      var q=r.indicators&&r.indicators.quote&&r.indicators.quote[0], cl=q&&Array.isArray(q.close)?q.close:[], b=[];
      r.timestamp.forEach(function(t,i){ var c=cl[i]; if(+t>0&&c!=null&&+c>0) b.push([+t,+c]); });
      return {meta:r.meta||{},b:b};
    });
  }
  function r4(v){ return Math.round(v*1e4)/1e4; }
  function yDays(s){   // cierres diarios con la fecha de la bolsa, uno por día
    var off=+s.meta.gmtoffset||0, d=[], c=[];
    s.b.forEach(function(v){ var k=new Date((v[0]+off)*1000).toISOString().slice(0,10);
      if(d.length&&d[d.length-1]===k) c[c.length-1]=r4(v[1]); else { d.push(k); c.push(r4(v[1])); } });
    return {d:d,c:c};
  }
  // lo mismo que data/precios.json: último precio de cada ETF europeo que tienes, con el SPY y el euro de ese momento
  function yahooEU(){
    var want=[]; state.pos.forEach(function(p){ if(EU_Y[p.sym]&&want.indexOf(p.sym)<0) want.push(p.sym); });
    if(!want.length) return Promise.resolve(null);
    function ends(s){ return s&&s.b.length?s.b.map(function(v){ return [v[0]+300,v[1]]; }):[]; }   // fin de cada vela de 5 min
    function at(b,ts){ var prev=null; for(var i=0;i<b.length;i++){ if(b[i][0]>ts) break; prev=b[i][1]; } return prev!=null?prev:(b.length?b[0][1]:null); }
    function prevClose(b){ var day=new Date((b[b.length-1][0]-300)*1000).toISOString().slice(0,10), last=null;
      b.forEach(function(v){ if(new Date((v[0]-300)*1000).toISOString().slice(0,10)<day) last=v[1]; }); return last==null?null:r4(last); }
    return Promise.all([yChart("SPY","5d","5m").catch(function(){return null}),yChart("EURUSD=X","5d","5m").catch(function(){return null})]).then(function(ref){
      var spy=ends(ref[0]), fx=ends(ref[1]), q={};
      return Promise.all(want.map(function(sym){
        var opts=EU_Y[sym].slice();
        function next(){ var y=opts.shift(); if(!y) return null;
          return yChart(y,"5d","5m").then(function(s){
            var b=ends(s); if(!b.length) return next();
            var last=b[b.length-1];
            q[sym]={y:y,price:r4(last[1]),cur:s.meta.currency==="USD"?"USD":"EUR",t:last[0],prev:prevClose(b),spy:at(spy,last[0]),eurusd:at(fx,last[0])};
          },function(e){ if(e&&e.busy) return null; return next(); }); }
        return next();
      })).then(function(){ return Object.keys(q).length?{fetched_utc:Math.floor(Date.now()/1000),q:q}:null; });
    });
  }
  // lo mismo que data/historico.json: S&P 500 y euro de 10 años y composición de los índices. Datos públicos: se guardan un día.
  function yahooHist(){
    var old=get(LS_YH); if(old&&old.data&&Date.now()-old.at<20*3600000) return Promise.resolve(old.data);
    var out={fetched_utc:Math.floor(Date.now()/1000),hist:{},fondos:{}};
    var hist=Promise.all([["SPY","SPY"],["EURUSD","EURUSD=X"]].map(function(x){
      return yChart(x[1],"10y","1d").then(function(s){ if(s&&s.b.length>1) out.hist[x[0]]=yDays(s); }).catch(function(){});
    }));
    var fondos=Promise.all(FUND_IX.map(function(ix){
      return yahooGet("/v10/finance/quoteSummary/"+ix+"?modules=topHoldings",true).then(function(j){
        var th=j&&j.quoteSummary&&j.quoteSummary.result&&j.quoteSummary.result[0]&&j.quoteSummary.result[0].topHoldings; if(!th) return;
        var top=(Array.isArray(th.holdings)?th.holdings:[]).map(function(h){ return [String(h.symbol||""),String(h.holdingName||h.symbol||""),Math.round(((h.holdingPercent&&h.holdingPercent.raw)||0)*1e5)/1e5]; })
          .filter(function(t){ return t[0]&&t[2]>0; });
        var sec={}; (Array.isArray(th.sectorWeightings)?th.sectorWeightings:[]).forEach(function(o){ Object.keys(o||{}).forEach(function(k){ var v=o[k]&&o[k].raw; if(v>0) sec[k]=Math.round(v*1e5)/1e5; }); });
        out.fondos[ix]={top:top,sec:sec};
      }).catch(function(){});
    }));
    return Promise.all([hist,fondos]).then(function(){
      if(!out.hist.SPY&&!Object.keys(out.fondos).length) return old&&old.data||null;
      put(LS_YH,{at:Date.now(),data:out}); return out;
    });
  }
  // lo mismo que h/<SÍMBOLO>.json de la rama «datos»: unos 400 días de cierres y la última semana hora a hora
  function yahooStock(sym){
    var y=EU_Y[sym]?EU_Y[sym][0]:sym.replace(/\./g,"-");
    return Promise.all([yChart(y,"2y","1d"),yChart(y,"7d","60m").catch(function(){return null})]).then(function(x){
      var s=x[0]; if(!s||s.b.length<5) return null;
      var dd=yDays(s), n=dd.d.length, o={s:sym,y:y,cur:s.meta.currency==="EUR"?"EUR":"USD",t:Math.floor(Date.now()/1000),d:dd.d.slice(Math.max(0,n-400)),c:dd.c.slice(Math.max(0,n-400))};
      var hh=x[1]; if(hh&&hh.b.length>1){ o.ht=hh.b.map(function(v){ return v[0]+3600; }); o.hc=hh.b.map(function(v){ return r4(v[1]); }); }   // fin de cada hora
      return o;
    });
  }
  var euWant="";
  function loadEU(force){
    var want=NATIVE?state.pos.filter(function(p){return EU_Y[p.sym]}).map(function(p){return p.sym}).sort().join(","):"";
    if(!force&&want===euWant&&Date.now()-euTried<4*60000) return; euTried=Date.now(); euWant=want;   // en la APK, un ETF europeo nuevo se pide al momento
    if(Date.now()-histTried>6*3600000) loadHist();
    (NATIVE?yahooEU().catch(function(){return null}):repoFetch("precios.json",function(j){return j.q&&typeof j.q==="object"})).then(function(best){
      if(!best||best.fetched_utc<=euAt) return;
      var q={}; Object.keys(best.q).forEach(function(k){ var e=best.q[k];
        if(isSym(k)&&e&&e.price>0&&+e.t>0) q[k.toUpperCase()]={price:+e.price,cur:e.cur==="USD"?"USD":"EUR",t:+e.t,prev:+e.prev||0,spy:+e.spy||0,eurusd:+e.eurusd||0,y:str(e.y,16)}; });
      EU=q; euAt=best.fetched_utc; keepQuotes(); render(); loadStocks();
    });
  }
  var histTried=0;
  function loadHist(){
    histTried=Date.now();
    (NATIVE?yahooHist().catch(function(){return null}):repoFetch("historico.json",function(j){return j.hist||j.fondos})).then(function(best){
      if(!best) return;
      if(best.hist){ var hs=cleanSeries(best.hist.SPY), he=cleanSeries(best.hist.EURUSD); if(hs) HIST.SPY=hs; if(he) HIST.EURUSD=he; }
      if(best.fondos&&typeof best.fondos==="object") Object.keys(best.fondos).forEach(function(ix){ var f=best.fondos[ix]; if(!f||ix==="t") return;
        var top=(Array.isArray(f.top)?f.top:[]).filter(function(t){return Array.isArray(t)&&typeof t[0]==="string"&&+t[2]>0}).map(function(t){return [String(t[0]).toUpperCase(),str(t[1],60),+t[2]]});
        var sec={}; if(f.sec&&typeof f.sec==="object") Object.keys(f.sec).forEach(function(k){ if(+f.sec[k]>0) sec[k]=+f.sec[k]; });
        FONDOS[ix]={top:top,sec:sec}; });
      render();
    });
  }
  function fhGet(path,key){
    return fetch(FH+path+(path.indexOf("?")>-1?"&":"?")+"token="+encodeURIComponent(key||state.fh),{cache:"no-store"}).then(function(r){
      if(r.status===401||r.status===403){var e=new Error("key");e.key=true;throw e}
      if(r.status===429){var b=new Error("busy");b.busy=true;throw b}
      if(!r.ok) throw new Error("http "+r.status);
      return r.json();
    });
  }
  function nice(s){ return String(s||"").toUpperCase()
      .replace(/\s*-\s*(CL(ASS)?\s+[A-Z]|SP(ON)?\s+ADR|ADR|NY REG SHS|REG|[A-Z])$/,"")      // "-CL A", "-SP ADR"…
      .replace(/\s+(INC|CORP|CORPORATION|CO|LTD|PLC|NV|SA|AG|SE|HOLDINGS INC)\.?$/,"")
      .toLowerCase().replace(/(^|[\s(\-\/&.])([a-z])/g,function(m,p,c){return p+c.toUpperCase()})
      .replace(/\b(Etf|Spdr|Usa|Us|Ii|Iii|Plc|Adr|Nv|Sa|Ag|Reit|Msci|Esg|Ai|Asml|Ibm|Amd|Tsmc|Ucits)\b/g,function(m){return m.toUpperCase()})
      .replace(/\.Com\b/,".com").slice(0,60); }
  // nombre, logo, sector y país de cada empresa (una vez por símbolo)
  function lookupMeta(sym){
    var cat=EU_CAT[sym];
    if(cat){ state.pos.forEach(function(p){ if(p.sym===sym&&!p.meta){ if(!p.name) p.name=cat.n; p.kind="etf"; p.meta=1; } }); return; }
    if(!usSrc()||metaTried[sym]) return; metaTried[sym]=1;
    function apply(fn){ var ch=false; state.pos.forEach(function(p){ if(p.sym===sym){ fn(p); p.meta=1; ch=true; } }); if(ch){ save(); render(); } }
    if(usSrc()==="yh"){   // Yahoo: nombre, tipo y sector
      yahooGet("/v10/finance/quoteSummary/"+encodeURIComponent(sym.replace(/\./g,"-"))+"?modules=assetProfile,price,quoteType",true).then(function(j){
        var r=j&&j.quoteSummary&&j.quoteSummary.result&&j.quoteSummary.result[0]; if(!r) throw new Error("vacío");
        var pr=r.price||{}, ap=r.assetProfile||{}, qt=r.quoteType||{};
        apply(function(p){ var n=pr.longName||pr.shortName; if(!p.name&&n) p.name=nice(n);
          if(/ETF|FUND/i.test(qt.quoteType||pr.quoteType||"")) p.kind="etf"; if(ap.sector) p.ind=str(ap.sector,48); });
      }).catch(function(){ metaTried[sym]=0; });
      return;
    }
    fhGet("/stock/profile2?symbol="+encodeURIComponent(sym)).then(function(j){
      if(j&&j.ticker){ apply(function(p){ if(!p.name&&j.name) p.name=nice(j.name); if(typeof j.logo==="string"&&/^https:\/\//.test(j.logo)) p.logo=j.logo;
        if(j.finnhubIndustry) p.ind=str(j.finnhubIndustry,48); if(j.country) p.ctry=str(j.country,4); }); return; }
      return fhGet("/search?q="+encodeURIComponent(sym)+"&exchange=US").then(function(s){
        var hit=(s&&Array.isArray(s.result)?s.result:[]).filter(function(r){return r&&r.symbol===sym})[0];
        apply(function(p){ if(hit&&hit.description&&!p.name) p.name=nice(hit.description); if(hit&&/ETP|ETF|FUND/i.test(hit.type||"")) p.kind="etf"; });
      });
    }).catch(function(e){ if(!(e&&e.key)) metaTried[sym]=0; });
  }
  // en la APK sin clave de Finnhub: todas las cotizaciones de EE. UU. de Yahoo en una sola llamada
  function yahooQuotes(syms){
    var bySym={}; syms.forEach(function(s){ bySym[s.replace(/\./g,"-")]=s; });
    return yahooGet("/v7/finance/quote?symbols="+encodeURIComponent(Object.keys(bySym).join(","))+"&fields=regularMarketPrice,regularMarketChangePercent,regularMarketTime,currency",true).then(function(j){
      var res=j&&j.quoteResponse&&Array.isArray(j.quoteResponse.result)?j.quoteResponse.result:[], got={};
      res.forEach(function(q){ var s=bySym[q.symbol]; if(!s||!(q.regularMarketPrice>0)||(q.currency&&q.currency!=="USD")) return; got[s]=1;
        stocks[s]={price:+q.regularMarketPrice,pct:typeof q.regularMarketChangePercent==="number"?q.regularMarketChangePercent:null,at:Date.now(),t:+q.regularMarketTime||0,yh:true}; });
      syms.forEach(function(s){ if(!got[s]&&!(stocks[s]&&stocks[s].price>0)) stocks[s]={missing:true,at:Date.now()}; });
    });
  }
  function loadStocks(){
    if(!usSrc()||stkBusy) return;
    var syms=[];
    state.pos.forEach(function(p){ if(!p.meta) lookupMeta(p.sym); if(EU[p.sym]||(NATIVE&&EU_Y[p.sym])) return; if(syms.indexOf(p.sym)<0) syms.push(p.sym); });   // en la APK los ETFs europeos van por yahooEU()
    if(syms.indexOf("SPY")<0) syms.push("SPY");   // referencia para los ETFs europeos, la foto diaria y la comparación
    stkBusy=true; var fail=null;
    if(usSrc()==="yh"){
      yahooQuotes(syms).catch(function(e){ fail=e||{}; }).then(function(){
        stkErr=!fail?"":fail.busy?"busy":"net"; stkBusy=false; keepQuotes(); render();
        if(!spxSpark){ sparkTried=0; loadSpxSpark(); }
      });
      return;
    }
    Promise.all(syms.map(function(s){
      return fhGet("/quote?symbol="+encodeURIComponent(s)).then(function(j){
        if(j&&j.c>0) stocks[s]={price:+j.c,pct:typeof j.dp==="number"?j.dp:null,at:Date.now(),t:+j.t||0};
        else if(j&&!j.c&&!j.pc) stocks[s]={missing:true,at:Date.now()};   // Finnhub no conoce ese símbolo
      }).catch(function(e){ fail=fail||e; });
    })).then(function(){
      stkErr=!fail?"":fail.key?"key":fail.busy?"busy":"net"; stkBusy=false; keepQuotes(); render();
      if(!spxSpark){ sparkTried=0; loadSpxSpark(); }
    });
  }

  /* ---------- sectores ---------- */
  var SECT_ES={technology:"Tecnología",communication_services:"Comunicaciones",consumer_cyclical:"Consumo cíclico",consumer_defensive:"Consumo básico",
    financial_services:"Financiero",healthcare:"Salud",industrials:"Industria",energy:"Energía",basic_materials:"Materiales",utilities:"Servicios públicos",realestate:"Inmobiliario"};
  var YSECT={"technology":"technology","communication services":"communication_services","consumer cyclical":"consumer_cyclical","consumer defensive":"consumer_defensive",
    "financial services":"financial_services","healthcare":"healthcare","industrials":"industrials","energy":"energy","utilities":"utilities","real estate":"realestate","basic materials":"basic_materials"};
  function sectorOf(ind){
    var s=String(ind||""); if(YSECT[s.toLowerCase()]) return YSECT[s.toLowerCase()];   // sector tal como lo da Yahoo
    if(/semicond|technolog|software|it services|electronic|computer|internet/i.test(s)) return "technology";
    if(/media|communic|telecom|entertainment|interactive/i.test(s)) return "communication_services";
    if(/retail|automobile|hotel|restaurant|leisure|textile|apparel|luxury|consumer durables|household durables|distributors|diversified consumer/i.test(s)) return "consumer_cyclical";
    if(/food|beverage|tobacco|personal products|household products|consumer products|staples/i.test(s)) return "consumer_defensive";
    if(/bank|financ|insurance|capital markets|credit|asset management/i.test(s)) return "financial_services";
    if(/pharma|biotech|health|medical|life sciences/i.test(s)) return "healthcare";
    if(/energy|oil|gas|coal/i.test(s)) return "energy";
    if(/utilit/i.test(s)) return "utilities";
    if(/real estate|reit/i.test(s)) return "realestate";
    if(/chemical|metal|mining|packaging|paper|forest|construction materials/i.test(s)) return "basic_materials";
    if(/aerospace|defen|machinery|airline|logistic|road|rail|building|construction|electrical|industrial|marine|transport|trading compan|professional services|commercial services/i.test(s)) return "industrials";
    return s?"other":null;
  }

