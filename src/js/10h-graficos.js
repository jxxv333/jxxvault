  /* ---------- gráficos pequeños ----------
     Lo que cuenta cada cuadro de Análisis, la esfera de Mi mes y las cabeceras de las páginas. Todos salen de los datos y son de la misma
     familia: trazo fino, petróleo para lo de ahora, gris para lo demás, y el color de cada tipo de activo o categoría. Sin números dentro
     salvo los que hacen falta: la cifra va al lado, en texto. Los estilos, en graficos.css. */

  // columnas: una por mes; la elegida, en petróleo, y la raya de puntos es la media
  function gxBarras(v,sel,med,lab){ var mx=Math.max.apply(null,v.concat(med||0,1));
    return '<span class="gx gxb"><span class="pl">'+(med>0?'<u style="bottom:'+(med/mx*100).toFixed(1)+'%"></u>':'')+v.map(function(x,i){ return '<i class="'+(i===sel?"on":"")+(x>0?"":" no")+'" style="height:'+(x>0?Math.max(5,x/mx*100):0).toFixed(1)+'%"></i>'; }).join("")+'</span>'+
      (lab?'<span class="lb">'+lab.map(function(x,i){ return '<small'+(i===sel?' class="on"':'')+'>'+x+'</small>'; }).join("")+'</span>':'')+'</span>'; }
  // una barra que se llena, con la marca de por dónde va el mes: si la barra va por delante, se gasta deprisa
  function gxBala(p,t,c){ return '<span class="gx gxl"><i style="width:'+(Math.max(0,Math.min(1,p))*100).toFixed(1)+'%;background:'+(c||"var(--acc)")+'"></i>'+(t!=null?'<u style="left:'+(t*100).toFixed(1)+'%"></u>':'')+'</span>'; }
  // las categorías con presupuesto que peor van, cada una con su barra
  function gxFilas(l){ return '<span class="gx gxf">'+l.map(function(x){ return '<span>'+gChip(x.c,"sm")+'<i class="trk"><i style="width:'+Math.min(100,Math.max(0,x.r)*100).toFixed(1)+'%;background:'+(x.r>1?"var(--down)":x.c.c)+'"></i></i></span>'; }).join("")+'</span>'; }
  // media esfera, de 0 a 100 %
  function gxMedia(p,c){ var L=Math.PI*50, v=Math.max(0,Math.min(1,p||0)), i, t="";
    for(i=0;i<=10;i++){ var a=Math.PI*(1-i/10), r=i%5?60.5:59, s=i%5?63:64.5; t+='<path class="t'+(i%5?"":" g")+'" d="M'+(70+Math.cos(a)*r).toFixed(1)+' '+(68-Math.sin(a)*r).toFixed(1)+'L'+(70+Math.cos(a)*s).toFixed(1)+' '+(68-Math.sin(a)*s).toFixed(1)+'"/>'; }
    return '<svg class="gx gxm" viewBox="0 0 140 74" aria-hidden="true">'+t+'<path class="f" d="M20 68A50 50 0 0 1 120 68"/>'+(v>0?'<path class="v" style="stroke:'+(c||"var(--acc)")+'" d="M20 68A50 50 0 0 1 120 68" stroke-dasharray="'+(v*L).toFixed(1)+' '+(L+9).toFixed(1)+'"/>':'')+'</svg>'; }
  // el mes en una regla: lo que se cobra cada día y dónde estamos. l: [{d: día, v: importe, ya: cobrado}]
  function gxMes(n,hoy,l){ var mx=Math.max.apply(null,l.map(function(x){ return x.v; }).concat([1])), i, h="";
    for(i=1;i<=n;i++) h+='<s style="left:'+((i-.5)/n*100).toFixed(2)+'%"'+(i===1||i%5===0?' class="g"':'')+'></s>';
    return '<span class="gx gxt">'+h+l.map(function(x){ return '<i class="'+(x.ya?"ya":"")+'" style="left:'+((x.d-.5)/n*100).toFixed(2)+'%;height:'+Math.max(16,Math.sqrt(x.v/mx)*100).toFixed(0)+'%"></i>'; }).join("")+(hoy?'<u style="left:'+((hoy-.5)/n*100).toFixed(2)+'%"></u>':'')+'</span>'; }
  // dos o más líneas en la misma escala; l: [[números], …], c: sus colores
  function gxLineas(l,c){ var t=[].concat.apply([],l), a=Math.min.apply(null,t), z=Math.max.apply(null,t), k=(z-a)||1, n=Math.max.apply(null,l.map(function(x){ return x.length; }))-1||1, h='<span class="gx gxi"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
    l.slice().reverse().forEach(function(s,j){ var q=l.length-1-j; h+='<path style="stroke:'+c[q]+'" class="'+(q?"b":"a")+'" d="'+s.map(function(v,i){ return (i?"L":"M")+(i/n*100).toFixed(1)+" "+(96-(v-a)/k*92).toFixed(1); }).join("")+'"/>'; });
    return h+'</svg>'+l.map(function(s,q){ return '<b style="background:'+c[q]+';left:'+((s.length-1)/n*100).toFixed(1)+'%;top:'+(96-(s[s.length-1]-a)/k*92).toFixed(1)+'%"></b>'; }).join("")+'</span>'; }
  // a qué se dedica el dinero: un rectángulo por tipo, con el tamaño de lo que pesa. l: [{v, c: color}], de mayor a menor
  function gxMapa(l,prop){ var r={x:0,y:0,w:prop||2,h:1}, tot=l.reduce(function(s,x){ return s+x.v; },0)||1, q=l.map(function(x){ return {a:x.v/tot*r.w*r.h,c:x.c}; }), h="", W=r.w;
    function peor(f,lado){ var s=f.reduce(function(a,x){ return a+x.a; },0); return Math.max.apply(null,f.map(function(x){ var u=x.a/(s/lado), g=s/lado; return Math.max(u/g,g/u); })); }
    while(q.length){ var lado=Math.min(r.w,r.h), f=[q.shift()]; while(q.length&&peor(f.concat(q[0]),lado)<=peor(f,lado)) f.push(q.shift());
      var s=f.reduce(function(a,x){ return a+x.a; },0), g=s/lado, o=0;
      f.forEach(function(x){ var u=x.a/g, X=r.w>=r.h?r.x:r.x+o, Y=r.w>=r.h?r.y+o:r.y, A=r.w>=r.h?g:u, B=r.w>=r.h?u:g; o+=u; h+='<i style="left:'+(X/W*100).toFixed(2)+'%;top:'+(Y*100).toFixed(2)+'%;width:'+(A/W*100).toFixed(2)+'%;height:'+(B*100).toFixed(2)+'%"><b style="background:'+x.c+'"></b></i>'; });
      if(r.w>=r.h){ r.x+=g; r.w-=g; } else { r.y+=g; r.h-=g; } }
    return '<span class="gx gxq">'+h+'</span>'; }
  /* la autonomía, mes a mes: una casilla por mes desde el actual; las llenas son las que se pueden pagar. A partir de tres años, una por año */
  function gxPista(m){
    var hoy=new Date(), y0=hoy.getFullYear(), i0=hoy.getMonth(), anual=m>34, n=anual?Math.min(40,Math.max(5,Math.ceil(m/12)+1)):Math.max(12,Math.ceil(m)+2), ya=anual?m/12:m, h="", eje="", i;
    for(i=0;i<n;i++){ var f=Math.max(0,Math.min(1,ya-i)), k=(i0+i)%12; h+='<i class="'+(f>=1?"si":f>0?"si p":"")+(!anual&&i&&!k?" y":"")+'"'+(f>0&&f<1?' style="--f:'+(f*100).toFixed(0)+'%"':'')+'></i>';
      eje+=anual?(i===0||i===n-1||(n<=12?false:i%10===0&&i<n-3)?'<small style="left:'+(i/n*100).toFixed(1)+'%">'+(y0+i)+'</small>':''):i===0||(!k&&i>2&&i<n-1)?'<small style="left:'+(i/n*100).toFixed(1)+'%">'+(i?y0+Math.floor((i0+i)/12):MONTHS[i0].slice(0,3)+" "+y0)+'</small>':''; }
    return '<span class="gx gxp"><span class="cs">'+h+'</span><span class="ej">'+eje+'</span></span>';
  }

  /* La esfera de Mi mes: una marca por día (las pasadas, oscuras), el arco es la parte del límite que se ha gastado y la raya, por dónde va
     el mes: si el arco la adelanta, se gasta más deprisa de la cuenta. Se construye una vez por mes y después solo se mueve. */
  function esfera(el,o){   // {n: días, d: día elegido, p: parte gastada (null, no se dice), c: color, v: en grande, s: debajo}
    var L=2*Math.PI*43, i, h;
    if(el.dataset.n!==String(o.n)){ el.dataset.n=o.n; h='<svg viewBox="0 0 120 120" aria-hidden="true">';
      for(i=0;i<o.n;i++){ var a=(i+.5)/o.n*2*Math.PI-Math.PI/2; h+='<path class="t" d="M'+(60+Math.cos(a)*53.5).toFixed(2)+' '+(60+Math.sin(a)*53.5).toFixed(2)+'L'+(60+Math.cos(a)*58.5).toFixed(2)+' '+(60+Math.sin(a)*58.5).toFixed(2)+'"/>'; }
      el.innerHTML=h+'<circle class="f" cx="60" cy="60" r="43"/><circle class="v" cx="60" cy="60" r="43" transform="rotate(-90 60 60)"/><path class="m" d="M60 10.5V23.5"/></svg><span><b></b><small></small></span>'; }
    el.querySelectorAll(".t").forEach(function(t,j){ t.classList.toggle("si",j<o.d); });
    var v=el.querySelector(".v"), p=Math.max(0,Math.min(1,o.p||0)); v.style.stroke=o.c||"var(--acc)"; v.style.strokeDasharray=(p*L).toFixed(1)+" "+(L+8).toFixed(1); v.style.opacity=p>0.004?1:0;
    el.querySelector(".m").setAttribute("transform","rotate("+(o.d/o.n*360).toFixed(1)+" 60 60)");
    el.querySelector("b").textContent=o.v; el.querySelector("small").textContent=o.s||"";
  }
  // una fecha, como en una agenda: el mes, el día en grande y qué día es
  function fecha(d){ return '<span class="fch" aria-hidden="true"><span>'+esc(MONTHS[+d.slice(5,7)-1].slice(0,3))+'</span><b>'+(+d.slice(8))+'</b><small>'+esc(dDate(d).toLocaleDateString("es-ES",{weekday:"long"}))+'</small></span>'; }

  // el icono de cada activo: el oro y la plata, con su símbolo químico; los demás, de trazo
  var AICO={stock:"i-candle",etf:"i-capas",btc:"i-btc",fiat:"i-billetera",dep:"i-llave",otro:"gi-tag"}, AQ={gold:["Au","79"],silver:["Ag","47"]}, ACOL={stock:"--c-stock",etf:"--c-etf",gold:"--au",silver:"--ag",btc:"--btc",fiat:"--fiat",dep:"--dep",otro:"--muted"};
  function aIco(k,cl){ return '<span class="aico'+(cl?" "+cl:"")+(AQ[k]?" q":"")+'" style="--c:var('+(ACOL[k]||"--muted")+')" aria-hidden="true">'+(AQ[k]?'<sup>'+AQ[k][1]+'</sup>'+AQ[k][0]:'<svg><use href="#'+(AICO[k]||"gi-tag")+'"/></svg>')+'</span>'; }
