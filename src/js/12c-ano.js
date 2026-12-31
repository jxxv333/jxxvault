  /* ---------- tu año, en historias ----------
     Del 15 de diciembre al 31 de enero sale en Mi mes, y siempre desde «Gasto por meses». Usa el mismo diálogo que el resumen del mes (12b).
     Una pantalla sin datos no sale. */
  function anoDe(){ var m=ym(), y=+m.slice(0,4); return m.slice(5)==="01"?String(y-1):m.slice(5)==="12"&&new Date().getDate()>=15?String(y):""; }
  function anoMeses(y){ var s={}; state.gastos.forEach(function(g){ if(g.d.slice(0,4)===y&&g.k==="out"&&!gInv(g)) s[g.d.slice(5,7)]=1; }); return Object.keys(s).sort(); }
  function cifras(t){ return '<span class="cifs" role="img" aria-label="'+esc(t)+'">'+t.split("").map(function(c,i){ return '<i class="spr cif" data-f="'+c+'" style="--i:'+i+'"></i>'; }).join("")+'</span>'; }
  function anoDatos(y){
    var A={y:y,out:0,n:0,mes:[],cat:{},sit:{},dias:{},sem:[0,0,0,0,0,0,0],caro:null,prim:"",ult:""}, L=[], i;
    for(i=0;i<12;i++) A.mes.push(0);
    state.gastos.forEach(function(g){ if(g.d.slice(0,4)!==y||g.k==="in"||gInv(g)) return; var c=gCat(g), v=gVal(g); if(c==="excl") return;
      A.out+=v; A.mes[+g.d.slice(5,7)-1]+=v; A.cat[c]=(A.cat[c]||0)+v; A.prim=g.d; if(!A.ult) A.ult=g.d; A.dias[g.d]=(A.dias[g.d]||0)+v;
      if(v>0){ A.n++; L.push({g:g,c:c,v:v}); var k=gClave(g), s=A.sit[k]=A.sit[k]||{k:k,g:g,c:c,v:0,n:0,d:{},imp:{}}; s.v+=v; if(!s.d[g.d]){ s.d[g.d]=1; s.n++; } s.imp[g.d.slice(0,7)]=v; } });
    // lo que se paga todos los meses (alquiler, móvil…) no es «lo más caro» ni un día de compras: ya se sabe
    function fijo(s){ var m=Object.keys(s.imp); if(m.length<3||s.n>m.length*1.4) return false; var a=m.map(function(x){ return s.imp[x]; }); return Math.max.apply(null,a)<Math.min.apply(null,a)*1.35; }
    Object.keys(A.sit).forEach(function(k){ A.sit[k].fijo=fijo(A.sit[k]); });
    L.forEach(function(x){ if(A.sit[gClave(x.g)].fijo) return; if(!A.caro||x.v>A.caro.v) A.caro=x; A.sem[(dDate(x.g.d).getDay()+6)%7]+=x.v; });
    A.hasta=[bancoHasta(),y+"-12-31"].sort()[0]; if(A.ult>A.hasta) A.hasta=A.ult;   // los días que aún no se han traído del banco no son días sin gastar
    A.desde=A.prim.slice(5,7)==="01"?y+"-01-01":A.prim;
    return A;
  }
  function anoSlides(y){
    var A=anoDatos(y), out=[], ms=anoMeses(y), hoy=ym(), INI=["E","F","M","A","M","J","J","A","S","O","N","D"]; if(!ms.length) return out;
    var sitios=Object.keys(A.sit).length, nm=function(i){ return MONTHS[i]; }, comp=A.mes.map(function(v,i){ return v>0&&casi1(y+"-"+String(i+1).padStart(2,"0"))?i:-1; }).filter(function(i){ return i>-1; });   // meses enteros
    function casi1(k){ return k<hoy?mesEntero(k):k===hoy&&diaSabido(k)>=28; }   // este vale desde el 28
    // la portada
    out.push({c:"#0F5560",d:1,k:"",h:'<div class="an-p">'+cifras(y)+'<p class="st-l">Tu año, en un minuto</p><p class="st-s">'+esc(num(A.n,0))+' gastos en '+esc(num(sitios,0))+' sitios'+(ms[0]!=="01"?", desde "+esc(nm(+ms[0]-1)):"")+'</p></div>'});
    // lo gastado, mes a mes
    var mx=Math.max.apply(null,A.mes), caro=-1, bar=-1; comp.forEach(function(i){ if(caro<0||A.mes[i]>A.mes[caro]) caro=i; if(bar<0||A.mes[i]<A.mes[bar]) bar=i; });
    out.push({c:"#EBC25E",o:stObj("torres"),k:"Has gastado",big:A.out,h:'<p class="st-l">'+(comp.length>1?'<b>'+esc(money(comp.reduce(function(s,i){ return s+A.mes[i]; },0)/comp.length,0))+'</b> al mes, de media':"")+'</p><div class="st-12">'+A.mes.map(function(v,i){ return '<span class="'+(i===caro?"mx":"")+'"><i style="height:'+(v>0?Math.max(3,v/mx*100):0).toFixed(1)+'%;--i:'+i+'"></i><b>'+INI[i]+'</b></span>'; }).join("")+'</div>'+
      (comp.length>2?'<p class="st-s">El mes más caro, '+nm(caro)+': '+esc(money(A.mes[caro],0))+'. El que menos, '+nm(bar)+': '+esc(money(A.mes[bar],0))+'</p>':'')});
    // en qué
    var cats=Object.keys(A.cat).map(function(k){ return {c:gcat(k),v:A.cat[k]}; }).filter(function(x){ return x.v>0.5; }).sort(function(a,z){ return z.v-a.v; }).slice(0,5);
    if(cats.length>1) out.push({c:"#F1E9D8",o:'<i class="spr sobre" data-f="1"></i>',k:"En qué se ha ido",h:'<ul class="st-cats an">'+cats.map(function(x){ var p=x.v/Math.max(A.out,x.v)*100; return '<li><span class="n">'+esc(x.c.n)+'</span><b>'+esc(money(x.v,0))+'</b><i><u style="width:'+Math.min(p,100).toFixed(1)+'%"></u></i><small>'+esc(num(p,0))+' %</small></li>'; }).join("")+'</ul>'});
    // el sitio de siempre
    var S=Object.keys(A.sit).map(function(k){ return A.sit[k]; }).filter(function(s){ return !s.fijo&&s.k.charAt(0)!=="@"&&s.n>=5&&!gVago(s.g); }).sort(function(a,z){ return z.n-a.n||z.v-a.v; }), s0=S[0], span=Math.max(1,dayDiff(A.desde,A.hasta)+1);
    if(s0){ var cada=Math.round(span/s0.n); out.push({c:"#FF9A82",k:"Tu sitio de siempre",o:'<span class="an-s">'+gIco(s0.g,s0.c,"lg")+'</span>',h:'<p class="st-huge">'+s0.n+'<small>veces en '+esc(gDesc(s0.g))+'</small></p><p class="st-s">'+(cada<=1?"Casi todos los días":"Una vez cada "+cada+" días")+'. En total, '+esc(money(s0.v,0))+'</p>'+
      (S.length>2?'<ul class="st-dl an-t">'+S.slice(1,4).map(function(s){ return '<li>'+gIco(s.g,s.c,"sm")+'<span>'+esc(gDesc(s.g))+'</span><b>'+s.n+'</b></li>'; }).join("")+'</ul>':'')}); }
    // lo más caro
    if(A.caro&&A.n>=15) out.push({c:"#8DCFD1",o:'<i class="spr clip" data-f="2"></i>',k:"Lo más caro del año",big:A.caro.v,h:'<div class="st-who">'+gIco(A.caro.g,A.caro.c,"lg")+'<p class="st-l">'+esc(gDesc(A.caro.g))+'</p><p class="st-s">'+esc((A.caro.g.nt?A.caro.g.nt+". ":"")+may(diaTxtAno(A.caro.g.d)))+'</p></div>'});
    // los días sin gastar, con el año entero
    var q=0, rac=0, mej=0, mejF="", d, m, i, g12="";
    for(m=0;m<12;m++){ var mk=y+"-"+String(m+1).padStart(2,"0"), dn=daysIn(mk); g12+='<b>'+INI[m]+'</b>'; for(i=1;i<=31;i++){ d=mk+"-"+String(i).padStart(2,"0"); if(i>dn){ g12+='<span></span>'; continue; } var den=d>=A.desde&&d<=A.hasta, z=den&&!(A.dias[d]>0.005); g12+='<i class="'+(!den?"f":z?"q":"")+'"></i>'; if(z){ q++; rac++; if(rac>mej){ mej=rac; mejF=d; } } else rac=0; } }
    if(q>2) out.push({c:"#7FD0A4",k:"Días sin gastar",h:'<div class="st-ano">'+g12+'</div><p class="st-huge">'+q+'<small>'+(span>300?"de "+span+" días":"desde el "+esc(diaMes(A.desde)))+'</small></p>'+(mej>2?'<p class="st-l">'+(NUM[mej]?may(NUM[mej]):mej)+' seguidos</p><p class="st-s">Tu mejor racha: '+esc(deA(addDays(mejF,1-mej),mejF).replace(/ de \d{4}$/,""))+'</p>':'')});
    // el día de la semana que más pesa
    var st=A.sem.reduce(function(a,x){ return a+x; },0), w=A.sem.indexOf(Math.max.apply(null,A.sem)), WD=["lunes","martes","miércoles","jueves","viernes","sábados","domingos"];
    if(st>0&&A.n>=40) out.push({c:"#F1E9D8",o:stObj("cash"),k:"Cuando más gastas",h:'<p class="st-huge txt">Los '+WD[w]+'</p><div class="st-12 s7">'+A.sem.map(function(v,i){ return '<span class="'+(i===w?"mx":"")+'"><i style="height:'+Math.max(3,v/A.sem[w]*100).toFixed(1)+'%;--i:'+i+'"></i><b>'+"LMXJVSD".charAt(i)+'</b></span>'; }).join("")+'</div><p class="st-s">De media, '+esc(money(A.sem[w]/(span/7),0))+' cada '+WD[w].replace(/s$/,function(x){ return w>4?"":x; })+', sin contar los fijos</p>'});
    // lo que ha entrado y lo que se ha quedado
    var inc=0, gas=0, best=null; ms.forEach(function(x){ var k=y+"-"+x, e=monthIncome(k)||0; if(!(e>0)) return; inc+=e; gas+=A.mes[+x-1]; var r=e-A.mes[+x-1]; if(casi1(k)){ if(!best||r>best.r) best={r:r,i:+x-1}; } });
    if(inc>0){ var qd=inc-gas, base=Math.max(inc,gas); out.push({c:qd<0?"#FF8E86":"#EBC25E",o:stObj("hucha"),k:qd<0?"Has gastado de más":"Has guardado",big:Math.abs(qd),h:(qd>0?'<p class="st-l"><b>'+esc(num(qd/inc*100,0))+' %</b> de lo que ha entrado</p>':'')+
      '<div class="mbar"><i class="sp" style="width:'+(gas/base*100).toFixed(1)+'%"></i></div><ul class="st-dl"><li>Ha entrado<b>'+esc(money(inc,0))+'</b></li><li><i class="sp"></i>Has gastado<b>'+esc(money(gas,0))+'</b></li></ul>'+(best&&best.r>0&&ms.length>2?'<p class="st-s">Tu mejor mes, '+nm(best.i)+': '+esc(money(best.r,0))+'</p>':'')}); }
    // lo invertido, por tipo
    var F=sumFlows(monthFlows(y)), by=Object.keys(F.by).filter(function(k){ return F.by[k].in>0.5; }).sort(function(a,z){ return F.by[z].in-F.by[a].in; }).slice(0,5);
    if(F.in>1) out.push({c:"#8DCFD1",o:stObj("acc"),k:"Has invertido",big:F.in,h:'<ul class="st-dl an-i">'+by.map(function(k){ return '<li>'+fChip(k,"sm")+'<span>'+esc((FCL[k]||FCL.otro).name)+'</span><b>'+esc(money(F.by[k].in,0))+'</b></li>'; }).join("")+'</ul>'+(F.out>1?'<p class="st-s">Y has sacado '+esc(money(F.out,0))+'</p>':'')});
    // cuánto ha crecido todo
    var pts=points().filter(function(p){ return p.d.slice(0,4)===y; }), ant=points().filter(function(p){ return p.d<y+"-01-01"&&p.d>=(+y-1)+"-12-15"; }).pop(), p0=ant||pts[0], p1=pts[pts.length-1];
    if(p0&&p1&&dayDiff(p0.d,p1.d)>=60){ var v0=snapVal(p0.s,"total"), v1=snapVal(p1.s,"total"), dv=v1-v0; if(v0>0) out.push({c:dv<0?"#FF8E86":"#7FD0A4",o:cajaAbierta(),k:dv<0?"Tienes menos que en "+nm(+p0.d.slice(5,7)-1):"Tienes más que en "+(ant?"enero":nm(+p0.d.slice(5,7)-1)),big:Math.abs(dv),
      h:'<p class="st-l"><b>'+esc(pct(dv/v0*100,0))+'</b> en total</p><div class="st-bars">'+stBar("Antes",v0,Math.max(v0,v1),"prev")+stBar("Ahora",v1,Math.max(v0,v1),"cur")+'</div>'}); }
    // y para acabar, el tiempo que se ha ganado
    var V=vida(book()), sig=String(+y+1); out.push({c:"#0F5560",d:1,o:V?stObj("tumbona"):"",k:"",h:(V?'<p class="st-s">Con lo que tienes ahora podrías estar</p><p class="st-huge txt">'+esc(enTiempo(V.m))+'</p><p class="st-l">sin trabajar</p>':'')+'<div class="an-f"><span>A por</span>'+cifras(sig)+'</div><button type="button" class="btn primary" data-stx>Cerrar</button>'});
    return out;
  }
  function cajaAbierta(){ return '<span class="caja ab"><img src="img/caja.webp" alt="">'+Array.prototype.map.call($("caja").querySelectorAll("[data-c]"),function(e){ return e.hidden?"":'<img src="'+e.getAttribute("src")+'" alt="">'; }).join("")+'<i class="spr pt" data-f="13"></i></span>'; }
  function diaTxtAno(d){ return dDate(d).toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}).replace(",",""); }
  function openAno(y){ openStory(y,anoSlides); if(story.open&&state.anoV!==y&&y===anoDe()){ state.anoV=y; save(); renderGastos(); foldAll(); } }
  function pintaAno(){   // en Mi mes: el rótulo de latón la primera vez; ya visto, un enlace
    var y=anoDe(), ok=y&&(gMonth===ym()||gMonth===y+"-12")&&anoMeses(y).length>=3, b=$("anoBtn"), l=$("anoLnk"), visto=state.anoV===y;
    b.hidden=!ok||visto; l.hidden=!ok||!visto; if(!ok) return; l.textContent="Tu "+y;
    if(!visto&&b.dataset.y!==y){ b.dataset.y=y; b.querySelector(".cb").innerHTML=cifras(y); b.querySelectorAll(".cif").forEach(function(e){ cuadro(e,+e.dataset.f,5,2); }); b.setAttribute("aria-label","Tu "+y+" en historias"); }
  }
  $("anoBtn").addEventListener("click",function(){ openAno(anoDe()); });
  $("anoLnk").addEventListener("click",function(){ openAno(anoDe()); });
