  /* ---------- el tarro ----------
     Un tarro de monedas junto al patrimonio: se llena según lo cerca que estás de la próxima meta, y cada moneda es del color de un tipo
     de activo, en la proporción que tienes. La meta la pone la app (la siguiente cifra redonda) o la persona (state.meta, en euros).
     T_POS: dónde queda cada moneda [x, y, giro, inclinación], de abajo arriba, calculado dejándolas caer. */
  var T_POS=[[49.4,114.7,-37,85],[74.7,114.7,-33,77],[36.9,114.7,88,70],[62.1,114.7,46,54],[87.3,113.2,28,70],[24.5,113.1,-46,58],[43.1,103.9,-1,76],[55.6,103.9,-7,60],[68.2,103.8,-2,70],[80.7,103.5,-69,76],[30.6,103.2,57,70],[17.5,103.1,11,56],[94.6,103,49,64],[61.8,93,-71,74],[49.3,92.9,-20,55],[87.1,92.9,2,91],[74.4,92.8,-19,53],[24,92.6,61,87],[36.8,92.6,41,57],[94.7,83,-39,57],[17.3,82.1,-34,91],[68.1,82.1,34,73],[80.8,82,-14,71],[55.6,82,-10,82],[42.9,81.9,-87,84],[30.2,81.8,51,46],[88.6,72.2,51,69],[74.4,71.2,21,45],[23.4,71.2,62,94],[61.9,71.2,72,57],[49.3,71.1,-60,63],[36.7,71.1,-4,95],[82.1,61.3,45,68],[94.7,61.2,-57,73],[29.9,60.5,19,95],[68.2,60.4,-33,49],[17.3,60.3,-6,93],[55.6,60.3,60,49],[43,60.2,14,81],[88.4,50.4,65,70],[75.9,50.4,-24,54],[36.3,49.6,74,78],[23.7,49.5,-65,73],[61.9,49.4,-28,77],[49.3,49.4,61,46],[94.7,39.6,11,89],[82.1,39.6,55,84],[69.5,39.5,-61,56],[42.6,38.7,44,84],[17.3,38.7,-73,81],[30,38.6,63,64],[55.5,38.5,-28,70],[88.4,28.7,-55,49],[75.8,28.6,4,85],[63.3,28.6,87,72],[48.9,27.8,82,89]];
  var T_PASOS=[1,1.5,2,2.5,3,4,5,6,7.5], tarroVisto=false;
  function metaAuto(v){ var p=100; for(;;){ for(var i=0;i<T_PASOS.length;i++) if(T_PASOS[i]*p>v+0.005) return T_PASOS[i]*p; p*=10; } }
  // {tot, meta, mia, f: lleno (0-1), l: [{k, name, c, v}] de más a menos}
  function tarro(){
    var by={}, tot=0, b=book(); b.items.forEach(function(it){ if(it.val>0){ by[it.cls]=(by[it.cls]||0)+it.val; tot+=it.val; } });
    var mia=state.meta>0?conv(state.meta,"EUR"):null, meta=mia||metaAuto(tot);
    return {tot:tot,falta:b.miss>0,meta:meta,mia:mia!=null,f:Math.min(1,tot/meta),l:CLASSES.filter(function(c){ return by[c.k]>0; }).map(function(c){ return {k:c.k,name:c.name,c:c.c,v:by[c.k]}; }).sort(function(a,z){ return z.v-a.v; })};
  }
  function tarroSVG(T,cae){
    var n=T.tot>0?Math.max(T.l.length,Math.round(T.f*T_POS.length)):0, out="", i=0, k=0, hasta=0, ac=0;
    T.l.forEach(function(x,z){ ac+=x.v; hasta=Math.max(k+1,z===T.l.length-1?n:Math.round(ac/T.tot*n)); for(;k<Math.min(hasta,n-(T.l.length-1-z));k++){
      var p=T_POS[k], ry=(7.4*p[3]/100).toFixed(1);
      out+='<g transform="translate('+p[0]+' '+p[1]+') rotate('+p[2]+')"><g'+(cae?' class="cae" style="animation-delay:'+(k*14)+'ms"':'')+'><g fill="var('+x.c+')"><ellipse cy="1.9" rx="7.4" ry="'+ry+'"/><ellipse cy="1.9" rx="7.4" ry="'+ry+'" fill="#0B0C10" opacity=".42"/><ellipse rx="7.4" ry="'+ry+'"/></g>'+
        '<ellipse rx="5" ry="'+(ry*0.66).toFixed(1)+'" fill="none" stroke="#0B0C10" stroke-opacity=".34" stroke-width="1"/></g></g>'; } });
    return '<svg class="tarro" viewBox="0 0 112 130" aria-hidden="true">'+out+
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="2.2" d="M27 13v5c0 4-19 5-19 19v66a22 22 0 0 0 22 22h52a22 22 0 0 0 22-22V37c0-14-19-15-19-19v-5"/><rect stroke-width="2.2" x="22" y="5" width="68" height="8" rx="4"/><path stroke-width="2.4" opacity=".5" d="M17 44v34M17 87v5"/></g></svg>';
  }
  function renderTarro(){
    var b=$("jar"), t=$("jarT"), T=tarro(), hay=T.tot>0; b.hidden=!hay; t.hidden=!hay||state.priv; b.closest(".stage").classList.toggle("tj",hay); b.closest(".stage").classList.toggle("tl",T.tot>=1e6);   // un millón no cabe al lado con la letra grande
    if(!hay) return;
    var cae=!tarroVisto&&state.tab==="cartera"&&!still(); if(state.tab==="cartera") tarroVisto=true;
    var v=T.l.map(function(x){ return x.k+Math.round(x.v/T.tot*56); }).join()+Math.round(T.f*56); if(b.dataset.v!==v){ b.dataset.v=v; b.innerHTML=tarroSVG(T,cae); }
    b.setAttribute("aria-label","Tu tarro"+(state.priv?"":", al "+Math.round(T.f*100)+" % de la meta"));
    t.textContent=T.f>=1?"Meta cumplida: "+money(T.meta,0):"Faltan "+money(T.meta-T.tot,0)+" para "+money(T.meta,0);
    // al pasar una cifra redonda por primera vez, se dice; la primera vez que se ve el tarro solo se apunta
    var e=conv(1,"EUR"), u=T.mia||!e?0:Math.round(T.meta/e); if(state.cur!=="EUR"||!u||T.falta||state.tab!=="cartera"||state.priv) return;   // sin todos los precios, el total aún no es el de verdad
    if(state.metaV&&u>state.metaV) toast("Has llenado el tarro de "+money(state.metaV,0)+". Ahora, a por "+money(u,0)+".");
    if(u>state.metaV){ state.metaV=u; save(); }
  }
  function openTarro(){
    if(state.priv){ revealAmounts(openTarro); return; }
    var T=tarro(), f=openSheet({title:"Tu tarro",saveLabel:"Guardar",
      body:'<div class="tarro-g">'+tarroSVG(T,!still())+'</div><p class="lead">'+(T.f>=1?'Has llegado a tu meta de <b>'+esc(money(T.meta,0))+'</b>.':'Llevas <b>'+esc(money(T.tot,0))+'</b> de '+esc(money(T.meta,0))+', el '+esc(num(T.f*100,0))+' %.')+'</p>'+
        '<ul class="tarro-l">'+T.l.map(function(x){ return '<li><i style="background:var('+x.c+')"></i><span>'+esc(x.name)+'</span><small>'+esc(peso(x.v/T.tot*100))+'</small><b>'+esc(money(x.v,0))+'</b></li>'; }).join("")+'</ul>'+
        '<div class="fl"><label for="jr-v">Tu meta</label><div class="field"><input id="jr-v" inputmode="decimal" autocomplete="off" placeholder="'+esc(num(metaAuto(T.tot/(conv(1,"EUR")||1)),0))+'"><span class="unit">€</span></div>'+
        '<p class="hint2">Vacía, la app pone la siguiente cifra redonda.</p></div>',
      onSave:function(fm){ var s=fm.querySelector("#jr-v").value.trim(), v=s?parseNum(s):0; if(v===null||!isFinite(v)||v<0) return "Escribe tu meta, por ejemplo 50.000, o déjala vacía."; state.meta=Math.round(v*100)/100; save(); render(); }});
    if(state.meta>0) f.querySelector("#jr-v").value=fmtIn(state.meta,2);
  }
  $("jar").addEventListener("click",openTarro); $("jarT").addEventListener("click",openTarro);
