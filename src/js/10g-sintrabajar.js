  /* ---------- sin trabajar ----------
     Cuánto tiempo se puede vivir con lo que hay: lo que vale todo (sin la fianza, que no se puede tocar) entre lo que se gasta en un mes.
     Una cuenta redonda a propósito: sin intereses, impuestos ni subidas de precio, y así lo dice. */
  var vdG=0, vdSolo=false, vdM=0, vdPinta=null, vdV=null;   // lo que se prueba a gastar (0 = lo de siempre), si se cuenta solo el efectivo, los meses que salen y cómo se repinta
  function mesesAtras(n,f){ var l=[], i, v; for(i=1;i<=n;i++){ v=f(addMonths(ym(),-i)); if(v!=null) l.push(v); } return l.length?l.reduce(function(a,x){ return a+x; },0)/l.length:null; }
  function gastoMedio(){ return mesesAtras(6,function(m){ var v=mesEntero(m)?gMonthData(m).out:0; return v>0?v:null; })||0; }   // los 6 últimos meses acabados, si se conocen enteros
  function guardaMedio(){ return mesesAtras(6,function(m){ var v=mesEntero(m)?gMonthData(m).out:0, i=monthIncome(m); return v>0&&i>0?i-v:null; })||0; }
  function vidaDin(b,solo){ return b.items.reduce(function(s,it){ return it.val>0&&it.cls!=="dep"&&(!solo||it.cls==="fiat")?s+it.val:s; },0); }
  function enTiempo(m){   // «3 semanas», «7 meses y medio», «1 año y 3 meses», «12 años»
    var e=Math.floor(m), a=Math.floor(m/12), q=Math.floor(m%12), d=Math.floor(m*30.44);
    if(m<1) return d<14?pl(d,"día","días"):pl(Math.floor(d/7),"semana","semanas");
    if(m<12) return pl(e,"mes","meses")+(m-e>=.45?" y medio":"");
    return a>=60?"Toda la vida":pl(a,"año","años")+(q&&a<10?" y "+pl(q,"mes","meses"):"");
  }
  function vidaHasta(m){ var d=vidaFin(m); return MONTHS[d.getMonth()]+" de "+d.getFullYear(); }
  function vida(b){   // {m: meses, g: gasto al mes, d: dinero}, o null si aún no se puede saber
    var g=gastoMedio(), d=vidaDin(b,false); if(!(g>0)||!(d>0)||b.miss) return null; return {m:d/g,g:g,d:d}; }

  function vidaFin(m){ var d=new Date(); d.setDate(d.getDate()+Math.floor(Math.min(m,720)*30.44)); return d; }
  // un sol por mes, de hoy al día en que se acaba: este mes, lo que queda de él, y el último, hasta ese día
  function soles(m){
    var hoy=new Date(), n=daysIn(ym()), left=n-hoy.getDate(), ini=left<8?addMonths(ym(),1):ym(), y0=+ini.slice(0,4), i0=+ini.slice(5)-1, z=vidaFin(m), ya=left<8?0:(hoy.getDate()-1)/n,
      fin=(z.getFullYear()-y0)*12+z.getMonth()+z.getDate()/daysIn(ym(z)), filas=Math.min(8,Math.max(2,Math.floor((fin-.001)/12)+1)), r, c, h='<span></span>'+["E","F","M","A","M","J","J","A","S","O","N","D"].map(function(x){ return '<span class="mi">'+x+'</span>'; }).join("");
    for(r=0;r<filas;r++){ h+='<span class="yr">'+(y0+r)+'</span>'; for(c=0;c<12;c++){ var k=r*12+c, a=k===i0?ya:0, f=Math.max(0,Math.min(1,fin-k)), todo=f-a>.96;
      h+=k<i0?'<span></span>':'<i>'+(todo?'':'<svg><use href="#i-sol"/></svg>')+(f-a>.04?'<svg class="on"'+(todo?'':' style="clip-path:inset(0 '+(100-f*100).toFixed(0)+'% 0 '+(a*100).toFixed(0)+'%)"')+'><use href="#i-sol"/></svg>':'')+'</i>'; } }
    var mas=Math.floor((fin-.001)/12)+1-filas;
    return '<div class="soles" role="img" aria-label="'+esc(enTiempo(m))+' cubiertos">'+h+'</div>'+(mas>0?'<p class="muted smas">'+(m>=720?"y todos los que vengan":"y "+pl(mas,"año","años")+" más")+'</p>':'');
  }
  function pgVida(){
    if(state.priv){ revealAmounts(pgVida); return; }
    vdG=0; openPg({k:"vida",t:"Sin trabajar",draw:drawVida});
  }
  function drawVida(box,primera){
    var b=book(), V=vida(b); if(!V){ box.innerHTML='<p class="lead">'+(b.miss?"Cuando lleguen los precios verás cuánto tiempo podrías vivir con lo que tienes.":"Con un mes entero de gastos y lo que tienes en Cartera verás cuánto tiempo podrías vivir sin trabajar.")+'</p>'; return; }
    var efe=vidaDin(b,true), hay2=efe>0&&efe<V.d*.995, fijos=gFixed(ym()).reduce(function(s,x){ return s+x.v; },0), paso=V.g>4000?50:10;
    var mn=Math.max(paso,Math.floor(Math.min(fijos||V.g*.4,V.g*.75)/paso)*paso), mx=Math.ceil(V.g*2/paso)*paso, siempre=(Math.round(V.g/paso)*paso-mn)/(mx-mn)*100, gm=guardaMedio(), norm=Math.round(V.g/paso)*paso;
    vdV={g:V.g,p:paso,n:norm}; vdPinta=pinta;   // si llegan precios nuevos con la página abierta, los controles usan los de ahora
    if(primera||!$("vdR")){
      box.innerHTML='<div class="vd-h"><img src="img/tumbona.webp" alt=""><div class="big" id="vdB"></div><p class="chg" id="vdS"></p></div>'+
        (hay2?'<div class="seg" id="vdSeg" role="group" aria-label="Con qué dinero"><button type="button" data-v="0">Con todo</button><button type="button" data-v="1">Solo el efectivo</button></div>':'')+
        '<div id="vdSol"></div>'+
        '<div class="vd-r"><p><span>Gastando</span><b id="vdV"></b></p><input type="range" class="rango" id="vdR" min="'+mn+'" max="'+mx+'" step="'+paso+'" aria-label="Lo que gastarías al mes"><button type="button" class="tlink" id="vdN" style="--x:'+siempre.toFixed(1)+'%">lo de siempre</button></div>'+
        '<div id="vdF"></div><p class="muted">Cuenta redonda: sin intereses, impuestos ni subidas de precio.</p>';
      var r=$("vdR"); r.value=Math.round((vdG||V.g)/paso)*paso;
      r.addEventListener("input",function(){ var a=Math.floor(vdM); vdG=+r.value; if(Math.abs(vdG-vdV.g)<vdV.p*1.5){ vdG=0; r.value=vdV.n; } vdPinta(); if(Math.floor(vdM)!==a) toque("paso"); });
      $("vdN").addEventListener("click",function(){ vdG=0; r.value=vdV.n; vdPinta(); toque(); });
      box.querySelectorAll("#vdSeg button").forEach(function(x){ x.addEventListener("click",function(){ vdSolo=x.dataset.v==="1"; vdPinta(); toque(); }); });
    }
    function pinta(){
      var solo=vdSolo&&hay2, d=solo?efe:V.d, g=vdG||V.g, m=vdM=d/g, rg=$("vdR");
      $("vdB").textContent=enTiempo(m); $("vdS").textContent=(m>=720?"sin trabajar":"sin trabajar, hasta "+vidaHasta(m)); fitBig($("vdB"));
      box.querySelectorAll("#vdSeg button").forEach(function(x){ x.setAttribute("aria-pressed",String((x.dataset.v==="1")===solo)); });
      $("vdSol").innerHTML=soles(m); $("vdV").textContent=money(g,0)+" al mes"; rg.style.setProperty("--p",((+rg.value-mn)/(mx-mn)*100).toFixed(1)+"%"); rg.setAttribute("aria-valuetext",money(g,0)+": "+enTiempo(m)); $("vdN").classList.toggle("ya",!vdG);
      // lo que da cada euro que se guarda y lo que falta para la siguiente marca
      var h="", dias=Math.floor(Math.max(0,gm)/g*30.44), meta=[3,6,12,18,24,36,48,60,84,120,180,240,360,480,720].filter(function(x){ return x>m+.02; })[0];
      if(dias>0) h+=statRow("Cada mes que guardas","+"+(dias<45?pl(dias,"día","días"):enTiempo(gm/g)),money(gm,0)+" de media","up");
      var mas=d/Math.max(1,g-100)-m; if(g>250&&mas>.03) h+=statRow("Con 100 € menos al mes".replace("100 €",money(100,0)),"+"+enTiempo(mas),"","up");
      if(meta){ var f=meta*g-d; h+=statRow("Para llegar a "+(meta===18?"año y medio":enTiempo(meta)),money(f,0),gm>0&&f/gm<600?"A tu ritmo, en "+enTiempo(Math.max(1,f/gm)):""); }
      $("vdF").innerHTML='<div class="rstats">'+h+'</div>';
    }
    pinta();
  }
