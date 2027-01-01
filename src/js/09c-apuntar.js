  /* ---------- «Apuntar» (el «+» de la barra de abajo) ----------
     Una hoja para apuntar un gasto, un ingreso o una inversión: el importe en grande, con un teclado que también suma y resta, y debajo
     dónde va. Un gasto son tres toques: el importe, la categoría y «Apuntar». Al cambiar de tipo, el importe se conserva. */
  var AP_K=[["gas","Gasto"],["inc","Ingreso"],["inv","Inversión"]], AP_A="#n-amt,#s-amt,#fl-v";
  function apFmt(v,cur){ return new Intl.NumberFormat("es-ES",{style:"currency",currency:cur||"EUR",minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}).format(v); }   // lo que escribes tú se ve aunque los importes estén ocultos

  // «12,50+3,20×2» → 18,9. Vacío, null; si no se entiende, NaN. Un signo suelto al final no molesta.
  function cuenta(t){
    t=String(t==null?"":t).replace(/[€$\s]/g,"").replace(/[*x·]/gi,"×").replace(/[/:]/g,"÷").replace(/[-–]/g,"−").replace(/[+−×÷]+$/,"");
    if(!t) return null;
    var p=t.split(/([+−×÷])/), sum=0, sg=1, cur=0, i, n;
    for(i=0;i<p.length;i++){
      if(i%2){ if(p[i]==="+"||p[i]==="−"){ sum+=sg*cur; sg=p[i]==="−"?-1:1; } continue; }
      n=!i&&!p[0]?0:parseNum(p[i]); if(n===null||!isFinite(n)) return NaN;
      cur=p[i-1]==="×"?cur*n:p[i-1]==="÷"?(n?cur/n:NaN):n;
    }
    sum+=sg*cur; return isFinite(sum)?Math.round(sum*100)/100:NaN;
  }

  /* el teclado: escribe donde está el cursor (o encima de lo seleccionado) y mantener pulsado borrar lo quita todo */
  var TEC=[["7"],["8"],["9"],["÷","entre"],["4"],["5"],["6"],["×","por"],["1"],["2"],["3"],["−","menos"],[",","coma"],["0"],["del","borrar"],["+","más"]];
  function tecHTML(){ return '<div class="tec" role="group" aria-label="Teclado">'+TEC.map(function(t){
    return '<button type="button" tabindex="-1" data-t="'+t[0]+'"'+(t[1]?' aria-label="'+t[1]+'"':'')+'>'+(t[0]==="del"?'<svg aria-hidden="true"><use href="#i-borra"/></svg>':t[0])+'</button>'; }).join("")+'</div>'; }
  function tecla(inp,k){
    var s=inp.value, a=inp.selectionStart, b=inp.selectionEnd, pre, post, n;
    if(a==null) a=b=s.length; pre=s.slice(0,a); post=s.slice(b);
    if(k==="todo"){ if(!s) return false; pre=post=""; }
    else if(k==="del"){ if(a===b){ if(!a) return false; pre=pre.slice(0,-1); } }
    else if("+−×÷".indexOf(k)>-1){ pre=pre.replace(/[+−×÷,]+$/,""); if(!pre) return false; pre+=k; }
    else{ n=pre.match(/[\d.,]*$/)[0];   // el número que se está escribiendo
      if(k===","){ if(n.indexOf(",")>-1||/^[\d.]*,/.test(post)) return false; pre+=n?",":"0,"; }
      else{ if((!post&&/,\d\d$/.test(n))||n.replace(/\D/g,"").length>8) return false; if(n==="0") pre=pre.slice(0,-1); pre+=k; } }
    inp.value=pre+post; inp.setSelectionRange(pre.length,pre.length); inp.dispatchEvent(new Event("input",{bubbles:true})); return true;
  }
  function tecWire(f,inp){
    var t0=null;
    f.querySelectorAll(".tec button").forEach(function(b){ var ya=false, k=b.dataset.t;
      function pon(){ toque(tecla(inp,k)?"tecla":"no"); }
      b.addEventListener("mousedown",function(e){ e.preventDefault(); });   // el cursor sigue en el importe
      b.addEventListener("pointerdown",function(e){ if(e.button) return; ya=true; b.classList.add("p"); pon(); if(k==="del") t0=setTimeout(function(){ if(tecla(inp,"todo")) toque("coge"); },480); });
      ["pointerup","pointercancel","pointerleave"].forEach(function(n){ b.addEventListener(n,function(){ clearTimeout(t0); b.classList.remove("p"); }); });
      b.addEventListener("click",function(){ if(!ya) pon(); ya=false; }); });   // un lector de pantalla solo hace «click»
  }

  // el importe: el campo crece con lo que escribes y el € va detrás
  function apImporte(id,lab){ return '<div class="apn"><label class="apv"><input id="'+id+'" size="1" inputmode="none" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="0" aria-label="'+lab+'"><span class="unit">€</span></label><p class="apq" id="apq" aria-live="polite"></p></div>'; }
  function apDia(id,lab){ return '<label class="pil"><span></span><input type="'+(id==="s-mon"?"month":"date")+'" id="'+id+'" aria-label="'+(lab||"Día")+'"></label>'; }
  function diaCorto(d){ var h=dayKey(Date.now()); return !isDay(d)?"Sin día":d===h?"Hoy":d===addDays(h,-1)?"Ayer":dShort(d); }

  /* openApuntar(qué, importe ya escrito, datos de un aviso «Por revisar») */
  function openApuntar(k,amt,pre){
    var P=k==="inc"?apIngreso():k==="inv"?apInversion():apGasto(pre), dicho=false;
    var f=openSheet({title:"Apuntar un gasto",sinX:true,ap:true,pie:tecHTML(),saveLabel:"Apuntar",
      head:'<div class="aph">'+(pre?'<h2 id="sheetTitle">Apuntar un gasto</h2>':'<h2 id="sheetTitle" class="sr">Apuntar</h2><div class="seg ap" role="group" aria-label="Qué quieres apuntar">'+AP_K.map(function(x){ return '<button type="button" data-ap="'+x[0]+'" aria-pressed="'+(x[0]===k)+'">'+x[1]+'</button>'; }).join("")+'</div>')+
        '<button type="button" class="iconbtn" data-x aria-label="Cerrar"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>',
      body:P.body, onSave:function(fm){ var v=cuenta(inp.value), m=v===null||!(v>0)?"Falta el importe.":P.guarda(v,fm);
        toque(m?"no":"hecho"); if(m){ var q=v>0?P.falta&&P.falta():inp.closest(".apn"); if(q){ q.classList.remove("no"); void q.offsetWidth; q.classList.add("no"); } } return m; }});
    var inp=f.querySelector(AP_A), sizer=inp.parentNode, sb=f.querySelector("button[type=submit]"), q=f.querySelector("#apq");
    function pinta(){
      var s=inp.value.replace(/[^\d.,+\-−×÷*/x ]/gi,""), v, op, e=f.querySelector(".err"); if(s!==inp.value) inp.value=s;
      v=cuenta(s); op=/\d\s*[+\-−×÷*/x]\s*\d/i.test(s);
      sizer.dataset.v=s||"0"; sizer.dataset.l=s.length>13?"l":s.length>8?"m":"";
      q.innerHTML=(op&&v>0?'<b>= '+esc(apFmt(v,P.cur&&P.cur()))+'</b>':"")+'<span>'+esc(P.queda(v>0?v:0)||"")+'</span>'; q.classList.toggle("neg",!!P.mal);
      sb.textContent="Apuntar"+(v>0?" "+apFmt(v,P.cur&&P.cur()):""); if(dicho&&!e.hidden) e.hidden=true; dicho=true;
    }
    P.pinta=pinta; P.f=f; P.inp=inp;
    if(amt) inp.value=amt;
    P.monta(f); tecWire(f,inp); inp.addEventListener("input",function(){ inp.dataset.at=""; pinta(); }); pinta();
    f.querySelectorAll(".pil input").forEach(function(d){ d.addEventListener("input",pinta); });
    f.querySelectorAll("[data-ap]").forEach(function(b){ b.addEventListener("click",function(){ if(b.dataset.ap!==k){ toque("tecla"); openApuntar(b.dataset.ap,inp.value); } }); });
    // al escribir en otro campo sale el teclado del móvil y el de la hoja se aparta; vuelve al tocar el importe (o si aún no hay), nunca a mitad de un toque
    function campo(e){ return e&&f.contains(e)&&/^(INPUT|TEXTAREA)$/.test(e.tagName)&&!/date|month|file/.test(e.type); }
    f.addEventListener("focusin",function(e){ if(e.target===inp) f.classList.remove("txt"); else if(campo(e.target)) f.classList.add("txt"); });
    f.addEventListener("click",function(){ if(!inp.value&&!campo(document.activeElement)) f.classList.remove("txt"); });
    if(!pre||!amt) setTimeout(function(){ if(campo(document.activeElement)) return; inp.focus({preventScroll:true}); inp.setSelectionRange(inp.value.length,inp.value.length); },60);
    return f;
  }
  // «+» está en todas las pestañas: se dice que ha quedado apuntado, y se puede deshacer
  function apuntado(t,k,x,mas){ toast(t,function(){ state[k]=state[k].filter(function(y){ return y!==x; }); if(mas) mas(); save(); render(); }); }
  // los atajos: un toque pone el nombre y, si siempre cuesta lo mismo, el importe (que se puede escribir encima)
  function apAtajos(hb,l,usa){ hb.hidden=!l.length; l.forEach(function(x){ var b=document.createElement("button"); b.type="button"; b.textContent=x.n; if(x.v>0){ var i=document.createElement("i"); i.textContent=apFmt(x.v,x.cur); b.appendChild(i); }
    b.addEventListener("click",function(){ toque("tecla"); usa(x); }); hb.appendChild(b); }); }
  function apPon(inp,v){ if(cuenta(inp.value)>0&&!inp.dataset.at) return;   // lo que has escrito tú no se pisa; lo de otro atajo, sí
    inp.value=v>0?fmtIn(v,v%1?2:0):""; inp.dispatchEvent(new Event("input",{bubbles:true})); inp.focus({preventScroll:true}); inp.select(); inp.dataset.at=v>0?"1":""; }

  // «Se repite cada mes»: además de apuntarlo, queda como recurrente
  function apRepWire(b){ b.addEventListener("click",function(){ var on=b.getAttribute("aria-pressed")!=="true"; b.setAttribute("aria-pressed",String(on)); b.classList.toggle("on",on); toque("tecla"); if(on) toast("Se apuntará solo cada mes, este día."); }); }
  function apRep(x,k,n,v,d,cat){ var r={id:uid(),n:n,v:Math.round(v*100)/100,k:k,day:+d.slice(8),ev:1,m0:d.slice(0,7),u:d.slice(0,7)}; if(cat) r.cat=cat; x.rec=r.id; state.rec.push(r); return r; }

  /* un gasto */
  function apGasto(pre){
    var sel=null, hoy=dayKey(Date.now()), def=pre?pre.day:gMonth===ym()?hoy:gMonth<ym()?finMes(gMonth):hoy, pend=[], kept=false, D={}, P={};   // pend: fotos hechas antes de guardar; si se cancela, se borran
    P.body=apImporte("n-amt","Importe del gasto")+
      '<div class="chips hab" id="n-hab" role="group" aria-label="Los que más apuntas" hidden></div>'+
      '<div id="n-cathost">'+pickerHTML(null,true)+'</div>'+
      '<div class="apr"><div class="field"><input type="text" id="n-name" maxlength="60" autocomplete="off" placeholder="Dónde" aria-label="Dónde o qué"></div>'+apDia("n-day")+
        '<button type="button" class="pil" data-ver="n-notab" aria-expanded="false">Nota</button><button type="button" class="pil ic" data-ver="n-tks" aria-expanded="false" aria-label="Foto del ticket"><svg aria-hidden="true"><use href="#i-camera"/></svg></button><button type="button" class="pil ic" id="n-rep" aria-pressed="false" aria-label="Se repite cada mes"><svg aria-hidden="true"><use href="#i-repite"/></svg></button></div>'+
      '<div class="field" id="n-notab" hidden><textarea id="n-note" rows="2" maxlength="200" placeholder="Qué es" aria-label="Descripción"></textarea></div><div class="tks" id="n-tks" hidden></div>';
    P.queda=function(v){
      if(state.priv){ P.mal=false; return ""; }
      var d=P.f.querySelector("#n-day").value, m=isDay(d)?d.slice(0,7):ym(), M=D[m]=D[m]||gMonthData(m), lim=gLimFor(m), c=sel&&gBudOf(sel), x=conv(v,"EUR")||0, r;
      if(c){ r=c-(M.byC[sel]||0)-x; P.mal=r<0; return gCorto(gcat(sel))+": "+(r>=0?(v?"te quedarán ":"te quedan ")+money(r,0):(v?"te pasarás ":"te has pasado ")+money(-r,0)); }
      if(lim){ r=lim-M.out-x; P.mal=r<0; return r>=0?(v?"Te quedarán ":"Te quedan ")+money(r,0):(v?"Te pasarás ":"Te has pasado ")+money(-r,0)+" del límite"; }
      P.mal=false; return M.out+x>0?(v?"Llevarás ":"Llevas ")+money(M.out+x,0)+" en "+MONTHS[+m.slice(5)-1]:"";
    };
    P.falta=function(){ return P.f.querySelector(".gpick"); };
    P.guarda=function(a,f){
      var nm=f.querySelector("#n-name").value.trim().replace(/\s+/g," ").slice(0,60), day=f.querySelector("#n-day").value, nt=f.querySelector("#n-note").value.trim().replace(/\s+/g," ").slice(0,200);
      if(!nm&&sel) nm=gcat(sel).n;   // con la categoría basta
      if(!nm) return "Toca una categoría o escribe dónde ha sido.";
      if(!isDay(day)) return "Elige el día del gasto.";
      var g={id:"m"+uid(),d:day,desc:nm,amt:a,ccy:"EUR",t:"MANUAL",k:"out"}; if(nt) g.nt=nt; if(sel) g.cat=sel; if(pend.length) g.tk=pend.slice();
      kept=true; state.gastos.push(g); var av=pre&&state.inbox.filter(function(x){ return x.id===pre.inbox; })[0]; if(pre) state.inbox=state.inbox.filter(function(x){ return x!==av; });
      sortGastos(); gMonth=day.slice(0,7); gFilter=null; diaVer(day,g); var rc=f.querySelector("#n-rep").getAttribute("aria-pressed")==="true"?apRep(g,"out",nm,a,day,sel):null;
      save(); apuntado(rc?"Apuntado, y se repetirá cada mes":"Gasto apuntado","gastos",g,function(){ if(av) state.inbox.push(av); if(rc) recQuita(rc); });   // al deshacer, el aviso vuelve a «Por revisar»
    };
    P.monta=function(f){
      var ni=f.querySelector("#n-name"), di=f.querySelector("#n-day"), host=f.querySelector("#n-cathost"), foto=f.querySelector('[data-ver="n-tks"]'), cnt={};
      tkWire(f.querySelector("#n-tks"),{title:function(){ return ni.value.trim()||"Gasto nuevo"; },day:def,ids:function(){ return pend; },set:function(ids){ pend=ids; foto.classList.toggle("on",!!ids.length); },noBlur:true});
      sheet.addEventListener("close",function drop(){ sheet.removeEventListener("close",drop); if(!kept) tkDel(pend); });
      di.value=def; di.max=hoy; function dia(){ di.previousSibling.textContent=diaCorto(di.value); } di.addEventListener("input",dia); dia();
      function elige(c,nueva){ sel=c; toque("tecla"); if(nueva){ host.innerHTML=pickerHTML(sel,true); wirePicker(host,elige); } P.pinta(); }
      wirePicker(host,elige); apRepWire(f.querySelector("#n-rep"));
      f.querySelectorAll("[data-ver]").forEach(function(b){ b.addEventListener("click",function(){ var x=f.querySelector("#"+b.dataset.ver), v=x.hidden; x.hidden=!v; b.setAttribute("aria-expanded",String(v)); if(v){ var t=x.querySelector("textarea"); if(t) t.focus(); x.scrollIntoView({block:"center"}); } }); });
      function guess(){ var c=!sel&&ni.value.trim()?gClassify(ni.value,""):"sin"; host.querySelectorAll("[data-c]").forEach(function(x){ x.classList.toggle("sug",!sel&&x.dataset.c===c); }); }   // la categoría se adivina por el nombre, si no la has elegido tú
      ni.addEventListener("input",guess);
      if(pre){ ni.value=pre.name||""; if(pre.note){ f.querySelector("#n-note").value=pre.note.slice(0,200); f.querySelector("#n-notab").hidden=false; } guess(); return; }
      // los que más apuntas a mano (state.gastos va de más nuevo a más viejo); los que solo llevan la categoría ya la tienen arriba
      state.gastos.forEach(function(g){ if(g.t!=="MANUAL"||g.k!=="out"||gVago(g)) return; var k=gKey(g.desc)||g.desc, x=cnt[k]=cnt[k]||{n:0,g:g,v:g.amt}; x.n++; if(x.n<4&&Math.abs(g.amt-x.v)>0.005) x.v=0; });
      apAtajos(f.querySelector("#n-hab"),Object.keys(cnt).map(function(k){ return cnt[k]; }).sort(function(a,z){ return z.n-a.n||(a.g.d<z.g.d?1:-1); }).slice(0,6).map(function(x){ return {n:gDesc(x.g),v:x.n>1?x.v:0,g:x.g}; }),
        function(x){ ni.value=x.n; var c=gCat(x.g), b=host.querySelector('[data-c="'+c+'"]'); if(b){ if(sel!==c) b.click(); } else guess(); apPon(P.inp,x.v); });
    };
    return P;
  }

  /* un ingreso */
  function apIngreso(){
    var P={}, tocado=false;
    P.body=apImporte("s-amt","Importe del ingreso")+'<div class="chips hab" id="s-hab" role="group" aria-label="Los de otros meses" hidden></div>'+
      '<div class="field"><input type="text" id="s-con" maxlength="40" autocomplete="off" placeholder="De qué: nómina, alquiler…" aria-label="Concepto"></div>'+
      '<div class="apr">'+apDia("s-day")+apDia("s-mon","Mes en que cuenta")+'<button type="button" class="pil ic" id="s-rep" aria-pressed="false" aria-label="Se repite cada mes"><svg aria-hidden="true"><use href="#i-repite"/></svg></button>'+curSeg(state.cur)+'</div>';
    P.cur=function(){ return P.f?P.f.querySelector(".seg[data-cur]").dataset.cur:state.cur; };
    P.queda=function(v){ var m=P.f.querySelector("#s-mon").value, t=isYM(m)?monthIncome(m):null, x=conv(v,P.cur()); P.mal=false;
      return state.priv||t==null||x==null||!(t+x>0)?"":(v?"Habrán entrado ":"Han entrado ")+money(t+x,0)+" en "+MONTHS[+m.slice(5)-1]; };
    P.guarda=function(a,f){
      var con=f.querySelector("#s-con").value.trim()||"Ingreso", mon=f.querySelector("#s-mon").value, day=f.querySelector("#s-day").value;
      if(!isYM(mon)) return "Elige el mes en que cuenta.";
      var rec={id:uid(),month:mon,concept:con.slice(0,40),amount:a,cur:P.cur()}; if(isDay(day)) rec.d=day;
      var rc=f.querySelector("#s-rep").getAttribute("aria-pressed")==="true"?apRep(rec,"in",rec.concept,conv(a,P.cur())!=null&&P.cur()==="USD"?a/((market&&market.rate)||1.15):a,isDay(day)?day:mon+"-01",null):null; if(rc&&mon>(isDay(day)?day:mon).slice(0,7)) rc.sig=1;
      state.income.push(rec); incMonth=mon; save(); apuntado(rc?"Apuntado, y se repetirá cada mes":"Ingreso apuntado","income",rec,rc&&function(){ recQuita(rc); });
    };
    P.monta=function(f){
      apRepWire(f.querySelector("#s-rep"));
      var mi=f.querySelector("#s-mon"), di=f.querySelector("#s-day"), sg=f.querySelector(".seg[data-cur]"), u=f.querySelector(".apv .unit"), seen={}, l=[];
      di.value=incMonth===ym()?dayKey(Date.now()):""; mi.value=incMonth;
      function txt(){ di.previousSibling.textContent=diaCorto(di.value); mi.previousSibling.textContent=isYM(mi.value)?"Para "+(function(n){ return n.length>7?n.slice(0,n==="septiembre"?4:3):n; })(MONTHS[+mi.value.slice(5)-1]):"Mes"; }
      mi.addEventListener("input",function(){ tocado=true; txt(); }); di.addEventListener("input",function(){ if(!tocado&&isDay(di.value)) mi.value=di.value.slice(0,7); txt(); }); txt();   // el mes sigue al día, salvo que lo hayas cambiado tú
      function mon(){ u.textContent=sg.dataset.cur==="USD"?"$":"€"; if(P.pinta) P.pinta(); } sg.addEventListener("change",mon); u.textContent=sg.dataset.cur==="USD"?"$":"€";
      state.income.slice().sort(function(a,b){ return a.month<b.month?1:-1; }).forEach(function(x){ var k=gNorm(x.concept); if(seen[k]||l.length>=5) return; seen[k]=1; l.push({n:x.concept,v:x.amount,cur:x.cur}); });
      apAtajos(f.querySelector("#s-hab"),l,function(x){ f.querySelector("#s-con").value=x.n; if(sg.dataset.cur!==x.cur&&!(cuenta(P.inp.value)>0&&!P.inp.dataset.at)) sg.querySelector('[data-v="'+x.cur+'"]').click(); apPon(P.inp,x.v); });
    };
    return P;
  }

  /* una inversión, o dinero que vuelve de ella */
  function apInversion(){
    var P={}, sel=null, hoy=dayKey(Date.now());
    P.body=apImporte("fl-v","Importe")+
      '<div class="seg fit" data-k="in" role="group" aria-label="Tipo"><button type="button" data-v="in" aria-pressed="true">Meto dinero</button><button type="button" data-v="out" aria-pressed="false">Saco dinero</button></div>'+
      '<div class="gpick obj" role="radiogroup" aria-label="Dónde">'+FCLS.map(function(c){ return '<button type="button" role="radio" data-fc="'+c.k+'" aria-checked="false">'+fChip(c.k)+'<span>'+esc(c.k==="fiat"?"Ahorro":c.name)+'</span></button>'; }).join("")+'</div>'+
      '<button type="button" class="btn" id="fl-met" hidden><svg aria-hidden="true"><use href="#i-plus"/></svg><span>Elegir la moneda o el lingote</span></button>'+
      '<div class="apr"><div class="field"><input type="text" id="fl-n" maxlength="60" autocomplete="off" placeholder="Nota" aria-label="Nota"></div>'+apDia("fl-d")+'</div>';
    function saca(){ return P.f.querySelector(".seg[data-k]").dataset.k==="out"; }
    P.queda=function(v){ var d=P.f.querySelector("#fl-d").value, m=isDay(d)?d.slice(0,7):ym(), S, t; P.mal=false; if(state.priv||saca()) return "";
      S=P.s&&P.sm===m?P.s:(P.sm=m,P.s=sumFlows(monthFlows(m))); t=S.in+(conv(v,"EUR")||0); return t>0?(v?"Habrás metido ":"Has metido ")+money(t,0)+" en "+MONTHS[+m.slice(5)-1]:""; };
    P.falta=function(){ return P.f.querySelector(".gpick"); };
    P.guarda=function(a,f){ var d=f.querySelector("#fl-d").value, n=f.querySelector("#fl-n").value.trim().slice(0,60), o=saca();
      if(!sel) return o?"¿De dónde lo has sacado?":"¿Dónde lo has metido?";
      if(!isDay(d)) return "Elige el día.";
      var r={d:d,c:sel,v:(o?-1:1)*a,n:n||FCL[sel].name,src:"manual"}; addFlow(r); gMonth=d.slice(0,7); save(); apuntado(o?"Retirada apuntada":"Inversión apuntada","flows",r);
    };
    P.monta=function(f){
      var di=f.querySelector("#fl-d"), mb=f.querySelector("#fl-met"), sg=f.querySelector(".seg[data-k]");
      di.max=hoy; di.value=gMonth===ym()?hoy:gMonth<ym()?finMes(gMonth):hoy; function dia(){ di.previousSibling.textContent=diaCorto(di.value); } di.addEventListener("input",dia); dia();
      // oro y plata: mejor apuntar la pieza, que entra en Cartera y cuenta sola en su mes
      function met(){ mb.hidden=!(METALS.indexOf(sel)>-1&&!saca()); }
      f.querySelectorAll("[data-fc]").forEach(function(b){ b.addEventListener("click",function(){ sel=b.dataset.fc; toque("tecla"); f.querySelectorAll("[data-fc]").forEach(function(x){ x.setAttribute("aria-checked",String(x===b)); }); met(); if(!mb.hidden) mb.scrollIntoView({block:"nearest"}); }); });
      sg.addEventListener("change",function(){ met(); P.pinta(); });
      mb.addEventListener("click",function(){ openMet(sel,null,{c:cuenta(P.inp.value),d:di.value}); });
    };
    return P;
  }
