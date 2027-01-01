  /* ---------- resumen del mes, en historias ----------
     Se abre desde Mi mes. Unas pocas pantallas con lo más interesante del mes; se pasan tocando (a la izquierda, atrás),
     avanzan solas y se paran mientras mantienes el dedo. */
  var story=$("story"), stSlides=[], stI=0, stDown=0;
  function stBar(label,v,max,c){ return '<div class="st-b '+c+'"><span>'+esc(label)+'</span><i style="width:'+Math.max(2,v/max*100).toFixed(1)+'%"></i><b>'+esc(money(v,0))+'</b></div>'; }
  // lo que se dibuja en el hueco de arriba: el mes en columnas, el logo del sitio en grande o la esfera del límite
  function stDias(t,n,last){ var mx=Math.max.apply(null,t.concat([1])), h="", i; for(i=1;i<=n;i++) h+='<i class="'+(i>last&&!(t[i]>0)?"f":t[i]===mx?"on":"")+'" style="height:'+(t[i]>0?Math.max(4,t[i]/mx*100):2).toFixed(1)+'%"></i>'; return '<span class="st-g">'+h+'</span>'; }
  function stLogo(g,c){ return '<span class="an-s">'+gIco(g,c,"lg")+'</span>'; }
  function storySlides(m){
    var M=gMonthData(m), isCur=m===ym(), n=daysIn(m), hoyD=isCur?new Date().getDate():n, last=diaSabido(m), pm=addMonths(m,-1), F=frente(m), P=F?F.p:mesHasta();   // last: hasta qué día se conoce
    var name=MONTHS[+m.slice(5)-1], pname=MONTHS[+pm.slice(5)-1], C=cumul(M,m), out=[];
    // 1 · el total
    var diff=(F?F.a.out:0)-P.out, may1=name.charAt(0).toUpperCase()+name.slice(1);
    out.push({c:"#EBC25E",o:stDias(C.day,n,last),k:may1+(last<hoyD?(last?", hasta el "+last:""):isCur?", hasta hoy":""),big:M.out,h:'<p class="st-s">gastados</p>'+
      (P.out>0?'<p class="st-l">'+(Math.abs(diff)<1?"Igual que en "+esc(pname):'<b>'+esc(money(Math.abs(diff),0))+(diff>0?" más":" menos")+'</b> que en '+esc(pname)+(F.d?" a estas alturas":""))+'</p>'+
        '<div class="st-bars">'+stBar(pname.slice(0,3),P.out,Math.max(F.a.out,P.out),"prev")+stBar(name.slice(0,3),F.a.out,Math.max(F.a.out,P.out),"cur")+'</div>':'')});
    // 2 · en qué
    var cats=Object.keys(M.byC).map(function(k){ return {c:gcat(k),v:M.byC[k]}; }).filter(function(x){ return x.v>0.005; }).sort(function(a,b){ return b.v-a.v; }).slice(0,4);
    if(cats.length) out.push({c:"#F1E9D8",k:"En qué se te va",h:'<ul class="st-cats">'+cats.map(function(x){ return '<li style="--c:'+x.c.c+'">'+gChip(x.c,"sm")+'<span class="n">'+esc(x.c.n)+'</span><b>'+esc(money(x.v,0))+'</b><i><u style="width:'+Math.min(x.v/Math.max(M.out,x.v)*100,100).toFixed(1)+'%"></u></i><small>'+esc(num(x.v/Math.max(M.out,x.v)*100,0))+' %</small></li>'; }).join("")+'</ul>'});
    // 3 · el más grande, sin el alquiler y lo que se paga todos los meses
    var fk=rachaFijos(m).k, big=M.items.filter(function(x){ return x.v>0&&fk[gKey(x.g.desc)||x.g.desc]==null; }).sort(function(a,b){ return b.v-a.v; })[0];
    if(big){ var bc=gcat(big.c); out.push({c:"#8DCFD1",o:stLogo(big.g,big.c),k:"Tu gasto más grande",big:big.v,h:'<div class="st-who"><p class="st-l">'+esc(gDesc(big.g))+'</p><p class="st-s">'+esc(dayLong(big.g.d))+'</p></div>'}); }
    // 4 · donde más veces
    var often=Object.keys(M.byM).map(function(k){ return M.byM[k]; }).filter(function(x){ return x.c>=2&&x.v>0; }).sort(function(a,b){ return b.c-a.c||b.v-a.v; })[0];
    if(often) out.push({c:"#FF9A82",o:stLogo((M.items.filter(function(x){ return (gKey(x.g.desc)||x.g.desc)===(gKey(often.n)||often.n); })[0]||M.items[0]).g,(M.items.filter(function(x){ return (gKey(x.g.desc)||x.g.desc)===(gKey(often.n)||often.n); })[0]||M.items[0]).c),k:"Donde más has ido",h:'<p class="st-huge">'+often.c+'<small>veces</small></p><p class="st-l">'+esc(often.n1)+'</p><p class="st-s">'+esc(money(often.v,0))+' en total, unos '+esc(money(often.v/often.c,often.v/often.c<10?2:0))+' cada vez</p>'});
    // 5 · los días
    var t=C.day, quiet=0, top=1, i; for(i=1;i<=n;i++){ if(i<=last&&t[i]<=0.005) quiet++; if(t[i]>t[top]) top=i; }
    var first=(new Date(+m.slice(0,4),+m.slice(5)-1,1).getDay()+6)%7, dots="";
    for(i=0;i<first;i++) dots+='<span></span>';
    for(i=1;i<=n;i++){ var al=t[i]>0.005?Math.round(18+72*Math.sqrt(t[i]/Math.max(t[top],1))):0; dots+='<span class="d'+(i>last&&!al?" fut":!al?" q":al>=48?" hi":"")+'" style="--a:'+al+'%">'+i+'</span>'; }
    out.push({c:"#7FD0A4",k:"Los días",h:'<p class="st-huge">'+quiet+'<small>'+(quiet===1?"día sin gastar":"días sin gastar")+'</small></p><div class="st-days">'+dots+'</div>'+
      (t[top]>0?'<p class="st-s">El día que más: '+esc(dayName(m+"-"+String(top).padStart(2,"0")).toLowerCase())+', '+esc(money(t[top],0))+'</p>':'')});
    // 6 · tu dinero
    var inc=monthIncome(m)||0, S=sumFlows(monthFlows(m)), inv=S.in, free=inc+S.out-M.out-inv;
    if(inc>0){ var kept=Math.max(inc-M.out,0), base=Math.max(inc+S.out,M.out+inv);
      out.push({c:"#F1E9D8",k:"De lo que entró",h:'<p class="st-huge">'+num(Math.min(kept/inc*100,100),0)+' %<small>lo sigues teniendo</small></p>'+
        '<div class="mbar"><i class="sp" style="width:'+(M.out/base*100).toFixed(1)+'%"></i><i class="iv" style="width:'+(inv/base*100).toFixed(1)+'%"></i></div>'+
        '<ul class="st-dl"><li><i class="sp"></i>Gastado<b>'+esc(money(M.out,0))+'</b></li><li><i class="iv"></i>Invertido<b>'+esc(money(inv,0))+'</b></li>'+(S.out>0?'<li><i class="fr"></i>Sacado de inversión<b>'+esc(money(S.out,0))+'</b></li>':'')+'<li><i class="fr"></i>Libre<b>'+esc(money(free,0))+'</b></li></ul>'}); }
    // 7 · cómo acaba
    var lim=gLimFor(m), left=lim-M.out, fcs=isCur?gForecast(m,M,gFixed(m)):null, fr=fcs?left-fcs.pend:0;   // la misma cuenta que arriba en Mi mes: sin los fijos que faltan
    out.push({c:lim&&left<0?"#FF8E86":"#EBC25E",o:lim?'<span class="esf st-e"></span>':"",e:lim?{n:n,d:hoyD,p:M.out/lim,c:"var(--ink)",v:num(M.out/lim*100,0)+" %",s:"del límite"}:null,k:isCur?"Lo que queda":"Cómo acabó",h:(lim?
      '<p class="st-huge">'+esc(money(Math.abs(left),0))+'<small>'+(left<0?"por encima del límite":isCur?"te quedan":"te sobraron")+'</small></p>'+(fr>0&&n>hoyD&&last===hoyD?'<p class="st-s">'+esc(money(fr/(n-hoyD+1),fr/(n-hoyD+1)<10?2:0))+' al día hasta fin de mes</p>':''):
      '<p class="st-l">'+pl(M.items.length,"gasto","gastos")+' en '+esc(name)+'</p><p class="st-s">Pon un límite en Mi mes para saber cómo vas.</p>')+
      '<button type="button" class="btn primary" data-stx>Cerrar</button>'});
    return out;
  }
  function stShow(i){
    stI=Math.max(0,Math.min(stSlides.length-1,i));
    var s=stSlides[stI], body=$("stBody");
    story.style.setProperty("--sc",s.c); story.classList.toggle("osc",!!s.d);
    body.innerHTML='<div class="st-slide'+(s.o||!s.k?"":" sin")+'">'+(s.k?'<p class="st-k">'+esc(s.k)+'</p>':'')+(s.o?'<div class="st-o" aria-hidden="true">'+s.o+'</div>':'')+(s.big!=null?'<p class="st-big"></p>':'')+s.h+'</div>';
    if(s.big!=null) bigMoney(body.querySelector(".st-big"),s.big);
    body.querySelectorAll(".spr").forEach(function(e){ cuadro(e,+e.dataset.f,5,e.classList.contains("pt")?3:2); }); if(s.e) esfera(body.querySelector(".st-e"),s.e);
    var x=body.querySelector("[data-stx]"); if(x) x.addEventListener("click",function(){ story.close(); });
    $("stProg").innerHTML=stSlides.map(function(_,k){ return '<i class="'+(k<stI?"done":k===stI?"on":"")+'"><b></b></i>'; }).join("");
    var on=$("stProg").querySelector(".on b"); if(on&&!REDUCED&&stI<stSlides.length-1) on.addEventListener("animationend",function(){ stShow(stI+1); });
  }
  function openStory(m,hace){   // hace: las historias (las del mes, si no se dice; las del año, 12c-ano.js)
    if(state.priv){ revealAmounts(function(){ openStory(m,hace); }); return; }
    stSlides=(hace||storySlides)(m); if(!stSlides.length) return; story.setAttribute("aria-label",hace?"Resumen del año":"Resumen del mes"); story.classList.remove("hold"); stShow(0); if(!story.open) story.showModal(); linesTick();
  }
  $("storyBtn").addEventListener("click",function(){ openStory(gMonth); });
  $("stX").addEventListener("click",function(){ story.close(); });
  story.addEventListener("close",function(){ $("stBody").innerHTML=""; linesTick(); });
  $("stBody").addEventListener("pointerdown",function(e){ if(e.target.closest("button")) return; stDown=Date.now(); story.classList.add("hold"); });
  $("stBody").addEventListener("pointerup",function(e){ if(!stDown) return; var dt=Date.now()-stDown; stDown=0; story.classList.remove("hold");
    if(dt<300) stShow(e.clientX<window.innerWidth/3?stI-1:stI+1); });
  $("stBody").addEventListener("pointercancel",function(){ stDown=0; story.classList.remove("hold"); });
  story.addEventListener("keydown",function(e){ if(e.key==="ArrowRight") stShow(stI+1); else if(e.key==="ArrowLeft") stShow(stI-1); });
