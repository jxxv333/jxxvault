  /* ---------- pintar todo ---------- */
  function render(){
    if($("setv").open) renderSettings();
    var sb=$("setBtn"), due=bkDue(); sb.classList.toggle("due",due); sb.setAttribute("aria-label",due?"Ajustes (copia de seguridad pendiente)":"Ajustes");
    ["EUR","USD"].forEach(function(c){$("cur-"+c).setAttribute("aria-pressed",String(c===state.cur))});
    document.body.classList.toggle("priv",state.priv);
    var pb=$("privBtn"); pb.setAttribute("aria-pressed",String(state.priv)); pb.setAttribute("aria-label",state.priv?"Mostrar importes":"Ocultar importes");
    pb.querySelector("use").setAttribute("href",state.priv?"#i-eyeoff":"#i-eye");
    snapshot();
    renderCartera(); renderAnalisis(); renderGastos(); renderAuto(); renderIngresos(); renderEvol(); renderSources(); foldAll(); tkBackupRow(); auraSet(); pgDraw();
  }
  // al cambiar de pestaña, el contenido entra de golpe con un desplazamiento corto desde el lado hacia el que vas
  function tabAnim(t,from){
    var main=$("tab-"+t), d=TABS.indexOf(t)-TABS.indexOf(from); if(!main||REDUCED||!d) return;
    main.classList.remove("anim-in"); main.style.setProperty("--tx",(d>0?14:-14)+"px"); void main.offsetWidth; main.classList.add("anim-in");
    main.addEventListener("animationend",function done(ev){ if(ev.target!==main) return; main.removeEventListener("animationend",done); main.classList.remove("anim-in"); });
  }
  function showTab(t){
    if(TABS.indexOf(t)<0) t="cartera";
    var from=state.tab; pgCierra();
    state.tab=t;   // no se guarda: la app se abre siempre en Mi mes, y cifrar años de gastos en cada cambio de pestaña se nota
    TABS.forEach(function(x){ $("tab-"+x).hidden=x!==t; });
    document.querySelectorAll(".tabbar [data-tab]").forEach(function(b){ if(b.dataset.tab===t) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current"); });
    window.scrollTo(0,0); onScroll(); auraSet();
    if(t==="analisis") renderAnalisis();
    if(t==="gastos") renderGastos();
    if(t==="ingresos") renderIngresos();
    if(t==="cartera") cajaEntra();
    fitBigs();
    foldAll(); tabAnim(t,from);
  }
  function renderSources(){
    var k=$("srcInfo"); if(!k) return;
    var euN=Object.keys(EU).length, e=euN?EU[Object.keys(EU)[0]]:null;
    k.innerHTML='<span class="k">Oro, plata, bitcoin y euro</span><span class="num">CoinGecko'+(market?", "+esc(dayClock(market.at)):"")+'</span>'+
      '<span class="k">Acciones de EE. UU.</span><span class="num">'+(state.fh?(stkErr==="key"?"Finnhub: clave no válida":"Finnhub, en directo"):NATIVE?"Yahoo, en directo":"Falta la clave de Finnhub")+'</span>'+
      '<span class="k">ETFs europeos</span><span class="num">'+(euN?"Yahoo, "+esc(when(e.t*1000)):(NATIVE?"Sin datos todavía":"Sin datos en la web"))+'</span>'+
      '<span class="k">Histórico del S&amp;P 500</span><span class="num">'+(HIST.SPY?(NATIVE?"Yahoo, desde ":"Desde ")+esc(dLabel(HIST.SPY.d[0],true)):(NATIVE?"Sin datos todavía":"Sin datos en la web"))+'</span>'+
      '<span class="k">Qué lleva cada ETF</span><span class="num">'+(Object.keys(FONDOS).length?(NATIVE?"Yahoo":"Yahoo, sin actualizar"):(NATIVE?"Sin datos todavía":"Sin datos en la web"))+'</span>'+
      '<span class="k">Logos e iconos</span><span class="num">Simple Icons, Arcticons (CC BY-SA 4.0), Font Awesome y Lucide</span>';
    $("keyVal").textContent=state.fh?(stkErr==="key"?"No válida":"Puesta"):NATIVE?"Opcional":"Falta";
    $("impVal").textContent=state.imp?shortDay(state.imp.at):"Sin importar";
  }

  /* ---------- precios de CoinGecko ---------- */
  function setStatus(s,t){$("status").dataset.s=s;$("statusText").textContent=t}
  function liveStatus(){ if(!market) return; var age=Date.now()-market.at;
    setStatus(age<150000?"live":"stale",(age<150000?"Precios de las ":"Último precio: ")+dayClock(market.at)) }
  function thin(arr){ if(!Array.isArray(arr)) return null; var out=[],step=Math.max(1,Math.floor(arr.length/48)); for(var i=0;i<arr.length;i+=step) out.push(arr[i]); if(out[out.length-1]!==arr[arr.length-1]) out.push(arr[arr.length-1]); return out; }
  /* Precio spot del oro y la plata: CoinGecko da cuánto vale un bitcoin en dólares y en onzas (XAU, XAG); al dividirlos sale la onza en dólares */
  var spotAt=0;
  function loadSpot(){
    if(Date.now()-spotAt<(market&&market.spot?5*60000:55000)) return; spotAt=Date.now();
    fetch("https://api.coingecko.com/api/v3/exchange_rates",{cache:"no-store"}).then(function(r){ if(!r.ok) throw new Error("http "+r.status); return r.json(); }).then(function(j){
      function v(c){ var x=j&&j.rates&&j.rates[c]; return x&&+x.value>0?+x.value:null; } var u=v("usd"), g=v("xau"), s=v("xag"); if(!u||!g||!s||!market) return;
      market.spot={gold:u/g,silver:u/s,at:Date.now()}; put(LS_MKT,market); render(); }).catch(function(){});
  }
  function load(){
    if(!started) return; loadEU(); loadStocks();
    if(inflight) return; inflight=true;
    var url=API+"?vs_currency=usd&ids="+COINS.map(function(a){return a.id}).concat([SPX_ID,FX_ID]).join(",")+"&sparkline=true&price_change_percentage=24h";
    if(!market) setStatus("loading","Buscando precios…");
    fetch(url,{cache:"no-store"}).then(function(r){
      if(r.status===429){var e=new Error("busy");e.busy=true;throw e}
      if(!r.ok) throw new Error("http "+r.status);
      return r.json();
    }).then(function(list){
      if(!Array.isArray(list)) throw new Error("formato");
      var by={}; list.forEach(function(c){by[c.id]={price:c.current_price,pct:c.price_change_percentage_24h,spark:thin(c.sparkline_in_7d&&c.sparkline_in_7d.price),t:Date.parse(c.last_updated)||null}});
      var fx=by[FX_ID]&&by[FX_ID].price, r=fx>0.5&&fx<2?fx:(market&&market.rate)||null; delete by[FX_ID];
      var sp0=market&&market.spot; market={base:"USD",at:Date.now(),rate:r,by:by}; if(sp0) market.spot=sp0; put(LS_MKT,market); liveStatus(); render(); loadSpot();
    }).catch(function(e){
      var have=!!market;
      if(e&&e.busy) setStatus(have?"stale":"error","CoinGecko pide esperar un poco. Reintento en un minuto.");
      else if(!navigator.onLine) setStatus(have?"stale":"error",have?"Sin conexión. Último precio: "+dayClock(market.at):"Sin conexión a internet.");
      else setStatus(have?"stale":"error",have?"CoinGecko no responde. Último precio: "+dayClock(market.at):"CoinGecko no responde. Reintento en un minuto.");
      renderCartera();
    }).then(function(){inflight=false});
  }
  function schedule(){ clearInterval(timer); timer=setInterval(function(){ if(!document.hidden) load(); },EVERY); }

