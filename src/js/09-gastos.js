  /* ---------- gastos (extracto de la cuenta de Revolut) ----------
     Revolut → Inicio → cuenta en euros → ··· → Extracto → Excel o CSV. Se lee en el móvil; nada sale de aquí.
     Las categorías son tuyas (puedes crearlas, renombrarlas y borrarlas). Cada gasto va a su categoría así:
       1) lo que tú decidiste para ese comercio o persona (se recuerda para siempre, también en los próximos extractos);
       2) si no, una sugerencia por el nombre del comercio (Mercadona → Supermercado…);
       3) si no, «Sin clasificar», y la app te pide que lo clasifiques. */
  // iconos de categoría: clave → nombre (para el selector). Los dibujos son los <symbol id="gi-…"> del principio.
  var GICONS=[["cart","Supermercado"],["food","Comida"],["coffee","Café"],["beer","Bar y copas"],["car","Coche"],["fuel","Gasolina"],["bus","Autobús y metro"],["train","Tren"],
    ["plane","Avión"],["hotel","Hotel"],["bag","Compras"],["shirt","Ropa"],["repeat","Suscripción"],["tv","Tele y streaming"],["home","Casa"],["bolt","Luz y facturas"],["phone","Móvil"],
    ["wifi","Internet"],["heart","Salud"],["pill","Farmacia"],["gym","Deporte"],["scissors","Peluquería"],["ticket","Ocio"],["game","Juegos"],["film","Cine"],["music","Música"],
    ["book","Libros"],["school","Estudios"],["gift","Regalos"],["paw","Mascotas"],["baby","Niños"],["cash","Efectivo"],["transfer","Transferencias"],["fee","Comisiones"],
    ["card","Tarjeta"],["piggy","Ahorro"],["bank","Banco"],["tax","Impuestos"],["shield","Seguros"],["tool","Reparaciones"],["sofa","Muebles"],["users","Familia y amigos"],
    ["sparkles","Caprichos"],["leaf","Naturaleza"],["tag","Otros"]];
  var GICON={}; GICONS.forEach(function(x){ GICON[x[0]]=x[1]; });
  var GDEFI={super:"cart",rest:"food",trans:"car",viajes:"plane",compras:"bag",subs:"repeat",hogar:"home",salud:"heart",ocio:"ticket",efectivo:"cash",transf:"transfer",comis:"fee",sin:"help",excl:"ban"};
  var GGUESS=[[/piso|alquiler|casa|hogar|comunidad|vivienda/,"home"],[/telef|movil|phone/,"phone"],[/internet|wifi|fibra/,"wifi"],[/luz|electric|\bgas\b|agua|factura|suministro/,"bolt"],
    [/gasolin|combustib|carbur|diesel/,"fuel"],[/coche|taller|parking|moto|peaje/,"car"],[/bus|metro|transporte|abono/,"bus"],[/tren|renfe/,"train"],[/vuelo|avion/,"plane"],
    [/hotel|aloja|airbnb/,"hotel"],[/cafe/,"coffee"],[/cerveza|copa|\bbar\b|fiesta|alcohol|vino/,"beer"],[/comida|restaur|cena|almuerzo|delivery|glovo/,"food"],
    [/super|mercado|alimenta/,"cart"],[/ropa|moda|zapat/,"shirt"],[/regalo|cumple/,"gift"],[/gym|gimnas|deporte|padel|futbol|tenis|running/,"gym"],[/pelu|estetica|belleza|barber/,"scissors"],
    [/farmacia|medic/,"pill"],[/salud|medico|dentist|clinica|hospital/,"heart"],[/mascota|perro|gato|veterin/,"paw"],[/bebe|nino|hijo|guarderia/,"baby"],
    [/colegio|universi|curso|formacion|academia|estudio|clase/,"school"],[/libro/,"book"],[/musica|spotify|concierto/,"music"],[/cine|pelicula|serie|netflix|hbo|streaming|tele/,"tv"],
    [/juego|consola|gaming|videojuego/,"game"],[/ahorro|hucha/,"piggy"],[/banco|hipoteca|prestamo|credito/,"bank"],[/impuesto|hacienda|multa|ibi|tasa/,"tax"],[/seguro/,"shield"],
    [/mueble|decora/,"sofa"],[/familia|amigo/,"users"],[/suscrip/,"repeat"],[/viaje|vacacion/,"plane"],[/ocio|plan/,"ticket"],[/capricho|antojo/,"sparkles"],[/compra/,"bag"]];
  function gIcon(c){ if(c.i&&GICON[c.i]) return c.i; if(GDEFI[c.k]) return GDEFI[c.k]; var n=gNorm(c.n); for(var i=0;i<GGUESS.length;i++) if(GGUESS[i][0].test(n)) return GGUESS[i][1]; return "tag"; }
  function gChip(c,size,tag){ tag=tag||"span"; return '<'+tag+' class="gico'+(size?" "+size:"")+'" style="--c:'+c.c+'"><svg aria-hidden="true"><use href="#gi-'+gIcon(c)+'"/></svg></'+tag+'>'; }
  var GPAL=["#3CC7B4","#F39B3A","#7C9BF2","#5FC3E4","#B48CF2","#F27C9B","#D9B13F","#3BC48C","#E58C6A","#B7C2CC","#8E99AB","#FF6B78","#A3D96C","#6CB4D9","#D96CC4","#C4A484"];
  var GDEF=[
    {k:"super",n:"Supermercado",c:"#3CC7B4"},{k:"rest",n:"Restaurantes y bares",c:"#F39B3A"},{k:"trans",n:"Movilidad",c:"#7C9BF2"},
    {k:"viajes",n:"Viajes",c:"#5FC3E4"},{k:"compras",n:"Compras",c:"#B48CF2"},{k:"subs",n:"Suscripciones",c:"#F27C9B"},
    {k:"hogar",n:"Hogar y facturas",c:"#D9B13F"},{k:"salud",n:"Salud y cuidado",c:"#3BC48C"},{k:"ocio",n:"Ocio",c:"#E58C6A"},
    {k:"efectivo",n:"Efectivo",c:"#B7C2CC"},{k:"transf",n:"Transferencias",c:"#8E99AB"},{k:"comis",n:"Comisiones",c:"#FF6B78"}];
  var GSIN={k:"sin",n:"Sin clasificar",c:"#8E99AB"}, GEXCL={k:"excl",n:"No cuenta como gasto",c:"#6C7A8A"};
  var GRULES=[
    ["super",/mercadona|carrefour|lidl|aldi|\bdia\b|eroski|alcampo|consum|bonpreu|caprabo|hipercor|ahorramas|gadis|froiz|\bspar\b|condis|coviran|masymas|family cash|supermercado|supercor|bm supermercados|simply|el arbol|hiber|mas y mas|fruteria|carniceria|panaderia|horno|charcuteria|pescaderia|mercado/i],
    ["rest",/restaurante|\bbar\b|cafe|cafeteria|burger|mcdonald|kfc|telepizza|domino|five guys|goiko|starbucks|\btgb\b|montaditos|vips|ginos|foster|taberna|cerveceria|pizzeria|pizza|sushi|kebab|glovo|just ?eat|uber ?eats|deliveroo|tapas|asador|bodega|churreria|heladeria|llaollao|rodilla|pans ?&|granier|udon|wok|tagliatella|meson|terraza|braseria|bocateria/i],
    ["viajes",/ryanair|vueling|iberia|easyjet|air europa|airbnb|booking|hotel|hostal|expedia|edreams|aena|lufthansa|transavia|volotea|binter|trainline/i],
    ["trans",/\buber\b|cabify|\bbolt\b|free ?now|renfe|metro|\bemt\b|\btmb\b|alsa|blablacar|repsol|cepsa|moeve|\bbp\b|galp|shell|petronor|ballenoil|plenoil|petroprix|\bavia\b|gas ?express|gasolinera|estacion de servicio|\be ?s\b|carburante|parking|aparcamiento|autopista|peaje|iryo|ouigo|bicimad|bicing|lime|taxi|via-?t|empark|telpark|saba|itv|taller|neumatic/i],
    ["subs",/netflix|spotify|hbo|\bmax\b|disney|prime video|amazon prime|apple\.com|icloud|youtube|chatgpt|openai|anthropic|claude|dazn|playstation|xbox|nintendo|patreon|adobe|microsoft|filmin|audible|kindle|duolingo|notion|dropbox|canva|github/i],
    ["hogar",/iberdrola|endesa|naturgy|holaluz|totalenergies|octopus|vodafone|orange|movistar|telefonica|\bdigi\b|simyo|pepephone|\bo2\b|jazztel|masmovil|lowi|yoigo|canal de isabel|aqualia|agbar|alquiler|comunidad de|seguro|mapfre|mutua|linea directa|allianz|axa|ikea|leroy merlin|bricomart|bauhaus|ferreteria/i],
    ["salud",/farmacia|dentista|dental|clinica|hospital|optica|gym|gimnasio|basic.?fit|mcfit|anytime|altafit|go fit|\bdir\b|peluqueria|barberia|fisio|sanitas|adeslas|druni|primor|sephora|douglas/i],
    ["ocio",/cine|cinesa|yelmo|kinepolis|teatro|ticketmaster|entradas|concierto|steam|epic games|bolera|museo|parque|escape|padel|fever|eventbrite|atrapalo|loteria|apuestas|bet365|codere/i],
    ["compras",/amazon|amzn|aliexpress|shein|zara|primark|mango|h&m|\bh ?& ?m\b|decathlon|corte ingles|mediamarkt|fnac|pccomponentes|temu|wallapop|sprinter|pull ?& ?bear|bershka|stradivarius|massimo|uniqlo|nike|adidas|foot locker|jd sports|tiger|action|miniso|apple store|xiaomi|vinted|etsy|ebay|casa del libro/i]
  ];
  function gCats(){ if(!state.gCats.length) state.gCats=GDEF.map(function(c){return {k:c.k,n:c.n,c:c.c,i:GDEFI[c.k]}}); return state.gCats; }
  function gcat(k){ if(k==="excl") return GEXCL; var c=gCats().filter(function(x){return x.k===k})[0]; return c||GSIN; }
  function gHas(k){ return k==="excl"||gCats().some(function(x){return x.k===k}); }
  // con años de gastos, estas se piden miles de veces por pantalla con los mismos textos: se recuerda el resultado
  function memo(fn){ var m=new Map(); return function(x){ var k=String(x||""), v=m.get(k); if(v===undefined){ if(m.size>8000) m.clear(); v=fn(k); m.set(k,v); } return v; }; }
  var gNorm=memo(function(s){ return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9&]+/g," ").replace(/\s+/g," ").trim(); });
  var GENERIC=["restaurante","rest","bar","cafe","cafeteria","vending","tienda","supermercado","super","farmacia","gasolinera","estacion","es","e","s","parking","hotel","the","la","el","los","las","del","de","y","pago","compra","card","payment","pos","tpv","www","com","sl","sa","shop","store","online","paypal","sumup","zettle","sq","sp","ccv","google","apple","mercado","bazar","kiosko"];
  // clave del comercio (o de la persona, en transferencias y Bizum) con la que se recuerda la categoría
  var gKey=memo(function(desc){
    var s=gNorm(desc).replace(/\b\d+\b/g," ").replace(/\s+/g," ").trim();
    var m=s.match(/^(?:bizum payment to|bizum payment from|bizum to|bizum a|bizum para|bizum de|bizum|transfer to|transfer from|transferencia a|transferencia para|transferencia de|transferencia|transfer|pago a|payment to|to|para)\s+(.+)$/);
    if(m) return "@"+m[1].split(" ").slice(0,3).join(" ");
    var w=s.split(" ").filter(Boolean), out=[];
    for(var i=0;i<w.length&&out.length<3;i++){ out.push(w[i]); if(GENERIC.indexOf(w[i])<0&&w[i].length>=3) break; }
    return out.join(" ");
  });
  function gName(key){ for(var i=0;i<state.gastos.length;i++){ if(gKey(state.gastos[i].desc)===key) return gLimpio(state.gastos[i].desc); } return key.replace(/^@/,""); }
  function ruleFor(desc,key){
    var r=state.gRules[key]; if(r&&gHas(r.c)) return r.c;
    var s=gNorm(desc); for(var k in state.gRules){ if(k.charAt(0)!=="@"&&s.indexOf(k+" ")===0&&gHas(state.gRules[k].c)) return state.gRules[k].c; }
    return null;
  }
  var gHits=memo(function(n){ return GRULES.filter(function(r){ return r[1].test(n); }).map(function(r){ return r[0]; }); });
  function gSuggest(desc,type){   // sugerencia por el nombre (sin reglas tuyas)
    var t=String(type||"").toUpperCase(), d=String(desc||"");
    if((/ATM|CAJERO/.test(t)||/^(atm|cash withdrawal|retirada)/i.test(d))&&gHas("efectivo")) return "efectivo";
    if(/FEE|COMISI/.test(t)&&gHas("comis")) return "comis";
    var n=gNorm(d);
    for(var i=0, hs=gHits(n);i<hs.length;i++) if(gHas(hs[i])) return hs[i];
    if((/TRANSFER|TRANSFERENCIA/.test(t)||gKey(d).charAt(0)==="@")&&gHas("transf")) return "transf";
    return "sin";
  }
  function gClassify(desc,type){ return ruleFor(desc,gKey(desc))||gSuggest(desc,type); }
  /* Movimientos de la cuenta que son inversión, no gasto: los redondeos y compras de cripto (Revolut Digital Assets) van a
     bitcoin solos; cualquier otro se puede marcar en su ficha («Es una inversión»), para ese movimiento (g.inv) o para el
     comercio (state.gInvR[clave]). «no» lo desactiva. No cuentan como gasto: suman en «Inversión» (gFlows). */
  var INV_AUTO=/revolut digital assets|digital assets europe/i;
  function cleanGInvR(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var v=o[k]; if(k.length<=60&&(v==="no"||FCL[v])) out[k]=v; }); return out; }
  /* día de un gasto: «d» es el que cuenta; si lo cambias, «d0» guarda el del extracto (el id no cambia, así que volver a importar no lo duplica).
     state.gNext[clave]: lo de ese comercio de los 3 últimos días del mes cuenta el día 1 del mes siguiente (dr marca los que movió la regla). */
  function cleanGNext(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ if(k.length<=60&&o[k]) out[k]=1; }); return out; }
  function cleanGFixR(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ if(k.length<=60&&(o[k]==="no"||+o[k]>0&&isFinite(o[k]))) out[k]=o[k]==="no"?"no":+o[k]; }); return out; }
  function lateDay(d){ var p=d.split("-"), n=new Date(+p[0],+p[1],0).getDate(); return +p[2]>=n-2; }
  function nextFirst(d){ return addMonths(d.slice(0,7),1)+"-01"; }
  function gNextApply(k){ state.gastos.forEach(function(x){ if(!x.d0&&gKey(x.desc)===k&&x.k!=="in"&&!gManual(x)&&lateDay(x.d)){ x.d0=x.d; x.d=nextFirst(x.d); x.dr=1; } }); }
  function gNextUndo(k){ state.gastos.forEach(function(x){ if(x.dr&&gKey(x.desc)===k){ x.d=x.d0; delete x.d0; delete x.dr; } }); }
  function gInv(g){ if(g.inv==="no") return null; if(g.inv&&FCL[g.inv]) return g.inv;
    var r=state.gInvR[gKey(g.desc)]; if(r==="no") return null; if(r) return r; return INV_AUTO.test(g.desc)?"btc":null; }
  function gInvAmt(g){ return g.k==="out"?g.amt:-g.amt; }   // + metes (sale de la cuenta), − sacas (vuelve); en «excl» e «in» el importe va con su signo
  function gFlows(m){   // del mes «2026-11» (o del año «2026»): un apunte por comercio, destino y sentido (metido o sacado), con todos sus movimientos
    var by={}, deMet=metPagos();
    state.gastos.forEach(function(g){ if(g.d.slice(0,m.length)!==m) return; var c=gInv(g); if(!c||deMet[g.id]) return;   // el pago de una moneda ya cuenta con la moneda
      var v=conv(gInvAmt(g),g.ccy==="USD"?"USD":"EUR")||0; if(Math.abs(v)<0.005) return; var k=gKey(g.desc)+"|"+c+(v<0?"-":"+");
      var x=by[k]=by[k]||{d:g.d,c:c,v:0,n:"",src:"cuenta",gs:[]}; x.v+=v; if(g.d>x.d) x.d=g.d; x.gs.push(g); });
    return Object.keys(by).map(function(k){ var x=by[k], auto=INV_AUTO.test(x.gs[0].desc);
      x.n=auto?(x.v<0?"De vuelta en tu cuenta":x.c==="btc"?"Redondeos y compras":"Compras"):gDesc(x.gs[0]); return x; });
  }
  function gCat(g){ if(g.cat&&gHas(g.cat)) return g.cat; if(g.k==="excl"&&!state.gRules[gKey(g.desc)]) return "excl"; return gClassify(g.desc,g.t); }
  function gSrc(g){ if(g.cat&&gHas(g.cat)) return "manual"; if(g.k==="excl") return "auto"; return ruleFor(g.desc,gKey(g.desc))?"rule":"auto"; }
  var OWN=/pocket|hucha|savings|ahorro|vault|caja fuerte|exchanged|cambiad[oa]|cambio a|cambio de|investment|inversi|trading|stocks|acciones|crypto|cripto|flexible|fondos|metals|metales/i;
  var HDR_G={type:/^(type|tipo)$/i, product:/^(product|producto)$/i, started:/^(started date|fecha de inicio)$/i, completed:/^(completed date|fecha de finalizaci[oó]n|fecha de completado|fecha)$/i,
    desc:/^(description|descripci[oó]n|concepto)$/i, amt:/^(amount|importe|cantidad)$/i, fee:/^(fee|comisi[oó]n|tarifa)$/i, ccy:/^(currency|divisa|moneda)$/i, st:/^(state|estado)$/i};
  function parseCuenta(rows){
    var hi=-1, col={};
    for(var i=0;i<Math.min(rows.length,30);i++){ var c={}; rows[i].forEach(function(h,j){ h=String(h||"").trim(); Object.keys(HDR_G).forEach(function(k){ if(c[k]==null&&HDR_G[k].test(h)) c[k]=j; }); });
      if(c.desc!=null&&c.amt!=null&&(c.started!=null||c.completed!=null)){ hi=i; col=c; break; } }
    if(hi<0){
      throw {msg:"No es el extracto de tu cuenta de Revolut."};
    }
    var out=[], skipped=0;
    rows.slice(hi+1).forEach(function(r){
      var st=col.st!=null?String(r[col.st]||"").toUpperCase():"COMPLETED";
      if(/REVERT|DECLIN|FAIL|CANCEL|RECHAZ|REVERTID|FALLID/.test(st)){ skipped++; return; }
      var prod=col.product!=null?String(r[col.product]||""):"", type=col.type!=null?String(r[col.type]||""):"";
      // de las huchas («Savings») solo cuentan los pagos con tarjeta y sus devoluciones: el resto son traspasos entre tus cuentas
      if(/saving|ahorro|deposit|pocket|hucha|vault/i.test(prod)&&!/card|tarjeta|refund|reembolso|devoluci/i.test(type)){ skipped++; return; }
      var raw=r[col.started!=null?col.started:col.completed], d=parseDate(raw), desc=String(r[col.desc]||"").trim().slice(0,80), amt=parseAmt(r[col.amt]), fee=col.fee!=null?parseAmt(r[col.fee])||0:0;
      if(!d||!desc||amt==null||amt===0&&!fee){ skipped++; return; }
      var ccy=col.ccy!=null&&/^[A-Z]{3}$/.test(String(r[col.ccy]).trim())?String(r[col.ccy]).trim():"EUR";
      var id=(typeof raw==="number"?String(raw):String(raw||d))+"|"+desc+"|"+amt;
      var k;
      if(/EXCHANGE|CAMBIO/i.test(type)||OWN.test(desc)) k="excl";
      else if(amt>0&&/REFUND|REEMBOLSO|DEVOLUCI/i.test(type)) k="ref";
      else if(amt>0) k="in";
      else k="out";
      out.push({id:id,d:d,desc:desc,amt:Math.round((k==="out"?-amt+Math.abs(fee):k==="ref"?-amt:amt)*100)/100,ccy:ccy,t:type.slice(0,20),k:k});
    });
    return {rows:out,skipped:skipped};
  }
  function cleanGastos(list){ return (Array.isArray(list)?list:[]).filter(function(g){return g&&isDay(g.d)&&typeof g.desc==="string"&&isFinite(g.amt)&&/^(out|ref|in|excl)$/.test(g.k)})
    .map(function(g){ var o={id:String(g.id||uid()).slice(0,140),d:g.d,desc:g.desc.slice(0,80),amt:+g.amt,ccy:/^[A-Z]{3}$/.test(g.ccy)?g.ccy:"EUR",t:str(g.t,20),k:g.k};
      if(typeof g.cat==="string"&&/^[a-z0-9_]{1,24}$/.test(g.cat)&&g.cat!=="otros"&&g.cat!=="sin") o.cat=g.cat;
      if(typeof g.n==="string"&&g.n.trim()) o.n=g.n.trim().slice(0,60);                       // nombre que le has puesto tú
      if(typeof g.nt==="string"&&g.nt.trim()) o.nt=g.nt.trim().slice(0,200);
      if(isDay(g.d0)&&g.d0!==g.d){ o.d0=g.d0; if(g.dr) o.dr=1; }                             // día del extracto, si lo has cambiado (dr: lo cambió la regla de gNext)
      if(g.inv==="no"||FCL[g.inv]) o.inv=g.inv;                                                 // inversión (destino) o «no» si no lo es                   // descripción: qué es (tóner, filtro de aceite…)
      if(g.k==="out"&&g.my!=null&&isFinite(g.my)&&+g.my>=0) o.my=Math.round(+g.my*100)/100;    // tu parte, si pagaste también por otros
      if(g.t==="NOTIF"){ if(isFinite(g.at)&&+g.at>0) o.at=+g.at; if(typeof g.raw==="string") o.raw=g.raw.slice(0,200); }   // apuntado por un aviso de Revolut
      if(Array.isArray(g.tk)){ var tk=g.tk.filter(function(id,i,a){ return typeof id==="string"&&/^[a-z0-9]{6,30}$/.test(id)&&a.indexOf(id)===i; }).slice(0,10); if(tk.length) o.tk=tk; }   // fotos de tickets
      return o; }); }
  // presupuesto mensual por categoría, en euros
  function cleanGBud(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var v=+o[k]; if(/^[a-z0-9_]{1,24}$/.test(k)&&isFinite(v)&&v>0) out[k]=Math.round(v*100)/100; }); return out; }
  // límite de gasto del mes: el general (gLim) o el de ese mes (gLimM), en euros. 0 en gLimM = sin límite ese mes.
  function cleanGLimM(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var v=+o[k]; if(isYM(k)&&isFinite(v)&&v>=0) out[k]=Math.round(v*100)/100; }); return out; }
  function gLimFor(m){ var v=state.gLimM[m]!=null?state.gLimM[m]:state.gLim; return v>0?conv(v,"EUR"):null; }
  // «Transfer to Ana Pérez» → «Ana Pérez»; «MERCADONA 1234 MADRID» → «Mercadona 1234 Madrid»
  var gLimpio=memo(function(s){ var t=s.replace(/^(?:bizum payment (?:to|from)|bizum (?:to|from|a|de)|transfer (?:to|from)|transferencia (?:a|de|para)|payment (?:to|from)|pago a|to)\s+(?=\S)/i,"").trim()||s;
    return t.length>4&&t===t.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]{4}/.test(t)?t.toLowerCase().replace(/(^|[\s.\-\/&*])([a-záéíóúñü])/g,function(m,a,b){ return a+b.toUpperCase(); }):t; });
  function gDesc(g){ return g.n||(g.t==="MANUAL"?g.desc:gLimpio(g.desc)); }            // nombre que se enseña (el del extracto se guarda tal cual para reconocer el comercio)
  function gManual(g){ return g.t==="MANUAL"; }       // apuntado a mano (efectivo, otra tarjeta…)
  function gBudOf(c){ var b=state.gBud[c]; return b>0&&gHas(c)?conv(b,"EUR"):null; }
  function cleanGCats(list){ var seen={}; return (Array.isArray(list)?list:[]).filter(function(c){ return c&&/^[a-z0-9_]{1,24}$/.test(c.k)&&c.k!=="sin"&&c.k!=="excl"&&typeof c.n==="string"&&c.n.trim()&&!seen[c.k]&&(seen[c.k]=1); })
    .map(function(c){ var o={k:c.k,n:c.n.trim().slice(0,28),c:/^#[0-9A-Fa-f]{6}$/.test(c.c)?c.c:GPAL[0]}; if(typeof c.i==="string"&&GICON[c.i]) o.i=c.i; return o; }); }
  function cleanGRules(o){ var out={}; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ var v=o[k], c=typeof v==="string"?v:v&&v.c;
    if(/^(transfer|transferencia|bizum|to|para|pago|payment)( |$)/.test(k)) return;   // reglas antiguas demasiado generales (todas las transferencias juntas)
    if(typeof k==="string"&&k.length<=48&&typeof c==="string"&&/^[a-z0-9_]{1,24}$/.test(c)&&c!=="otros"&&c!=="sin") out[k]={c:c}; }); return out; }
  function gVal(g){ var a=g.k==="out"&&g.my!=null?g.my:g.amt; return conv(g.k==="excl"?-a:a,g.ccy==="USD"?"USD":"EUR")||0; }   // en los movimientos excluidos se guardó el importe tal cual (negativo = salida)
  function gPending(){   // gastos sin clasificar, agrupados por comercio o persona
    var by={};
    state.gastos.forEach(function(g){ if(g.k==="in"||g.k==="excl"||gInv(g)||gCat(g)!=="sin") return; var k=gKey(g.desc)||g.desc;
      var o=by[k]||(by[k]={k:k,n:g.desc,list:[],v:0,last:""}); o.list.push(g); o.v+=gVal(g); if(g.d>o.last) o.last=g.d; });
    return Object.keys(by).map(function(k){return by[k]}).sort(function(a,z){return z.v-a.v});
  }

  /* selector de categoría (con «+ Nueva categoría») */
  function pickerHTML(sel){
    return '<div class="gpick" role="radiogroup" aria-label="Categoría">'+gCats().map(function(x){
        return '<button type="button" role="radio" data-c="'+x.k+'" aria-checked="'+(x.k===sel)+'">'+gChip(x,"sm")+'<span>'+esc(x.n)+'</span></button>'; }).join("")+
      '<button type="button" class="gnew" data-new>+ Nueva</button></div>'+
      '<div class="inline gnewrow" hidden><div class="field"><input type="text" maxlength="28" placeholder="Nombre, por ejemplo Cerveza" aria-label="Nombre de la nueva categoría"></div><button type="button" class="btn primary" data-create>Crear</button></div><p class="err gnewerr" hidden></p>';
  }
  function newCat(name){
    name=String(name||"").trim().replace(/\s+/g," ").slice(0,28);
    if(!name) return {err:"Escribe un nombre para la categoría."};
    var dup=gCats().filter(function(c){return c.n.toLowerCase()===name.toLowerCase()})[0]; if(dup) return {c:dup};
    var used={}; gCats().forEach(function(c){used[c.c]=1}); var col=GPAL.filter(function(p){return !used[p]})[0]||GPAL[gCats().length%GPAL.length];
    var c={k:"u"+Date.now().toString(36).slice(-6)+Math.random().toString(36).slice(2,4),n:name,c:col}; c.i=gIcon(c); state.gCats.push(c); save(); return {c:c};
  }
  function wirePicker(root,onPick){
    root.querySelectorAll(".gpick [data-c]").forEach(function(b){ b.addEventListener("click",function(){
      root.querySelectorAll(".gpick [data-c]").forEach(function(x){x.setAttribute("aria-checked",String(x===b))}); onPick(b.dataset.c); }); });
    var row=root.querySelector(".gnewrow"), inp=row.querySelector("input"), err=root.querySelector(".gnewerr");
    root.querySelector("[data-new]").addEventListener("click",function(){ row.hidden=false; inp.focus(); });
    function create(){ var r=newCat(inp.value); if(r.err){ err.textContent=r.err; err.hidden=false; return; } err.hidden=true; onPick(r.c.k,true); }
    root.querySelector("[data-create]").addEventListener("click",create);
    inp.addEventListener("keydown",function(ev){ if(ev.key==="Enter"){ ev.preventDefault(); create(); } });
    wireReorder(root.querySelector(".gpick"),{onOrder:function(order){
      var cats=gCats(), moved=order.some(function(k,i){return !cats[i]||cats[i].k!==k});
      if(moved){ state.gCats=order.map(function(k){return cats.filter(function(c){return c.k===k})[0]}).filter(Boolean)
        .concat(cats.filter(function(c){return order.indexOf(c.k)<0})); save(); } }});
  }
  /* mantener pulsado un elemento y arrastrarlo para cambiar su orden (se guarda al soltar).
     Sirve para las categorías de gastos y para los activos de la cartera. Si el dedo llega al borde de la pantalla, la lista se desplaza sola. */
  function wireReorder(grid,o){
    if(!grid||grid.dataset.reorder) return; grid.dataset.reorder="1"; o=o||{};
    var SEL=o.sel||"[data-c]", KEY=o.key||function(el){return el.dataset.c};
    var SLOP=10, timer=null, start=null, drag=null, justDragged=false, raf=0;
    function items(){ return [].slice.call(grid.querySelectorAll(SEL)); }
    function itemOf(t){ var el=t; while(el&&el!==grid){ if(el.parentNode&&items().indexOf(el)>-1) return el; el=el.parentNode; } return null; }
    function cancelHold(){ clearTimeout(timer); timer=null; if(start&&start.b) start.b.classList.remove("holding"); start=null; }
    grid.addEventListener("pointerdown",function(ev){
      var b=itemOf(ev.target); if(!b||drag||(ev.pointerType==="mouse"&&ev.button!==0)) return;
      if(ev.target.closest&&ev.target.closest(".panel")) return;   // dentro del panel desplegado no se arrastra
      if(o.handle&&!o.handle(ev.target,b)) return;                 // solo desde el asa (p. ej. la cabecera de la tarjeta)
      start={x:ev.clientX,y:ev.clientY,b:b};
      b.classList.add("holding");   // se encoge un poco mientras esperas: señal de que va a poder moverse
      timer=setTimeout(function(){ begin(start.b,start.x,start.y); },o.hold?o.hold(ev.target):380);
    });
    grid.addEventListener("pointermove",function(ev){ if(start&&!drag&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>SLOP) cancelHold(); });
    grid.addEventListener("pointercancel",function(){ if(!drag) cancelHold(); });
    grid.addEventListener("pointerup",function(){ if(!drag) cancelHold(); });
    grid.addEventListener("contextmenu",function(ev){ if(itemOf(ev.target)) ev.preventDefault(); });
    // mientras se arrastra, el dedo mueve el elemento y no la página
    grid.addEventListener("touchmove",function(ev){ if(drag) ev.preventDefault(); },{passive:false});
    grid.addEventListener("click",function(ev){ if(justDragged){ ev.stopPropagation(); ev.preventDefault(); justDragged=false; } },true);
    function scroller(){ for(var el=grid.parentNode;el&&el.nodeType===1;el=el.parentNode){ var oy=getComputedStyle(el).overflowY;
        if((oy==="auto"||oy==="scroll")&&el.scrollHeight>el.clientHeight) return el; } return null; }
    function begin(b,x,y){
      timer=null; b.classList.remove("holding"); if(o.onStart) o.onStart(b,y);
      var r=b.getBoundingClientRect(), dy=y-r.top; if(dy<0||dy>r.height) dy=r.height/2;
      drag={b:b,dx:x-r.left,dy:dy,x:x,y:y,sc:scroller()};
      b.classList.add("dragging"); grid.classList.add("reordering"); document.body.classList.add("drag-now");
      try{ var sl=window.getSelection(); if(sl) sl.removeAllRanges(); }catch(e){}
      try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){}
      document.addEventListener("pointermove",move); document.addEventListener("pointerup",end); document.addEventListener("pointercancel",end);
      measure(); place(); raf=requestAnimationFrame(edge);
    }
    function measure(){   // dónde está el elemento sin desplazar (en coordenadas de la página); solo cuando cambia el orden
      var b=drag.b; b.style.transform=""; var r=b.getBoundingClientRect(); drag.bx=r.left+window.scrollX; drag.by=r.top+window.scrollY; }
    function place(){   // deja el elemento bajo el dedo, sin volver a medir
      drag.b.style.transform="translate3d("+(o.y?0:drag.x-drag.dx-(drag.bx-window.scrollX))+"px,"+(drag.y-drag.dy-(drag.by-window.scrollY))+"px,0)"+(o.y?"":" scale(1.03)");
    }
    function edge(){   // desplazamiento automático cerca de los bordes
      if(!drag) return;
      if(drag.dirty){ drag.dirty=false; reorder(); place(); }      // lo del dedo, una vez por fotograma
      if(!drag.moved){ raf=requestAnimationFrame(edge); return; }   // no desplazar hasta que el dedo empiece a moverse
      var sc=drag.sc, top=sc?sc.getBoundingClientRect().top:0, bot=sc?sc.getBoundingClientRect().bottom:window.innerHeight-90, sp=0;
      if(drag.y<top+70) sp=-Math.min(14,(top+70-drag.y)/4+3); else if(drag.y>bot-70) sp=Math.min(14,(drag.y-(bot-70))/4+3);
      if(sp){ if(sc){ sc.scrollTop+=sp; measure(); } else window.scrollBy(0,sp); reorder(); place(); }
      raf=requestAnimationFrame(edge);
    }
    function move(ev){ if(!drag) return; drag.x=ev.clientX; drag.y=ev.clientY; drag.dirty=true;
      if(!drag.moved&&Math.hypot(drag.x-start.x,drag.y-start.y)>SLOP) drag.moved=true; }
    function reorder(){
      // elemento bajo el dedo según su sitio en la lista (no según dónde se ve a mitad de animación)
      var g=grid.getBoundingClientRect(), px=drag.x-g.left-grid.clientLeft, py=drag.y-g.top-grid.clientTop, list=items();
      if(o.y) px=grid.clientWidth/2;
      var t=list.filter(function(el){ return el!==drag.b&&px>=el.offsetLeft&&px<el.offsetLeft+el.offsetWidth&&py>=el.offsetTop&&py<el.offsetTop+el.offsetHeight; })[0];
      if(!t) return;
      var before=list.map(function(el){return el.getBoundingClientRect()});
      var from=list.indexOf(drag.b), to=list.indexOf(t);
      grid.insertBefore(drag.b,from<to?t.nextSibling:t); measure();
      list.forEach(function(el,i){ if(el===drag.b) return;   // los demás se deslizan a su nuevo sitio
        el.style.transition="none"; el.style.transform="";
        var a=el.getBoundingClientRect(), dx=before[i].left-a.left, dy=before[i].top-a.top; if(!dx&&!dy) return;
        el.style.transform="translate("+dx+"px,"+dy+"px)"; el.getBoundingClientRect();
        el.style.transition="transform .18s ease"; el.style.transform=""; });
    }
    function end(){
      document.removeEventListener("pointermove",move); document.removeEventListener("pointerup",end); document.removeEventListener("pointercancel",end);
      cancelAnimationFrame(raf);
      if(!drag) return; var b=drag.b; drag=null; start=null;
      b.classList.remove("dragging"); grid.classList.remove("reordering"); document.body.classList.remove("drag-now"); b.style.transform="";
      justDragged=true; setTimeout(function(){ justDragged=false; },350);
      if(o.onOrder) o.onOrder(items().map(KEY),b);
    }
  }

  /* Da igual por dónde se elija: el de acciones (columna «Ticker») va a inversiones y el de la cuenta, a gastos. */
  function abreExtracto(file,otro){
    return readFileRows(file).then(function(rows){
      var tiene=function(re){ return rows.slice(0,30).some(function(r){ return r.some(function(h){ return re.test(String(h).trim()); }); }); };
      if(tiene(/^(ticker|s[ií]mbolo|symbol)$/i)) importRevolut(file);
      else if(tiene(HDR_G.desc)&&tiene(HDR_G.amt)){ if(state.tab!=="gastos") showTab("gastos"); importCuenta(file); }
      else otro(file);
    }).catch(function(){ otro(file); });
  }
  function importCuenta(file){
    readFileRows(file).then(function(rows){
      var r=parseCuenta(rows); if(!r.rows.length) throw {msg:"El archivo no tiene movimientos."};
      var have={}; state.gastos.forEach(function(g){ have[g.id]=g; });
      var nuevos=r.rows.filter(function(g){return !have[g.id]}), spend=nuevos.filter(function(g){return g.k==="out"||g.k==="ref"});
      var from=r.rows.reduce(function(a,g){return g.d<a?g.d:a},"9999"), to=r.rows.reduce(function(a,g){return g.d>a?g.d:a},"0000");
      var byC={}, nSin=0; spend.forEach(function(g){ var c=gClassify(g.desc,g.t); byC[c]=(byC[c]||0)+gVal(g); if(c==="sin") nSin++; });
      var tot=0; Object.keys(byC).forEach(function(c){tot+=byC[c]});
      var pairs=matchAvisos(nuevos).length;
      var ya=r.rows.length-nuevos.length, notas=[];
      if(nuevos.length&&ya) notas.push(pl(ya,"movimiento ya estaba.","movimientos ya estaban."));
      if(pairs) notas.push(pl(pairs,"ya estaba apuntado por un aviso de Revolut","ya estaban apuntados por avisos de Revolut")+": no se duplica.");
      if(nSin) notas.push(pl(nSin,"gasto queda","gastos quedan")+" sin clasificar: ahora los vemos uno a uno.");
      if(nuevos.length>spend.length) notas.push("Ingresos, cambios de divisa y traspasos a huchas no cuentan como gasto.");
      var body='<p class="lead">'+(nuevos.length?pl(nuevos.length,"movimiento nuevo","movimientos nuevos")+", ":"Todo lo de este archivo ya estaba importado, ")+esc(deA(from,to))+'.</p>'+
        (notas.length?'<p class="muted">'+esc(notas.join(" "))+'</p>':'')+
        (spend.length?'<h3 class="sh3"><span>Gastos nuevos</span><span>'+esc(money(tot,2))+'</span></h3><ul class="flist">'+
          Object.keys(byC).sort(function(a,z){return (a==="sin")-(z==="sin")||byC[z]-byC[a]}).map(function(c){ var x=gcat(c); return '<li><div class="frow">'+gChip(x)+'<span class="info"><span class="n">'+esc(x.n)+'</span></span><span class="a">'+esc(money(byC[c],2))+'</span></div></li>'; }).join("")+'</ul>':'');
      openSheet({title:"Importar gastos",body:body,saveLabel:nuevos.length?"Añadir":"Cerrar",onSave:function(){
        if(!nuevos.length) return;
        nuevos.forEach(function(g){ if(g.k!=="in"&&state.gNext[gKey(g.desc)]&&lateDay(g.d)){ g.d0=g.d; g.d=nextFirst(g.d); g.dr=1; } });
        mergeAvisos(nuevos);
        state.gastos=state.gastos.concat(nuevos).sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:0});
        state.gImp={at:Date.now(),file:file.name.slice(0,80),from:from,to:to,n:nuevos.length};
        gMonth=to.slice(0,7); save();
        if(gPending().length) setTimeout(openWizard,260);
      }});
    }).catch(function(e){ openSheet({title:"No se pudo importar",body:'<p class="lead">'+esc(e&&e.msg||"No se pudo leer el archivo. Descarga el extracto otra vez en formato Excel o CSV.")+'</p>'}); });
  }
  $("gasFile").addEventListener("change",function(){ var f=this.files&&this.files[0]; this.value=""; if(f) abreExtracto(f,importCuenta); });

  /* asistente: clasificar lo pendiente, un comercio cada vez (un toque = recordado para siempre) */
  function openWizard(){
    var groups=gPending(), i=0, done=0;
    if(!groups.length) return;
    openSheet({title:"Clasificar gastos",body:'<div id="wz"></div>'});
    function next(){ i++; draw(); }
    function assign(c){ var g=groups[i];
      if(g.k){ state.gRules[g.k]={c:c}; g.list.forEach(function(x){ delete x.cat; }); } else g.list.forEach(function(x){ x.cat=c; });
      done++; save(); render(); next(); }
    function draw(){
      var box=$("wz"); if(!box) return;
      if(i>=groups.length){ var left=gPending().length;
        box.innerHTML='<p class="verdict">'+(left?"Quedan "+pl(left,"comercio","comercios")+" sin clasificar":"Todo clasificado")+'</p><p class="muted">'+(done?"La próxima vez irán solos a su categoría. ":"")+'Para cambiar un gasto, tócalo en la lista.</p>';
        return; }
      var g=groups[i], person=g.k.charAt(0)==="@";
      box.innerHTML='<p class="muted">'+(i+1)+' de '+groups.length+'</p>'+
        '<p class="wzname"></p><p class="muted">'+(g.list.length===1?esc(money(g.v,2))+', el ':g.list.length+' gastos, '+esc(money(g.v,2))+' en total. El último, el ')+esc(dLabel(g.last))+'.</p>'+
        pickerHTML(null)+
        '<p class="muted">Se recuerda para '+(person?"esta persona":"este comercio")+'.</p>'+
        '<div class="actions"><button type="button" class="btn" data-skip>Saltar</button><button type="button" class="btn" data-excl>No es un gasto</button></div>';
      box.querySelector(".wzname").textContent=g.n;
      wirePicker(box,function(c){ assign(c); });
      box.querySelector("[data-skip]").addEventListener("click",next);
      box.querySelector("[data-excl]").addEventListener("click",function(){ assign("excl"); });
    }
    draw();
  }

  /* gestionar categorías y comercios recordados */
  function openCatManager(){
    var wc=gCats().map(function(c){return {k:c.k,n:c.n,c:c.c,i:gIcon(c)}}), del={}, rules=JSON.parse(JSON.stringify(state.gRules)), openI=-1;
    var f=openSheet({title:"Categorías de gastos",body:'<div id="gm"></div>',saveLabel:"Guardar",onSave:function(){
      var names={};
      for(var i=0;i<wc.length;i++){ var n=(wc[i].n||"").trim(); if(del[wc[i].k]) continue; if(!n) return "Cada categoría necesita un nombre."; if(names[n.toLowerCase()]) return "Hay dos categorías llamadas «"+n+"». Cambia una."; names[n.toLowerCase()]=1; wc[i].n=n.slice(0,28); }
      var keep=wc.filter(function(c){return !del[c.k]}); if(!keep.length) return "Deja al menos una categoría.";
      state.gCats=keep;
      Object.keys(rules).forEach(function(k){ if(del[rules[k].c]) delete rules[k]; }); state.gRules=rules;
      state.gastos.forEach(function(g){ if(g.cat&&del[g.cat]) delete g.cat; });
      save();
    }});
    function draw(){
      var box=$("gm"), count={};
      state.gastos.forEach(function(g){ if(g.k!=="in"){ var c=gCat(g); count[c]=(count[c]||0)+1; } });
      var rk=Object.keys(rules).sort(function(a,z){return gName(a).localeCompare(gName(z))});
      box.innerHTML='<p class="muted">Toca el icono para cambiar dibujo y color. Al borrar una categoría, sus gastos quedan sin clasificar.</p><div class="gman">'+wc.map(function(c,i){ if(del[c.k]) return "";
          return '<div class="gm"><button type="button" class="gico lg gsw" data-i="'+i+'" style="--c:'+c.c+'" aria-expanded="'+(openI===i)+'" aria-label="Icono y color de '+esc(c.n)+'"><svg aria-hidden="true"><use href="#gi-'+gIcon(c)+'"/></svg></button><div class="field"><input type="text" maxlength="28" data-i="'+i+'" aria-label="Nombre"></div>'+
            '<span class="gmc">'+(count[c.k]||0)+'</span><button type="button" class="gdel" data-i="'+i+'" aria-label="Borrar '+esc(c.n)+'"><svg aria-hidden="true"><use href="#i-x"/></svg></button>'+
            (openI===i?'<div class="gmp"><div class="gicons" role="group" aria-label="Icono">'+GICONS.map(function(x){ return '<button type="button" data-ic="'+x[0]+'" aria-pressed="'+(gIcon(c)===x[0])+'" aria-label="'+esc(x[1])+'" title="'+esc(x[1])+'"><svg aria-hidden="true"><use href="#gi-'+x[0]+'"/></svg></button>'; }).join("")+'</div>'+
              '<div class="gcols" role="group" aria-label="Color">'+GPAL.map(function(p){ return '<button type="button" data-col="'+p+'" style="background:'+p+'" aria-pressed="'+(c.c===p)+'" aria-label="Color"></button>'; }).join("")+'</div></div>':'')+'</div>'; }).join("")+'</div>'+
        '<div class="inline"><div class="field"><input type="text" id="gm-new" maxlength="28" placeholder="Nueva categoría"></div><button type="button" class="btn" id="gm-add">Añadir</button></div>'+
        '<div class="sep"></div><h3>Comercios y personas recordados</h3>'+
        (rk.length?'<div class="grules">'+rk.map(function(k){ var c=rules[k].c, x=c==="excl"?GEXCL:(wc.filter(function(y){return y.k===c&&!del[y.k]})[0]||GSIN);
            return '<div class="gr"><span class="n"></span><span class="c">'+gChip(x,"sm")+esc(x.n)+'</span><button type="button" class="tlink" data-forget="'+esc(k)+'">Olvidar</button></div>'; }).join("")+'</div>'
          :'<p class="muted">Aún ninguno. Se recuerdan al clasificar un gasto.</p>');
      box.querySelectorAll(".gm input").forEach(function(inp){ var c=wc[+inp.dataset.i]; inp.value=c.n; inp.addEventListener("input",function(){ c.n=inp.value; }); });
      box.querySelectorAll(".gsw").forEach(function(b){ b.addEventListener("click",function(){ var i=+b.dataset.i; openI=openI===i?-1:i; draw(); }); });
      box.querySelectorAll("[data-ic]").forEach(function(b){ b.addEventListener("click",function(){ wc[openI].i=b.dataset.ic; draw(); }); });
      box.querySelectorAll("[data-col]").forEach(function(b){ b.addEventListener("click",function(){ wc[openI].c=b.dataset.col; draw(); }); });
      box.querySelectorAll(".gdel").forEach(function(b){ b.addEventListener("click",function(){ var c=wc[+b.dataset.i], n=count[c.k]||0;
        if(n&&!confirm("¿Borrar «"+c.n+"»? Sus "+n+" gastos quedarán sin clasificar.")) return; del[c.k]=1; draw(); }); });
      var names=box.querySelectorAll(".gr .n"); rk.forEach(function(k,j){ names[j].textContent=gName(k); });
      box.querySelectorAll("[data-forget]").forEach(function(b){ b.addEventListener("click",function(){ delete rules[b.dataset.forget]; draw(); }); });
      function add(){ var inp=$("gm-new"), n=inp.value.trim().slice(0,28); if(!n) return;
        if(wc.some(function(c){return !del[c.k]&&c.n.toLowerCase()===n.toLowerCase()})){ inp.select(); return; }
        var used={}; wc.forEach(function(c){used[c.c]=1});
        var nc={k:"u"+Date.now().toString(36).slice(-6)+Math.random().toString(36).slice(2,4),n:n,c:GPAL.filter(function(p){return !used[p]})[0]||GPAL[wc.length%GPAL.length]}; nc.i=gIcon(nc); wc.push(nc); draw(); }
      $("gm-add").addEventListener("click",add);
      $("gm-new").addEventListener("keydown",function(ev){ if(ev.key==="Enter"){ ev.preventDefault(); add(); } });
    }
    draw();
  }

  var gMonth=ym(), gFilter=null, gOpenCat=null, gOpenAll=false;   // gFilter: solo «excl» (movimientos que no cuentan); gOpenCat: categoría desplegada
  function gMonthData(m,upto){
    var out=0, inn=0, byC={}, byM={}, items=[], ex=[];
    state.gastos.forEach(function(g){ if(g.d.slice(0,7)!==m||(upto&&+g.d.slice(8)>upto)||gInv(g)) return; var c=gCat(g), v=gVal(g);
      if(g.k==="in"){ inn+=v; return; } if(c==="excl"){ ex.push({g:g,c:"excl",v:Math.abs(v)}); return; }
      out+=v; byC[c]=(byC[c]||0)+v; var mk=gKey(g.desc)||g.desc; byM[mk]=byM[mk]||{n:g.desc,n1:gDesc(g),v:0,c:0}; byM[mk].v+=v; byM[mk].c++; items.push({g:g,c:c,v:v}); });
    return {out:out,inn:inn,byC:byC,byM:byM,items:items,ex:ex};
  }
  function renderGastos(){
    if(state.tab!=="gastos") return;
    Promise.resolve().then(foldAll);   // al repintar, las tarjetas recuperan su flecha y su estado
    var cur=ym(), ml=ymLabel(gMonth); if(gMonth.slice(0,4)===cur.slice(0,4)) ml=MONTHS[+gMonth.slice(5)-1]; $("gMonth").textContent=ml.charAt(0).toUpperCase()+ml.slice(1);
    $("gNext").disabled=gMonth>=cur;
    var has=state.gastos.length>0, isCur=gMonth===cur, dom=new Date().getDate(), M=gMonthData(gMonth), P=gMonthData(addMonths(gMonth,-1),isCur?dom:0);   // este mes: se compara con lo que llevabas el mismo día del mes anterior
    if(!has) $("storyBtn").hidden=true;
    $("gEmpty").hidden=has; ["gMain","gCatCard","gListBox"].forEach(function(k){ $(k).hidden=!has; }); if(!has) $("gFixCard").hidden=true;
    renderMes(has?M:{out:0});
    var inc=monthIncome(gMonth), lim=gLimFor(gMonth), stS=$("mStS"), fx=has?gFixed(gMonth):[], fc=has&&isCur?gForecast(gMonth,M,fx):null;
    // escenario (arriba, sobre el fondo): con límite, lo que te queda y cuánto al día (una sola cuenta: ya sin los fijos que faltan); sin límite, lo gastado
    if(lim&&has){ var left=lim-M.out, rr=M.out/lim, free=fc?left-fc.pend:0, dl=fc?fc.left+1:0;
      $("mStK").textContent=left>=0?(isCur?"Te quedan":"Te sobraron"):"Te has pasado"; bigMoney($("mStV"),Math.abs(left));
      stS.innerHTML='<span class="stbar"><i style="width:'+(Math.min(rr,1)*100).toFixed(1)+'%;background:'+limColor(rr)+'"></i></span><span class="two2"><span>Gastado <b>'+esc(money(M.out,0))+'</b> de '+esc(money(lim,0))+'</span>'+
        (fc&&left>0?'<span id="mDia">'+(free>0?'<b>'+esc(money(free/dl,free/dl<10?2:0))+'</b> al día':'los fijos no caben')+'</span>':'')+'</span>';
      auraKey.gastos=rr>1?"over":rr>=0.85?"near":rr>=0.6?"mid":"ok"; }
    else{ $("mStK").textContent="Gastado"; bigMoney($("mStV"),has?M.out:0);
      stS.innerHTML=(has&&inc>0?'<span><b>'+esc(num(M.out/inc*100,0))+' %</b> de lo que ha entrado</span>':'')+'<b class="u">Poner un límite de gasto</b>';
      auraKey.gastos="calm"; }
    auraSet();
    if(!has) return;
    bigMoney($("gTotal"),M.out);
    // pendientes
    var pend=gPending(), pv=pend.reduce(function(s,g){return s+g.v},0), pn=pend.reduce(function(s,g){return s+g.list.length},0);
    $("gPend").hidden=!pend.length;
    if(pend.length) $("gPendT").textContent=pl(pend.length,"comercio","comercios")+" sin clasificar: "+pl(pn,"gasto","gastos")+" en todos los meses ("+money(pv,0)+").";
    renderRitmo(M,P,fx,fc);
    $("storyBtn").hidden=!M.items.length; $("storyTxt").textContent="Ver el resumen de "+MONTHS[+gMonth.slice(5)-1];
    // categorías
    var cats=Object.keys(M.byC); gCats().forEach(function(c){ if(gBudOf(c.k)&&cats.indexOf(c.k)<0) cats.push(c.k); });   // con presupuesto aparecen aunque aún no haya gastos
    cats.sort(function(a,z){return (a==="sin")-(z==="sin")||(M.byC[z]||0)-(M.byC[a]||0)});
    var mx=Math.max.apply(null,cats.map(function(c){return M.byC[c]||0}).concat([1]));
    var bTot=0, bOut=0, ant=isCur?"hace un mes":"en "+MONTHS[+addMonths(gMonth,-1).slice(5)-1]; gCats().forEach(function(c){ var b=gBudOf(c.k); if(b){ bTot+=b; bOut+=M.byC[c.k]||0; } });   // solo las categorías con presupuesto
    $("gCatN").textContent=bTot>0?money(bOut,0)+" de "+money(bTot,0):"";
    $("gCats").innerHTML=cats.length?cats.map(function(c){ var x=gcat(c), n=M.items.filter(function(it){return it.c===c}).length, v=M.byC[c]||0, b=gBudOf(c), over=b&&v>b;
      var dif=v-(P.byC[c]||0), info=pl(n,"gasto","gastos")+
        (b?', '+(over?'<b class="down">'+esc(money(v-b,0))+' de más</b>':'quedan '+esc(money(b-v,0))):c!=="sin"&&P.byC[c]>0&&Math.abs(dif)>=1?', '+esc(money(Math.abs(dif),0))+(dif>0?' más':' menos')+' que '+ant:'');
      var open=gOpenCat===c, its=open?M.items.filter(function(it){return it.c===c}).sort(function(a,z){return Math.abs(z.v)-Math.abs(a.v)||(a.g.d<z.g.d?1:-1)}):[];
      return '<div class="gcw"><button type="button" class="gc" data-c="'+c+'" aria-expanded="'+open+'">'+gChip(x)+'<span class="n">'+esc(x.n)+'</span><span class="p">'+esc(money(v,0))+(b?' <small>de '+esc(money(b,0))+'</small>':'')+'</span>'+
        '<span class="x">'+info+'</span><span class="trk"><i style="width:'+(b?Math.min(v/b,1)*100:v/mx*100).toFixed(1)+'%;background:'+(over?"var(--down)":x.c)+'"></i></span></button>'+
        (open?(its.length?'<ul class="gcl">'+its.slice(0,gOpenAll?its.length:6).map(function(it,i){ return '<li><button type="button" data-gi="'+i+'"><span class="info"><span class="n"></span><span class="s">'+(tkIds(it.g).length?tkIcon():"")+esc(dLabel(it.g.d,true).replace(/ \d{2}$/,""))+(it.g.my!=null?", tu parte":"")+'</span>'+(it.g.nt?'<span class="nt">'+esc(it.g.nt)+'</span>':'')+'</span><span class="a'+(it.v<0?" up":"")+'">'+(it.v<0?"+":"")+esc(money(Math.abs(it.v),2))+'</span></button></li>'; }).join("")+(!gOpenAll&&its.length>6?'<li><button type="button" class="more" data-more>Ver los '+its.length+' gastos</button></li>':'')+'</ul>'
          :'<p class="muted gcl0">Sin gastos este mes en esta categoría.</p>'):'')+'</div>'; }).join(""):'<p class="muted">Sin gastos en este mes.</p>';
    // tocar una categoría despliega sus gastos debajo de ella (y otra vez, los recoge)
    $("gCats").querySelectorAll(".gcw").forEach(function(w){ var c=w.querySelector(".gc").dataset.c;
      w.querySelector(".gc").addEventListener("click",function(){ gOpenCat=gOpenCat===c?null:c; gOpenAll=false; renderGastos(); });
      var mb=w.querySelector("[data-more]"); if(mb) mb.addEventListener("click",function(){ gOpenAll=true; renderGastos(); });
      var its=M.items.filter(function(it){return it.c===c}).sort(function(a,z){return Math.abs(z.v)-Math.abs(a.v)||(a.g.d<z.g.d?1:-1)});
      w.querySelectorAll("[data-gi]").forEach(function(b){ var it=its[+b.dataset.gi]; b.querySelector(".n").textContent=gDesc(it.g); b.addEventListener("click",function(){ openGasto(it.g); }); }); });
    // comercios
    renderFixed(fx);
    renderGList(M);
  }
  /* Todos los gastos: los del mes de mayor a menor importe. Al buscar, se busca en todos los meses (nombre, comercio o
     categoría) y salen por fecha; los botones de importe dejan solo los de más de 20, 50 o 100 €. */
  var gQ="", gAmt=0, gTodos="";   // gTodos: el mes del que se ha pedido ver la lista entera
  function gSearch(){
    var q=gNorm(gQ), out=[];
    state.gastos.forEach(function(g){ if(g.k==="in"||gInv(g)) return; var c=gCat(g); if(c==="excl") return;
      var txt=gDesc(g)+" "+g.desc+" "+(g.nt||"")+" "+gcat(c).n; if(q&&(" "+gNorm(txt)).indexOf(" "+q)<0&&gNorm(gDesc(g)+" "+g.desc+" "+(g.nt||"")).indexOf(q)<0) return;
      out.push({g:g,c:c,v:gVal(g)}); });
    return out.sort(function(a,b){ return a.g.d<b.g.d?1:a.g.d>b.g.d?-1:Math.abs(b.v)-Math.abs(a.v); });
  }
  function renderGList(M){
    gSortPaint(state.gSort);
    var find=!!gQ.trim()&&gFilter!=="excl", min=gAmt>0?conv(gAmt,"EUR"):0;
    var list=sortBy((find?gSearch():(gFilter==="excl"?M.ex:M.items)).slice(),state.gSort,function(x){ return Math.abs(x.v); },function(x){ return x.g.d; })   // por importe o por fecha (gSort)
      .filter(function(x){ return !min||Math.abs(x.v)>=min; }), ul=$("gList");
    $("gListH").textContent=find?"Resultados":gFilter==="excl"?"No cuentan como gasto":"Todos los gastos"; $("gClear").hidden=gFilter!=="excl";
    var tot=list.reduce(function(s,x){ return s+x.v; },0);
    $("gListN").textContent=!list.length?"":gFilter==="excl"?pl(list.length,"movimiento","movimientos"):pl(list.length,"gasto","gastos")+(find||min?", "+money(tot,0):"");
    ul.textContent=""; $("gExcl").hidden=!M.ex.length||gFilter==="excl"||find; $("gExcl").textContent="No cuentan como gasto ("+M.ex.length+")";
    document.querySelector("#gListBox .gfind").hidden=gFilter==="excl";
    if(!list.length){ var e0=document.createElement("li"); e0.className="empty"; e0.textContent=find?"Nada con «"+gQ.trim()+"».":min?"No hay gastos de ese importe en el mes.":"No hay gastos de este tipo en el mes."; ul.appendChild(e0); }
    var byDay=state.gSort!=="amt"&&!find, dayTot={}, lastDay="", total=list.length, tope=find?40:15, llave=gMonth+"|"+(find?gQ:"");
    if(byDay) list.forEach(function(x){ dayTot[x.g.d]=(dayTot[x.g.d]||0)+x.v; });
    if(total>tope+3&&gTodos!==llave) list=list.slice(0,tope);   // un mes largo no deja todo lo de abajo a un kilómetro
    list.forEach(function(x){
      if(byDay&&x.g.d!==lastDay){ lastDay=x.g.d; var hd=document.createElement("li"), tv=dayTot[x.g.d]; hd.className="gday"; hd.innerHTML='<span>'+esc(dayName(x.g.d))+'</span><span>'+esc((tv<0?"+":"")+money(Math.abs(tv),2))+'</span>'; ul.appendChild(hd); }
      var li=document.createElement("li"), c=gcat(x.c);
      li.innerHTML='<button type="button" class="grow">'+gIco(x.g,x.c)+'<span class="info"><span class="name"></span><span class="sub"><span></span></span></span><span class="v"></span></button>';
      li.querySelector(".name").textContent=gDesc(x.g);
      li.dataset.d=x.g.d;
      // bajo el nombre: la fecha (si la lista no va por días) y la categoría; debajo, lo que es, si lo has descrito
      li.querySelector(".sub span").textContent=[byDay?"":find?dLabel(x.g.d,true):dShort(x.g.d),x.c==="sin"?"Sin categoría, tócalo para elegir":c.n,x.g.my!=null?"tu parte de "+money(conv(x.g.amt,x.g.ccy==="USD"?"USD":"EUR"),2):"",x.g.d0?"del "+dShort(x.g.d0):""].filter(Boolean).join(", ");
      if(x.g.nt){ var nt=document.createElement("span"); nt.textContent=x.g.nt; li.querySelector(".sub").appendChild(nt); }
      if(tkIds(x.g).length) li.querySelector(".sub span").insertAdjacentHTML("afterbegin",tkIcon());
      if(x.c==="sin") li.querySelector(".sub span").classList.add("pend");
      li.querySelector(".v").textContent=(x.v<0?"+":"")+money(Math.abs(x.v),2);
      if(x.v<0) li.querySelector(".v").classList.add("up");
      li.querySelector(".grow").addEventListener("click",function(){ openGasto(x.g); });
      ul.appendChild(li);
    });
    if(list.length<total){ var mas=document.createElement("li"); mas.innerHTML='<button type="button" class="btn gmas">Ver los '+total+'</button>'; ul.appendChild(mas);
      mas.firstChild.addEventListener("click",function(){ gTodos=llave; renderGList(gMonthData(gMonth)); }); }
  }
  var gSortPaint=sortChips($("gSort"),state.gSort,function(m){ state.gSort=m; save(); renderGList(gMonthData(gMonth)); });
  var gQT=0;
  $("gQ").addEventListener("input",function(){ var v=this.value; clearTimeout(gQT); gQT=setTimeout(function(){ gQ=v; renderGList(gMonthData(gMonth)); },120); });
  $("gAmt").querySelectorAll("button").forEach(function(b){ b.addEventListener("click",function(){ gAmt=gAmt===+b.dataset.a?0:+b.dataset.a;   // tocar otra vez el mismo lo quita
    $("gAmt").querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed",String(+x.dataset.a===gAmt)); }); renderGList(gMonthData(gMonth)); }); });
  // ficha de un gasto: nombre, tu parte del importe, categoría (y día, si lo apuntaste a mano)
  // tiendas donde se compra de todo: un gasto puede ir a una categoría y el siguiente a otra, así que «siempre» empieza desmarcado
  var MULTI=/^(amazon|amzn|aliexpress|temu|shein|ebay|paypal|wallapop|vinted|miravia|el corte|corte ingles|fnac|mediamarkt|media markt|leroy merlin|ikea|bazar)/;
  function openGasto(g,viewAt){
    var c=gCat(g), k=gKey(g.desc), person=k.charAt(0)==="@", sel=c==="excl"||c==="sin"?null:c, man=gManual(g), noti=g.t==="NOTIF", canAmt=g.k==="out", gc=g.ccy==="USD"?"USD":"EUR",
        sameL=state.gastos.filter(function(x){return x!==g&&gKey(x.desc)===k&&x.k!=="in"}), same=sameL.length, autoEx=c==="excl"&&g.k==="excl",
        fijo=gFixed(g.d.slice(0,7)).some(function(x){ return x.k===k; }), mixed=MULTI.test(k)||sameL.some(function(x){ return gCat(x)!==c; }), allOn=!man&&!mixed;
    var hero='<div class="gh"><b class="gh-v">'+esc((gVal(g)<0?"+":"")+money(Math.abs(gVal(g)),2))+'</b><span class="gh-s">'+esc(dayLong(g.d))+(c==="sin"?", sin categoría":c==="excl"?", no cuenta como gasto":"")+(noti?", apuntado solo":man?", apuntado a mano":"")+'</span></div>';
    var cats='<div class="fl" id="g-cathost"><span>Categoría</span>'+pickerHTML(sel)+'</div>'+
      (k?'<label class="inline gremember"><input type="checkbox" id="g-all"'+(allOn?' checked':'')+'> <span>Siempre para '+esc(person?"esta persona":gLimpio(g.desc)||"este comercio")+(same?'<small>También en '+(same===1?"su otro gasto":"sus otros "+same+" gastos")+'</small>':'')+'</span></label>':'');
    var note='<label class="fl">Descripción<div class="field"><textarea id="g-note" rows="2" maxlength="200" placeholder="Qué es: tóner, filtro de aceite…"></textarea></div></label>';
    var amt=canAmt?'<div class="fl"><label for="g-amt">'+(man?"Importe":"Tu parte")+'</label><div class="field"><input id="g-amt" inputmode="decimal" autocomplete="off"><span class="unit">'+(gc==="USD"?"$":"€")+'</span></div>'+
        (man?'':'<span class="hint2">Pagaste '+esc(money(g.amt,2,gc))+'. Si era compartido, pon solo tu parte. '+
          '<button type="button" class="tlink" id="g-reset"'+(g.my!=null?'':' hidden')+'>Volver a '+esc(money(g.amt,2,gc))+'</button></span>')+'</div>':'';
    var day='<div class="fl"><label for="g-day">Día</label><div class="field"><input type="date" id="g-day"></div>'+
        '<span class="hint2"><button type="button" class="tlink" id="g-next">Al mes siguiente</button>'+(!man&&g.d0?'. En el extracto, el '+esc(dShort(g.d0))+'. <button type="button" class="tlink" id="g-orig">Volver</button>':'')+'</span>'+
        (!man&&k&&g.k!=="in"?'<label class="inline" id="g-nrl"'+(state.gNext[k]||g.d0?'':' hidden')+'><input type="checkbox" id="g-nr"'+(state.gNext[k]?' checked':'')+'> <span>Siempre: lo de '+(person?"esta persona":"este comercio")+' de los 3 últimos días del mes, al mes siguiente</span></label>':'')+'</div>';
    var name='<label class="fl">Nombre<div class="field"><input type="text" id="g-name" maxlength="60" autocomplete="off"></div>'+(noti&&g.raw?'<span class="hint2">Aviso de Revolut: «'+esc(g.raw)+'»</span>':man||!g.n?'':'<span class="hint2">En el extracto: '+esc(g.desc)+'</span>')+'</label>';
    var body=hero+cats+note+'<div class="fl"><span>Tickets</span><div class="tks" id="g-tks"></div></div>'+day+amt+name+
      (autoEx?'<p class="muted">Parece un cambio de divisa o un traspaso a una hucha. Si es un gasto, elige su categoría.</p>':
        '<button type="button" class="tlink" id="g-excl">'+(c==="excl"?"Volver a contarlo como gasto":"No es un gasto")+'</button>')+
      (canAmt&&k&&!fijo?'<button type="button" class="tlink" id="g-fix">Se cobra todos los meses</button>':'')+
      '<button type="button" class="tlink" id="g-inv">Es una inversión o ahorro</button>'+
      '<div class="fl" id="g-invbox" hidden><span>¿A dónde va?</span><div class="gpick" role="radiogroup" aria-label="A dónde va">'+FCLS.map(function(x){ return '<button type="button" role="radio" data-fc="'+x.k+'" aria-checked="false">'+fChip(x.k,"sm")+'<span>'+esc(x.name)+'</span></button>'; }).join("")+'</div></div>';
    var f=openSheet({head:'<h2 id="sheetTitle"></h2>',body:body,
      onSave:function(fm){
        var nm=fm.querySelector("#g-name").value.trim().replace(/\s+/g," ").slice(0,60), a=null, day=null, nt=fm.querySelector("#g-note").value.trim().replace(/\s+/g," ").slice(0,200);
        if(canAmt){ a=parseNum(fm.querySelector("#g-amt").value);
          if(a===null||!isFinite(a)||a<0) return "Escribe el importe, por ejemplo 120 o 45,50.";
          a=Math.round(a*100)/100;
          if(!man&&a>g.amt+0.004) return "Tu parte no puede ser mayor que lo que pagaste ("+money(g.amt,2,gc)+")."; }
        day=fm.querySelector("#g-day").value; if(!isDay(day)) return "Elige el día del gasto.";
        if(man){ if(!nm) return "Ponle un nombre al gasto."; g.desc=nm; delete g.n; g.amt=a; g.d=day; gMonth=day.slice(0,7); }
        else{ if(nm&&nm!==g.desc&&nm!==gLimpio(g.desc)) g.n=nm; else delete g.n;
          if(canAmt){ if(Math.abs(a-g.amt)<0.005) delete g.my; else g.my=a; }
          var orig=g.d0||g.d; if(day!==g.d){ delete g.dr; if(day===orig) delete g.d0; else g.d0=orig; g.d=day; }
          var nr=fm.querySelector("#g-nr");
          if(nr&&nr.checked&&!state.gNext[k]){ state.gNext[k]=1; gNextApply(k); }
          else if(nr&&!nr.checked&&state.gNext[k]){ delete state.gNext[k]; gNextUndo(k); } }
        sortGastos();
        if(nt) g.nt=nt; else delete g.nt;
        if(sel) apply(sel,fm.querySelector("#g-all")); else save();
      },
      onDelete:man||noti?function(){ state.gastos=state.gastos.filter(function(x){return x!==g}); save(); }   // sus fotos se limpian al volver a entrar (tkLimpia), por si se deshace
      :null});
    var tw=tkWire(f.querySelector("#g-tks"),{title:function(){ return gDesc(g); },day:g.d,ids:function(){ return tkIds(g); },
      set:function(ids){ if(ids.length) g.tk=ids; else delete g.tk; save(); tkDirty=true; },
      reopen:function(i){ openGasto(g,i); }});
    if(viewAt!=null) setTimeout(function(){ tw.view(viewAt); },80);
    function apply(cat,all){
      if(all&&all.checked&&k){ state.gRules[k]={c:cat}; state.gastos.forEach(function(x){ if(gKey(x.desc)===k) delete x.cat; }); }
      else g.cat=cat;
      save();
    }
    f.querySelector("#sheetTitle").textContent=gDesc(g);
    f.querySelector("#g-name").value=gDesc(g); f.querySelector("#g-note").value=g.nt||"";
    if(canAmt) f.querySelector("#g-amt").value=fmtIn(g.my!=null?g.my:g.amt,2);
    var di=f.querySelector("#g-day"); di.value=g.d;
    f.querySelector("#g-next").addEventListener("click",function(){ di.value=nextFirst(g.d0||g.d); var l=f.querySelector("#g-nrl"); if(l) l.hidden=false; });
    var go=f.querySelector("#g-orig"); if(go) go.addEventListener("click",function(){ di.value=g.d0; });
    var rs=f.querySelector("#g-reset"); if(rs) rs.addEventListener("click",function(){ f.querySelector("#g-amt").value=fmtIn(g.amt,2); rs.hidden=true; });
    var ai=f.querySelector("#g-amt"); if(ai&&rs) ai.addEventListener("input",function(){ rs.hidden=false; });
    function onPick(c2,created){
      sel=c2;
      if(created){ var host=f.querySelector("#g-cathost"); host.innerHTML='<span>Categoría</span>'+pickerHTML(sel); wirePicker(host,onPick); }
    }
    wirePicker(f.querySelector("#g-cathost"),onPick);
    f.querySelector("#g-inv").addEventListener("click",function(){ this.hidden=true; var b=f.querySelector("#g-invbox"); b.hidden=false; b.scrollIntoView({block:"nearest"}); });
    f.querySelectorAll("#g-invbox [data-fc]").forEach(function(b){ b.addEventListener("click",function(){ var to=b.dataset.fc, all=f.querySelector("#g-all");
      if(all&&all.checked&&k){ state.gInvR[k]=to; state.gastos.forEach(function(x){ if(gKey(x.desc)===k) delete x.inv; }); } else g.inv=to;
      save(); sheet.close(); render(); }); });
    var fi=f.querySelector("#g-fix"); if(fi) fi.addEventListener("click",function(){ ponFijo(k,g.my!=null?g.my:g.amt,gDesc(g)); });
    var ex=f.querySelector("#g-excl");
    if(ex) ex.addEventListener("click",function(){
      if(c==="excl"){ if(state.gRules[k]&&state.gRules[k].c==="excl") delete state.gRules[k]; delete g.cat; save(); sheet.close(); render(); return; }
      apply("excl",f.querySelector("#g-all")); sheet.close(); render();
    });
  }
  function sortGastos(){ state.gastos.sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:0}); }
  // apuntar un gasto a mano (efectivo, otra tarjeta…)
  /* «Apuntar» (el «+» de la barra de abajo): una hoja y un selector para elegir qué. Al cambiar, lo escrito en el importe se conserva. */
  var AP_K=[["gas","Gasto"],["inc","Ingreso"],["inv","Inversión"]];
  function apHead(k){ return '<h2 id="sheetTitle">Apuntar</h2><div class="seg ap" role="group" aria-label="Qué quieres apuntar">'+AP_K.map(function(x){ return '<button type="button" data-ap="'+x[0]+'" aria-pressed="'+(x[0]===k)+'">'+x[1]+'</button>'; }).join("")+'</div>'; }
  function openApuntar(k,amt){
    var f=k==="inc"?openIncome(null):k==="inv"?openFlow(null):openNewGasto(), A="#n-amt,#s-amt,#fl-v";
    if(amt) f.querySelector(A).value=amt;
    f.querySelectorAll(".ap button").forEach(function(b){ b.addEventListener("click",function(){ if(b.dataset.ap!==k) openApuntar(b.dataset.ap,f.querySelector(A).value); }); });
  }
  // «+» está en todas las pestañas: se dice que ha quedado apuntado, y se puede deshacer
  function apuntado(t,k,x,mas){ toast(t,function(){ state[k]=state[k].filter(function(y){ return y!==x; }); if(mas) mas(); save(); render(); }); }
  function openNewGasto(pre){
    pre=pre&&pre.inbox?pre:null;   // desde «Por revisar», con lo que se sabe del aviso
    var sel=null, today=dayKey(Date.now()), def=pre?pre.day:gMonth===ym()?today:(gMonth<ym()?addDays(addMonths(gMonth,1)+"-01",-1):today);
    var f=openSheet({title:"Apuntar un gasto",head:pre?null:apHead("gas"),saveLabel:"Añadir",
      body:'<div class="two"><div class="fl"><label for="n-amt">Importe</label><div class="field big1"><input id="n-amt" inputmode="decimal" autocomplete="off" placeholder="0"><span class="unit">€</span></div></div>'+
        '<label class="fl">Día<div class="field"><input type="date" id="n-day"></div></label></div>'+
        '<label class="fl">Concepto<div class="field"><input type="text" id="n-name" maxlength="60" autocomplete="off" placeholder="Cena, peluquería, mercadillo…"></div></label>'+
        '<div class="chips hab" id="n-hab" role="group" aria-label="Los que más apuntas" hidden></div>'+
        '<div class="fl" id="n-cathost"><span>Categoría</span>'+pickerHTML(null)+'</div>'+
        '<label class="fl">Descripción<div class="field"><textarea id="n-note" rows="2" maxlength="200" placeholder="Qué es (opcional)"></textarea></div></label>'+
        '<div class="fl"><span>Ticket</span><div class="tks" id="n-tks"></div></div>',
      onSave:function(fm){
        var nm=fm.querySelector("#n-name").value.trim().replace(/\s+/g," ").slice(0,60), a=parseNum(fm.querySelector("#n-amt").value), day=fm.querySelector("#n-day").value;
        if(!nm&&sel) nm=gcat(sel).n;   // con la categoría basta
        if(!nm) return "Escribe qué has pagado o elige una categoría.";
        if(a===null||!isFinite(a)||a<=0) return "Escribe el importe, por ejemplo 25 o 12,50.";
        if(!isDay(day)) return "Elige el día del gasto.";
        var g={id:"m"+uid(),d:day,desc:nm,amt:Math.round(a*100)/100,ccy:"EUR",t:"MANUAL",k:"out"}, nt=fm.querySelector("#n-note").value.trim().replace(/\s+/g," ").slice(0,200); if(nt) g.nt=nt; if(sel) g.cat=sel; if(pend.length) g.tk=pend.slice();
        kept=true; state.gastos.push(g); var av=pre&&state.inbox.filter(function(x){ return x.id===pre.inbox; })[0]; if(pre) state.inbox=state.inbox.filter(function(x){ return x!==av; }); sortGastos(); gMonth=day.slice(0,7); gFilter=null; save(); apuntado("Gasto apuntado","gastos",g,av&&function(){ state.inbox.push(av); });   // al deshacer, el aviso vuelve a «Por revisar»
      }});
    var pend=[], kept=false;   // fotos hechas antes de guardar: si se cancela, se borran
    tkWire(f.querySelector("#n-tks"),{title:function(){ return f.querySelector("#n-name").value.trim()||"Gasto nuevo"; },day:def,
      ids:function(){ return pend; }, set:function(ids){ pend=ids; }, noBlur:true});
    sheet.addEventListener("close",function drop(){ sheet.removeEventListener("close",drop); if(!kept) tkDel(pend); });
    f.querySelector("#n-day").value=def; f.querySelector("#n-day").max=today;
    function onPick(c2,created){ sel=c2; if(created){ var host=f.querySelector("#n-cathost"); host.innerHTML='<span>Categoría</span>'+pickerHTML(sel); wirePicker(host,onPick); } }
    wirePicker(f.querySelector("#n-cathost"),onPick);
    if(pre){ f.querySelector("#n-name").value=pre.name||""; if(pre.amt) f.querySelector("#n-amt").value=fmtIn(pre.amt,2); f.querySelector("#n-note").value=(pre.note||"").slice(0,200); }
    else setTimeout(function(){ f.querySelector("#n-amt").focus(); },60);
    // la categoría se adivina al escribir el concepto (si no la has elegido tú); los que más apuntas a mano, a un toque
    var ni=f.querySelector("#n-name"), hb=f.querySelector("#n-hab"), cnt={};
    function guess(){ if(sel) return; var c=ni.value.trim()?gClassify(ni.value,""):"sin";
      f.querySelectorAll("#n-cathost [data-c]").forEach(function(x){ x.classList.toggle("sug",x.dataset.c===c); }); }
    ni.addEventListener("input",guess); guess();
    state.gastos.forEach(function(g){ if(!gManual(g)||g.k!=="out") return; var k=gKey(g.desc)||g.desc; (cnt[k]=cnt[k]||{n:0,g:g}).n++; });   // state.gastos va de más nuevo a más viejo
    var hs=pre?[]:Object.keys(cnt).map(function(k){ return cnt[k]; }).sort(function(a,z){ return z.n-a.n||(a.g.d<z.g.d?1:-1); }).slice(0,5);
    hb.hidden=!hs.length; hs.forEach(function(h){ var x=document.createElement("button"); x.type="button"; x.textContent=gDesc(h.g);
      x.addEventListener("click",function(){ ni.value=gDesc(h.g); var c=gCat(h.g), bt=f.querySelector('#n-cathost [data-c="'+c+'"]'); if(bt&&sel!==c) bt.click(); if(!f.querySelector("#n-amt").value) f.querySelector("#n-amt").focus(); }); hb.appendChild(x); });
    return f;
  }
