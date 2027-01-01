  /* ---------- marcas de los comercios ----------
     Su logo, si está en src/marcas.svg; si no, el icono de la categoría. Van dentro de la app: pedirlos por internet diría dónde compras.
     [id, color ("" = tinta: negro o blanco según el tema), cómo se reconoce en el nombre, 1 si suele ser una suscripción, cómo se llama] */
  var MARCAS=[["netflix","#E50914",/\b(netflix)\b/,1],["spotify","#1ED760",/\b(spotify)\b/,1],["youtube","#FF0000",/\b(youtube|google youtube)\b/,1],["hbomax","",/\b(hbo( ?max)?|help max com)\b/,1],
    ["dazn","",/\b(dazn)\b/,1],["crunchyroll","#FF5E00",/\b(crunchyroll)\b/,1],["audible","#F8991C",/\b(audible)\b/,1],["twitch","#9146FF",/\b(twitch)\b/,1],["patreon","",/\b(patreon)\b/,1],
    ["claude","#D97757",/\b(claude|anthropic)\b/,1],["openai","",/\b(openai|chatgpt)\b/,1],["icloud","#3693F3",/\b(icloud)\b/,1],["googledrive","#4285F4",/\b(google (one|storage))\b/,1],
    ["googleplay","",/\b(google play)\b/],["applemusic","#FA243C",/\b(apple music)\b/,1],["apple","",/\b(apple|itunes)\b/],["xbox","#107C10",/\b(xbox|game pass)\b/,1],["microsoft","#0078D4",/\b(microsoft|msft)\b/,1],
    ["playstation","#0070D1",/\b(playstation|sony interactive)\b/],["steam","",/\b(steam(games| purchase|powered)?)\b/],["epicgames","",/\b(epic games)\b/],["dropbox","#0061FF",/\b(dropbox)\b/,1],
    ["notion","",/\b(notion)\b/,1],["1password","#145FE4",/\b(1password)\b/,1],["bitwarden","#175DDC",/\b(bitwarden)\b/,1],["protonvpn","#66DEB1",/\b(proton ?vpn)\b/,1],["proton","#6D4AFF",/\b(proton)\b/,1],
    ["nordvpn","#4687FF",/\b(nord ?vpn)\b/,1],["duolingo","#58CC02",/\b(duolingo)\b/,1],["strava","#FC4C02",/\b(strava)\b/,1],["github","",/\b(github)\b/,1],["todoist","#E44332",/\b(todoist)\b/,1],
    ["x","",/\b(x corp|twitter)\b/,1],["telegram","#26A5E4",/\b(telegram)\b/,1],["amazon","#FF9900",/\b(amazon|amzn)\b/],["aliexpress","#FF4747",/\b(aliexpress|alipay)\b/],["ebay","#E53238",/\b(ebay)\b/],
    ["etsy","#F16521",/\b(etsy)\b/],["vinted","#007782",/\b(vinted)\b/],["paypal","",/\b(paypal)\b/],["zara","",/\b(zara)\b/],["handm","#E50010",/\b(h ?& ?m|hm hennes)\b/],["nike","",/\b(nike)\b/],
    ["adidas","",/\b(adidas)\b/],["puma","",/\b(puma)\b/],["newbalance","#CF0A2C",/\b(new balance)\b/],["ikea","",/\b(ikea)\b/],["leroymerlin","#78BE20",/\b(leroy ?merlin)\b/],
    ["mediamarkt","#DF0000",/\b(media ?markt)\b/],["fnac","#E1A925",/\b(fnac)\b/],["mcdonalds","#FBC817",/\b(mc ?donalds?|mcdonald s)\b/],["burgerking","#D62300",/\b(burger king)\b/],
    ["kfc","#F40027",/\b(kfc)\b/],["starbucks","",/\b(starbucks)\b/],["tacobell","",/\b(taco bell)\b/],["ubereats","#06C167",/\b(uber ?eats)\b/],["uber","",/\b(uber)\b/],["glovo","#F2CC38",/\b(glovo)\b/],
    ["justeat","#FF8000",/\b(just ?eat)\b/],["lidl","",/\b(lidl)\b/],["aldinord","#2490D7",/\b(aldi)\b/],["carrefour","",/\b(carrefour)\b/],["shell","#FFD500",/\b(shell)\b/],["movistar","#019DF4",/\b(movistar|telefonica)\b/,1],
    ["orange","#FF7900",/\b(orange)\b/,1],["vodafone","#E60000",/\b(vodafone)\b/,1],["o2","#0050FF",/\b(o2)\b/,1],["airbnb","#FF5A5F",/\b(airbnb)\b/],["bookingdotcom","",/\b(booking)\b/],
    ["ryanair","",/\b(ryanair)\b/],["easyjet","#FF6600",/\b(easyjet)\b/],["iberia","#D7192D",/\b(iberia)\b/],["lufthansa","",/\b(lufthansa)\b/],["emirates","#D71921",/\b(emirates)\b/],
    ["tripadvisor","#34E0A1",/\b(tripadvisor)\b/],["tesla","#CC0000",/\b(tesla)\b/],["ups","",/\b(ups)\b/],["dhl","#FFCC00",/\b(dhl)\b/],["fedex","",/\b(fedex)\b/],
    // con su nombre; los que llevan /(?!)/ no se reconocen solos (un banco o «Prime» pueden querer decir otra cosa): se eligen a mano
    ["simyo","#FF6A00",/\b(simyo)\b/,1,"Simyo"], ["disney","",/\b(disney)\b/,1,"Disney+"], ["appletv","",/\b(apple tv)\b/,1,"Apple TV"], ["deezer","#A238FF",/\b(deezer)\b/,1,"Deezer"], ["tidal","",/\b(tidal)\b/,1,"Tidal"],
    ["plex","#EBAF00",/\b(plex)\b/,1,"Plex"], ["canva","#00B5BD",/\b(canva)\b/,1,"Canva"], ["adobe","#F0251B",/\b(adobe)\b/,1,"Adobe"], ["perplexity","#1FB8CD",/\b(perplexity)\b/,1,"Perplexity"], ["surfshark","#1EBFBF",/\b(surfshark)\b/,1,"Surfshark"],
    ["tinder","#FF6B6B",/\b(tinder)\b/,1,"Tinder"], ["prime","#00A8E1",/(?!)/,0,"Prime"], ["tiktok","",/\b(tiktok)\b/,0,"TikTok"], ["roblox","",/\b(roblox)\b/,0,"Roblox"], ["wallapop","#13C1AC",/\b(wallapop)\b/,0,"Wallapop"],
    ["decathlon","#4F5BD5",/\b(decathlon)\b/,0,"Decathlon"], ["uniqlo","#F00",/\b(uniqlo)\b/,0,"Uniqlo"], ["zalando","#FF6900",/\b(zalando)\b/,0,"Zalando"], ["sephora","",/\b(sephora)\b/,0,"Sephora"], ["shein","",/\b(shein)\b/,0,"Shein"],
    ["temu","#FB7701",/\b(temu)\b/,0,"Temu"], ["telepizza","#E2001A",/\b(telepizza)\b/,0,"Telepizza"], ["dominos","#0B7BC1",/\b(domino ?s(?: pizza)?)\b/,0,"Domino’s"], ["toogoodtogo","#2F7D74",/\b((?:too good to go|toogoodtogo))\b/,0,"Too Good To Go"], ["basicfit","#FF6600",/\b(basic ?fit)\b/,1,"Basic-Fit"],
    ["playtomic","#3B5BFE",/\b(playtomic)\b/,0,"Playtomic"], ["cabify","#7350FF",/\b(cabify)\b/,0,"Cabify"], ["flixbus","#6FBF1F",/\b(flixbus)\b/,0,"FlixBus"], ["lime","#00B900",/(?!)/,0,"Lime"], ["easypark","#D6127E",/\b(easypark)\b/,0,"EasyPark"],
    ["totalenergies","#ED0000",/\b(total ?energies)\b/,0,"TotalEnergies"], ["cepsa","#E2001A",/\b(cepsa)\b/,0,"Cepsa"], ["klarna","#E58FAE",/\b(klarna)\b/,0,"Klarna"], ["santander","#EC0000",/(?!)/,0,"Santander"], ["bbva","#1973B8",/(?!)/,0,"BBVA"],
    ["caixabank","#007EAE",/(?!)/,0,"CaixaBank"], ["sabadell","#0099CC",/(?!)/,0,"Sabadell"], ["bankinter","#FF6200",/(?!)/,0,"Bankinter"], ["openbank","#EC0000",/(?!)/,0,"Openbank"], ["ing","#FF6200",/(?!)/,0,"ING"],
    ["abanca","#5B87DA",/(?!)/,0,"Abanca"], ["imagin","",/(?!)/,0,"imagin"], ["revolut","",/(?!)/,0,"Revolut"], ["n26","#36A18B",/(?!)/,0,"N26"], ["wise","#4FA82E",/(?!)/,0,"Wise"],
    ["binance","#F0B90B",/(?!)/,0,"Binance"]];
  var marcaDe=memo(function(s){ var n=gNorm(s); for(var i=0;i<MARCAS.length;i++) if(MARCAS[i][2].test(n)) return MARCAS[i]; return null; });
  function gMarca(g){ if(gKey(g.desc).charAt(0)==="@") return null;   // una persona no es una marca, se llame como se llame
    return marcaDe(gLimpio(g.desc))||(g.n?marcaDe(g.n):null); }
  function mChip(m,size){ return '<span class="gico mk'+(size?" "+size:"")+'"'+(m[1]?' style="--c:'+m[1]+'"':'')+'><svg aria-hidden="true"><use href="#m-'+m[0]+'"/></svg></span>'; }
  /* El icono de un gasto: el que haya elegido la persona (state.gIco, por comercio, o rec.ic en un recurrente), el logo de la marca o el de la categoría.
     Elegido: "m:simyo" (un logo de aquí), "i:phone" (un icono, con el color de la categoría) o una imagen suya, pequeña ("data:image/webp;base64,…"). */
  function icoVale(v){ return typeof v==="string"&&(/^m:[a-z0-9]{1,24}$/.test(v)?!!MARCAI[v.slice(2)]:/^i:[a-z]{1,16}$/.test(v)?GICON.hasOwnProperty(v.slice(2)):v.length<30000&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+\/]+=*$/.test(v)); }
  var MARCAI=Object.create(null); MARCAS.forEach(function(m){ MARCAI[m[0]]=m; });
  function cleanGIco(o){ var out={}, n=0; if(o&&typeof o==="object") Object.keys(o).forEach(function(k){ if(k.length<=80&&n<300&&icoVale(o[k])){ out[k]=o[k]; n++; } }); return out; }
  function icoDe(g,r){ r=r||g.rec&&recOf(g.rec); var v=r&&(r.ic||r.mk&&state.gIco[r.mk])||state.gIco[gKey(g.desc)||g.desc]; return typeof v==="string"?v:""; }
  function icoHTML(v,c,size){ return v.charAt(0)==="m"?mChip(MARCAI[v.slice(2)],size):v.charAt(0)==="i"?gChip({k:"",n:"",c:gcat(c).c,i:v.slice(2)},size):'<span class="gico im'+(size?" "+size:"")+'"><img src="'+v+'" alt=""></span>'; }
  function gIco0(g,c,size){ var m=gMarca(g); return m?mChip(m,size):gChip(gcat(c),size); }   // el que sale solo
  function gIco(g,c,size,r){ var v=icoDe(g,r); return v?icoHTML(v,c,size):gIco0(g,c,size); }
