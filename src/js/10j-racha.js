  /* ---------- la racha ----------
     Días seguidos sin pasarte de lo que puedes gastar al día: el límite del mes menos los fijos, repartido entre sus días (o, sin límite, lo que
     gastabas de media en los tres meses anteriores). Los recibos y suscripciones no cuentan: no se eligen cada día. Solo cuentan los días
     acabados que se conocen (bancoHasta); hoy va aparte. */
  var RACHA_M=12;   // se mira un año
  function rachaFijos(m){ return deUna("rf"+m,function(){ var k={}, v=0; gFixed(m).forEach(function(x){ k[x.k]=x.v; if(x.toca) v+=x.v; }); return {k:k,v:v}; }); }
  function rachaDias(m){   // lo variable de cada día
    return deUna("rd"+m,function(){ var F=rachaFijos(m), t=[], i, n=daysIn(m); for(i=0;i<=n;i++) t[i]=0;
      gMonthData(m).items.forEach(function(it){ var g=it.g, k=gKey(g.desc)||g.desc, f=F.k[k]; if(g.rec||f!=null&&(!MULTI.test(k)||Math.abs(it.v-f)<=f*.25)) return; t[Math.min(+g.d.slice(8),n)]+=it.v; });
      return t; }); }
  function rachaTope(m){ return deUna("rt"+m,function(){   // cuánto se puede gastar al día ese mes; null si no hay con qué decirlo
    var lim=gLimFor(m), n=daysIn(m), s=0, d=0, i, k; if(lim){ var q=(lim-rachaFijos(m).v)/n; return q>.5?q:null; }
    for(i=1;i<=3;i++){ k=addMonths(m,-i); if(!mesEntero(k)||!delMes(k).length) continue; rachaDias(k).forEach(function(v){ s+=v; }); d+=daysIn(k); }
    return d&&s>0?s/d:null; }); }
  function racha(){ return deUna("racha",function(){
    var hoy=dayKey(Date.now()), cur=ym(), sab=bancoHasta(), fin=sab>=addDays(hoy,-3)?addDays(hoy,-1):sab, ini=primerDia(), m=addMonths(cur,1-RACHA_M), R={d:{},n:0,mej:0,mejF:"",hoy:hoy,fin:fin,tope:rachaTope(cur),gas:rachaDias(cur)[+hoy.slice(8)]||0}, c=0, i;
    if(ini.slice(0,7)>m) m=ini.slice(0,7);
    for(;m<=cur;m=addMonths(m,1)){ var t=rachaTope(m), v=rachaDias(m), n=daysIn(m);
      for(i=1;i<=n;i++){ var d=m+"-"+String(i).padStart(2,"0"); if(d<ini||d>fin) continue; if(t==null){ c=0; continue; }
        var ok=v[i]<=t+.005; R.d[d]={v:v[i],ok:ok,t:t}; c=ok?c+1:0; if(c>R.mej){ R.mej=c; R.mejF=d; } } }
    R.n=c; R.viva=R.tope!=null&&R.gas<=R.tope+.005; R.hay=Object.keys(R.d).length>=3&&R.tope!=null; return R; }); }
  function rachaCasa(R,d){ var x=R.d[d]; return d===R.hoy?"hoy"+(R.viva?"":" no"):!x?"":x.ok?(x.v>.005?"si":"si q"):"no"; }
  function rachaHoy(R){ return R.fin<addDays(R.hoy,-1)?"Hasta el "+diaMes(R.fin):!R.viva?"Hoy te has pasado":"Hoy te quedan "+money(R.tope-R.gas,R.tope-R.gas<10?2:0); }
  function renderRacha(){
    var el=$("rCard"), R=gMonth===ym()&&state.gastos.length?racha():null; el.hidden=!R||!R.hay; if(el.hidden) return;
    var h="", i, d; for(i=20;i>=0;i--){ d=addDays(R.hoy,-i); h+='<i class="'+rachaCasa(R,d)+'"></i>'; }
    el.innerHTML='<div class="card-h"><h2>Racha</h2><span class="hv" id="rN">'+esc(pl(R.n,"día","días"))+'</span></div><button type="button" class="rbt" aria-label="Ver la racha"><span class="rs" aria-hidden="true">'+h+'</span><span class="rl"><span id="rHoy">'+esc(rachaHoy(R))+'</span><span>'+(R.mej>R.n?"Récord, "+esc(pl(R.mej,"día","días")):R.n>2?"Tu récord":"")+'</span></span></button>';
    el.querySelector(".rbt").addEventListener("click",pgRacha);
  }
  function pgRacha(){ var sel=""; openPg({k:"racha",t:"Racha",draw:function(box){
    var R=racha(), w=Math.min(560,window.innerWidth)-40-22, n=Math.max(12,Math.min(30,Math.floor((w+3)/20))), hoy=dDate(R.hoy), lun=addDays(R.hoy,-((hoy.getDay()+6)%7)-7*(n-1)), h="", ms="", i, j, d, a=null, cm=ym(), dm=0, om=0;
    for(i=0;i<n;i++){ d=addDays(lun,i*7); var k=addDays(d,6).slice(0,7); ms+='<small>'+(k!==a&&(i||addDays(d,6).slice(8)>"13")?MONTHS[+k.slice(5)-1].slice(0,3):"")+'</small>'; if(k!==a) a=k;
      for(j=0;j<7;j++){ var x=addDays(d,j); h+=x>R.hoy?'<span></span>':'<button type="button" class="'+rachaCasa(R,x)+(x===sel?" sel":"")+'" data-d="'+x+'" tabindex="-1" aria-label="'+esc(diaMes(x))+'"'+(R.d[x]||x===R.hoy?"":" disabled")+'></button>'; } }
    if(R.fin.slice(0,7)<cm) cm=R.fin.slice(0,7);   // el día 1 todavía no hay ninguno de este mes
    Object.keys(R.d).forEach(function(k){ if(k.slice(0,7)===cm){ dm++; if(R.d[k].ok) om++; } });
    var s=sel?R.d[sel]||{v:R.gas,ok:R.viva,t:R.tope}:null;
    box.innerHTML='<div class="pg-fig"><p class="hl">'+(R.n?"Sin pasarte":"Ayer te pasaste")+'</p><div class="big">'+R.n+'<span class="dec"> '+(R.n===1?"día":"días seguidos")+'</span></div><p class="chg">'+esc(rachaHoy(R))+'</p></div>'+
      '<div class="kpis tres"><div class="kpi"><span class="k">Récord</span><span class="v">'+esc(pl(R.mej,"día","días"))+'</span><span class="hint">'+(R.mejF?esc(R.mej===R.n?"es la de ahora":"hasta el "+dShort(R.mejF)):"")+'</span></div><div class="kpi"><span class="k">'+esc(may(MONTHS[+cm.slice(5)-1]))+'</span><span class="v">'+(dm?om+" de "+dm:"—")+'</span><span class="hint">días dentro</span></div><div class="kpi"><span class="k">Al día</span><span class="v">'+esc(money(R.tope,R.tope<100?2:0))+'</span><span class="hint">'+(gLimFor(ym())?"sin los fijos":"tu media")+'</span></div></div>'+
      '<div class="rmap" style="--n:'+n+'"><span class="wd" aria-hidden="true"><small>L</small><small></small><small>X</small><small></small><small>V</small><small></small><small>D</small></span><span class="ms" aria-hidden="true">'+ms+'</span><div class="cs">'+h+'</div></div>'+
      '<div class="rley" aria-hidden="true"><span><i class="si q"></i>Sin gastar</span><span><i class="si"></i>Dentro</span><span><i class="no"></i>Te pasaste</span></div>'+
      '<div class="rdia" aria-live="polite">'+(s?'<span><b>'+esc(may(dDate(sel).toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}).replace(",","")))+'</b><small>'+esc(s.v>.005?money(s.v,2)+(s.ok?", dentro de "+money(s.t,0):", y el tope era "+money(s.t,0)):"Sin gastar")+'</small></span><button type="button" class="btn" data-ir>Ver el día</button>':'<span><small>Toca un día para ver lo que gastaste. Los recibos y suscripciones no cuentan.</small></span>')+'</div>';
    box.querySelectorAll(".rmap [data-d]").forEach(function(b){ b.addEventListener("click",function(){ sel=sel===b.dataset.d?"":b.dataset.d; toque("paso"); pgDraw(); }); });
    var ir=box.querySelector("[data-ir]"); if(ir) ir.addEventListener("click",function(){ var d=sel; pgCierra(); gMonth=d.slice(0,7); sMes=""; diaVer(d); if(state.tab!=="gastos") showTab("gastos"); else{ renderGastos(); foldAll(); } window.scrollTo(0,0); });
  }}); }
