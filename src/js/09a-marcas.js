  /* ---------- marcas de los comercios ----------
     Su logo, si está en src/marcas.svg; si no, el icono de la categoría. Van dentro de la app: pedirlos por internet diría dónde compras.
     [id, color ("" = tinta: negro o blanco según el tema), cómo se reconoce en el nombre, 1 si suele ser una suscripción] */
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
    ["tripadvisor","#34E0A1",/\b(tripadvisor)\b/],["tesla","#CC0000",/\b(tesla)\b/],["ups","",/\b(ups)\b/],["dhl","#FFCC00",/\b(dhl)\b/],["fedex","",/\b(fedex)\b/]];
  var marcaDe=memo(function(s){ var n=gNorm(s); for(var i=0;i<MARCAS.length;i++) if(MARCAS[i][2].test(n)) return MARCAS[i]; return null; });
  function gMarca(g){ if(gKey(g.desc).charAt(0)==="@") return null;   // una persona no es una marca, se llame como se llame
    return marcaDe(gLimpio(g.desc))||(g.n?marcaDe(g.n):null); }
  function mChip(m,size){ return '<span class="gico mk'+(size?" "+size:"")+'"'+(m[1]?' style="--c:'+m[1]+'"':'')+'><svg aria-hidden="true"><use href="#m-'+m[0]+'"/></svg></span>'; }
  function gIco(g,c,size){ var m=gMarca(g); return m?mChip(m,size):gChip(gcat(c),size); }   // el icono de un gasto
