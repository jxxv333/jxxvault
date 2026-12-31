  /* ---------- objetos de Cartera ----------
     La caja fuerte se abre con lo que tienes dentro (img/caja-*.webp, una capa por tipo de activo) y se cierra al ocultar los importes.
     La puerta es una tira de fotogramas (img/puerta.webp). El efectivo es una cartera de piel con una tarjeta por cuenta. */
  var PUERTA=14, CAPA={stock:"stock",etf:"stock",btc:"btc",gold:"gold",silver:"silver",fiat:"fiat",dep:"dep"};
  // un fotograma de una imagen con varios (cols × filas)
  function cuadro(el,f,cols,filas){ el.style.backgroundPosition=(cols>1?(f%cols)/(cols-1)*100:0)+"% "+(filas>1?Math.floor(f/cols)/(filas-1)*100:0)+"%"; }
  function puerta(caja,abrir,ya){
    var to=abrir?PUERTA-1:0, from=caja._f==null?0:caja._f, pt=caja.querySelector(".pt");
    cancelAnimationFrame(caja._raf); caja.classList.toggle("ab",abrir);
    function pon(f){ if(f!==caja._f){ caja._f=f; cuadro(pt,f,5,3); } }
    if(ya||still()||from===to){ pon(to); return; }
    var t0=performance.now(), T=abrir?640:420;
    (function paso(t){ var k=Math.min(1,Math.max(0,(t-t0)/T)), e=k<.5?2*k*k:1-Math.pow(2-2*k,2)/2;
      pon(Math.round(from+(to-from)*e)); if(k<1) caja._raf=requestAnimationFrame(paso); })(t0);
  }
  function renderCaja(b){
    var el=$("caja"), hay={}; b.items.forEach(function(it){ if(it.val>0||it.val==null) hay[CAPA[it.cls]]=true; });
    el.querySelectorAll("[data-c]").forEach(function(i){ i.hidden=!hay[i.dataset.c]; });
    el.setAttribute("aria-label",state.priv?"Mostrar importes":"Ocultar importes");
    if(state.tab==="cartera") puerta(el,!state.priv);
  }
  $("caja").addEventListener("click",function(){ $("privBtn").click(); });
  // al entrar en Cartera, la caja se abre
  function cajaEntra(){ var el=$("caja"); puerta(el,false,true); if(!state.priv) setTimeout(function(){ if(state.tab==="cartera") puerta(el,!state.priv); },140); }

  /* la cartera de Efectivo: cada cuenta es una tarjeta del color de su banco */
  var BANCOS=[[/bbva/,"#0A2C73"],[/openbank/,"#B81F38"],[/santander/,"#C21A23"],[/caixa|imagin/,"#0B6E9E"],[/revolut/,"#20222B"],[/trade republic|^tr$/,"#DAD8D2",1],[/\bing\b/,"#D95B06"],[/n26/,"#2D7467"],[/sabadell/,"#0B62A8"],
    [/bankinter/,"#C95F00"],[/kutxa/,"#A3202B"],[/unicaja/,"#0C7345"],[/abanca/,"#3E7FB5"],[/myinvestor/,"#24345F"],[/wise/,"#A5E37B",1],[/\bevo\b/,"#5A2C86"],[/paypal/,"#1B3F92"],[/ibercaja/,"#1D62A6"],[/cajamar|rural/,"#0E6F5B"],[/deutsche/,"#1326A8"],[/degiro/,"#1377B5"],
    [/hucha|ahorro|colchon/,"#C49A3A",1],[/efectivo|metalico|monedero|sobre/,"#4E7C59"]];
  var TJ=["#0F5F68","#6A3D5C","#3F5B34","#2F4A7A","#8A4B2D","#4A4458"];
  function bancoCol(n,i){ var t=gNorm(n); for(var k=0;k<BANCOS.length;k++) if(BANCOS[k][0].test(t)) return {c:BANCOS[k][1],l:!!BANCOS[k][2]}; return {c:TJ[i%TJ.length],l:false}; }
  function pgEfectivo(){ openPg({k:"fiat",t:"Efectivo",add:{l:"Añadir banco o cuenta",f:function(){ openBank(null); }},draw:drawEfectivo}); }
  function drawEfectivo(box){
    var bs=state.banks, tot=fiatVal(), all=book().tot, n=bs.length;
    box.innerHTML='<div class="pg-fig"><p class="hl">En tus cuentas</p><div class="big"></div><p class="chg"></p></div>'+
      '<div class="bille" style="--n:'+Math.max(n,1)+';--p:'+(n<6?48:42)+'px"><img class="bf" src="img/cartera-fondo.webp" alt=""><div class="tjs"></div><img class="bp" src="img/cartera.webp" alt=""></div>'+
      (n?"":'<p class="muted pie">Añade tus bancos o cuentas y aquí se suman.</p><div class="actions pie"><button type="button" class="btn primary" data-addbank>Añadir banco o cuenta</button></div>');
    bigMoney(box.querySelector(".big"),tot||0);
    box.querySelector(".chg").textContent=n?pl(n,"cuenta","cuentas")+(tot>0&&all>0?" · "+peso(tot/all*100)+" de lo que tienes":""):"";
    var tj=box.querySelector(".tjs");
    bs.forEach(function(bk,i){ var c=bancoCol(bk.name,i), b=document.createElement("button"); b.type="button"; b.className="tj"+(c.l?" cl":""); b.style.cssText="--i:"+i+";--c:"+c.c;
      b.innerHTML='<i></i><span class="n"></span><span class="v"></span><span class="q"></span>'; b.querySelector("i").textContent=bankInitials(bk.name); b.querySelector(".n").textContent=bk.name;
      b.querySelector(".v").textContent=money(conv(bk.amount,bk.cur),2); if(bk.cur!==state.cur) b.querySelector(".q").textContent=money(bk.amount,2,bk.cur);
      b.addEventListener("click",function(){ tj.querySelectorAll(".out").forEach(function(x){ x.classList.remove("out"); }); b.classList.add("out"); setTimeout(function(){ openBank(bk); },still()?0:210); });
      tj.appendChild(b); });
    var ab=box.querySelector("[data-addbank]"); if(ab) ab.addEventListener("click",function(){ openBank(null); });
  }
