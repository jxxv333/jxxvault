  var OZ = 31.1034768;
  var API = "https://api.coingecko.com/api/v3/coins/markets";
  var FX_ID = "euro-coin";           // EURC: 1 EURC ≈ 1 € → its USD price is the EUR/USD rate
  var SPX_ID = "sp500-xstock";       // S&P 500 de referencia (sin clave)
  var EVERY = 60000;
  var ASSETS = [
    {key:"spx",    name:"Acciones y ETFs", c:"--c-stock", group:true},
    {key:"gold",   id:"tether-gold",    name:"Oro",     sym:"Au", c:"--au",  unit:"g",   unitLabel:"gramos",  grams:true, dec:2},
    {key:"btc",    id:"bitcoin",        name:"Bitcoin", sym:"₿",  c:"--btc", unit:"BTC", unitLabel:"bitcoin", per:"BTC", dec:8},
    {key:"silver", id:"kinesis-silver", name:"Plata",   sym:"Ag", c:"--ag",  unit:"g",   unitLabel:"gramos",  grams:true, dec:2},
    {key:"fiat",   manual:true,         name:"Efectivo",sym:"€",  c:"--fiat", dec:2},
    {key:"dep",    manual:true,         name:"Fianza alquiler", icon:"i-home", c:"--dep", dec:2}   // depósito del alquiler: importe fijo en euros
  ];
  var ASSET = {}; ASSETS.forEach(function(a){ ASSET[a.key]=a; });
  var COINS = ASSETS.filter(function(a){return a.id});
  var ELEMENTS = ASSETS.map(function(a){return {key:a.key,name:a.name,c:a.c}});
  var CLASSES = [{k:"stock",name:"Acciones",c:"--c-stock"},{k:"etf",name:"ETFs",c:"--c-etf"},{k:"gold",name:"Oro",c:"--au"},
                 {k:"silver",name:"Plata",c:"--ag"},{k:"btc",name:"Bitcoin",c:"--btc"},{k:"fiat",name:"Efectivo",c:"--fiat"},{k:"dep",name:"Fianza",c:"--dep"}];
  var MONTHS = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  var LS = "micartera.v1", LS_MKT = "micartera.mkt.v2";
  var TABS = ["cartera","analisis","gastos","ingresos"];

  /* ETFs europeos con precio de Yahoo (vía data/precios.json). ix = índice cuya composición se usa en «Exposición real». */
  var EU_CAT = {
    VUAA:{n:"Vanguard S&P 500 UCITS ETF Acc", ix:"SPY", isin:"IE00BFMXXD54"},
    VUSA:{n:"Vanguard S&P 500 UCITS ETF Dist", ix:"SPY", isin:"IE00B3XXRP09"},
    SXR8:{n:"iShares Core S&P 500 UCITS ETF Acc", ix:"SPY", isin:"IE00B5BMR087"},
    EUNL:{n:"iShares Core MSCI World UCITS ETF Acc", ix:"URTH", isin:"IE00B4L5Y983"},
    XDWD:{n:"Xtrackers MSCI World UCITS ETF 1C", ix:"URTH", isin:"IE00BJ0KDQ92"},
    VWCE:{n:"Vanguard FTSE All-World UCITS ETF Acc", ix:"VT", isin:"IE00BK5BQT80"},
    VGWL:{n:"Vanguard FTSE All-World UCITS ETF Dist", ix:"VT", isin:"IE00B3RBWM25"},
    EQQQ:{n:"Invesco EQQQ Nasdaq-100 UCITS ETF", ix:"QQQ", isin:"IE0032077012"},
    SXRV:{n:"iShares Nasdaq 100 UCITS ETF Acc", ix:"QQQ", isin:"IE00B53SZB19"},
    QDVE:{n:"iShares S&P 500 Information Technology UCITS ETF", ix:"XLK", isin:"IE00B3WJKG14"},
    IS3N:{n:"iShares Core MSCI EM IMI UCITS ETF Acc", ix:"EEM", isin:"IE00BKM4GZ66"},
    "4GLD":{n:"Xetra-Gold", ix:null, isin:"DE000A0S9GB0"}
  };
  var ALIAS = {CSPX:"SXR8", IWDA:"EUNL", SWDA:"EUNL", VWRL:"VGWL", VWRA:"VWCE", CNDX:"SXRV", EIMI:"IS3N", IUIT:"QDVE"};   // mismo fondo en otra bolsa
  var US_IX = {SPY:"SPY",VOO:"SPY",IVV:"SPY",SPLG:"SPY",QQQ:"QQQ",QQQM:"QQQ",URTH:"URTH",VT:"VT",XLK:"XLK",VGT:"XLK",EEM:"EEM"};
  var US_ETF = Object.keys(US_IX).concat(["VTI","SCHD","VUG","VTV","ARKK","GLD","SLV","IAU","TLT","BND","VEA","VWO","IWM","DIA","EFA","ACWI","SMH","SOXX","JEPI","VYM","VIG","IBIT"]);

  function $(id){return document.getElementById(id)}
  /* ---------- web o APK (Capacitor) ----------
     En la APK, Capacitor añade window.Capacitor con los complementos nativos. En la web no existe y todo sigue igual. */
  var CAP=window.Capacitor, NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
  function plugin(n){ return NATIVE&&CAP.Plugins?CAP.Plugins[n]||null:null; }
  function get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
  function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function str(s,n){return typeof s==="string"?s.slice(0,n):""}
  function isCur(c){return c==="EUR"||c==="USD"}
  function isYM(s){return typeof s==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s)}
  function ym(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
  function addMonths(k,n){var p=k.split("-"),d=new Date(+p[0],+p[1]-1+n,1);return ym(d)}
  function ymLabel(k,short){var p=k.split("-"),m=MONTHS[+p[1]-1];return short?m.slice(0,3)+" "+p[0].slice(2):m+" "+p[0]}
  function isSym(s){return typeof s==="string"&&/^(?=.*[A-Za-z])[A-Za-z0-9][A-Za-z0-9.\-]{0,9}$/.test(s)}
  function isDay(s){return typeof s==="string"&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)}
  function dayKey(t){var d=new Date(t);return ym(d)+"-"+String(d.getDate()).padStart(2,"0")}
  function dayMs(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]).getTime()}
  function guessKind(sym){ return EU_CAT[sym]||US_ETF.indexOf(sym)>-1?"etf":"stock"; }
  function nativeCcy(sym){ return EU_CAT[sym]?"EUR":"USD"; }

  var LOCK_OPTS=[{v:0,n:"Al salir"},{v:60000,n:"A 1 minuto"},{v:300000,n:"A los 5 minutos"},{v:900000,n:"A los 15 minutos"}];
  var extAt=0;   // la app abrió algo fuera (elegir archivo, cámara, Compartir, la huella): al volver de eso no se bloquea
