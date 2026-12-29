  /* ---------- importar el extracto de Revolut (Excel .xlsx o CSV) ----------
     Revolut → Invertir → Más → Documentos → Acciones → Extracto de cuenta (formato Excel).
     El .xlsx se lee aquí mismo (es un zip con XML): no se sube a ningún sitio. */
  function u16(b,o){return b[o]|(b[o+1]<<8)} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0}
  function unzip(u){
    var e=-1; for(var i=u.length-22;i>=Math.max(0,u.length-70000);i--){ if(u32(u,i)===0x06054b50){ e=i; break; } }
    if(e<0) throw {msg:"El archivo no se puede abrir. Descarga el extracto otra vez en formato Excel o CSV."};
    var n=u16(u,e+10), off=u32(u,e+16), files={};
    for(var k=0;k<n;k++){
      if(u32(u,off)!==0x02014b50) break;
      var meth=u16(u,off+10), csz=u32(u,off+20), nl=u16(u,off+28), xl=u16(u,off+30), cl=u16(u,off+32), lo=u32(u,off+42);
      var name=new TextDecoder().decode(u.subarray(off+46,off+46+nl));
      var start=lo+30+u16(u,lo+26)+u16(u,lo+28);
      files[name]={m:meth,data:u.subarray(start,start+csz)};
      off+=46+nl+xl+cl;
    }
    return files;
  }
  function inflate(f){
    if(f.m===0) return Promise.resolve(new TextDecoder().decode(f.data));
    if(typeof DecompressionStream==="undefined") return Promise.reject({msg:"Este navegador no puede abrir archivos Excel. Descarga el extracto en CSV."});
    return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
  }
  function xlsxRows(u){
    var files=unzip(u), sheetName=Object.keys(files).filter(function(n){return /^xl\/worksheets\/sheet\d+\.xml$/.test(n)}).sort(function(a,b){return parseInt(a.replace(/\D/g,""))-parseInt(b.replace(/\D/g,""))})[0];
    if(!sheetName) throw {msg:"Ese Excel no tiene hojas con datos."};
    return Promise.all([inflate(files[sheetName]),files["xl/sharedStrings.xml"]?inflate(files["xl/sharedStrings.xml"]):Promise.resolve("")]).then(function(r){
      var P=new DOMParser(), ss=[];
      if(r[1]){ var sd=P.parseFromString(r[1],"application/xml"); Array.prototype.forEach.call(sd.getElementsByTagNameNS("*","si"),function(si){
        var t=""; Array.prototype.forEach.call(si.getElementsByTagNameNS("*","t"),function(x){ t+=x.textContent; }); ss.push(t); }); }
      var doc=P.parseFromString(r[0],"application/xml"), rows=[];
      Array.prototype.forEach.call(doc.getElementsByTagNameNS("*","row"),function(row){
        var arr=[];
        Array.prototype.forEach.call(row.getElementsByTagNameNS("*","c"),function(c){
          var ref=c.getAttribute("r")||"", col=0, m=ref.match(/^[A-Z]+/);
          if(m) for(var i=0;i<m[0].length;i++) col=col*26+(m[0].charCodeAt(i)-64); col=m?col-1:arr.length;
          var t=c.getAttribute("t"), v=c.getElementsByTagNameNS("*","v")[0], val="";
          if(t==="s") val=v?ss[+v.textContent]||"":"";
          else if(t==="inlineStr"){ var is=c.getElementsByTagNameNS("*","t"); val=""; Array.prototype.forEach.call(is,function(x){val+=x.textContent}); }
          else if(t==="b") val=v?v.textContent==="1":"";
          else if(t==="str"||t==="e") val=v?v.textContent:"";
          else val=v?Number(v.textContent):"";
          arr[col]=val;
        });
        for(var i=0;i<arr.length;i++) if(arr[i]===undefined) arr[i]="";
        rows.push(arr);
      });
      return rows;
    });
  }
  function csvRows(txt){
    txt=txt.replace(/^\uFEFF/,""); var first=txt.split(/\r?\n/)[0]||"";
    var del=[",",";","\t"].sort(function(a,b){return first.split(b).length-first.split(a).length})[0], rows=[], row=[], f="", q=false;
    for(var i=0;i<txt.length;i++){ var ch=txt[i];
      if(q){ if(ch==='"'){ if(txt[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=ch; }
      else if(ch==='"') q=true;
      else if(ch===del){ row.push(f); f=""; }
      else if(ch==="\n"||ch==="\r"){ if(ch==="\r"&&txt[i+1]==="\n") i++; row.push(f); rows.push(row); row=[]; f=""; }
      else f+=ch; }
    if(f!==""||row.length){ row.push(f); rows.push(row); }
    return rows;
  }
  function readFileRows(file){
    var name=(file.name||"").toLowerCase();
    if(/\.pdf$/.test(name)) return Promise.reject({msg:"Ese es el PDF. Descarga el extracto en Excel o CSV."});
    if(/\.xls$/.test(name)) return Promise.reject({msg:"Ese archivo es de Excel antiguo (.xls). Descarga el extracto en formato .xlsx o CSV."});
    return file.arrayBuffer().then(function(buf){ var u=new Uint8Array(buf);
      if(u[0]===0x50&&u[1]===0x4B) return xlsxRows(u);
      return csvRows(new TextDecoder("utf-8").decode(u)); });
  }
  // números de Revolut: "USD 285.48", "$1,234.56", "€128,14", "(12.30)"
  function parseAmt(v){
    if(typeof v==="number") return isFinite(v)?v:null;
    var s=String(v==null?"":v).trim(); if(!s) return null;
    var neg=/^\(.*\)$/.test(s)||/^-|\s-|−/.test(s);
    s=s.replace(/[^\d.,]/g,""); if(!s) return null;
    var lc=s.lastIndexOf(","), ld=s.lastIndexOf(".");
    if(lc>-1&&ld>-1){ if(lc>ld) s=s.replace(/\./g,"").replace(",","."); else s=s.replace(/,/g,""); }
    else if(lc>-1){ s=/^\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,""):s.replace(",","."); }
    else if((s.match(/\./g)||[]).length>1) s=s.replace(/\./g,"");
    var n=Number(s); return isFinite(n)?(neg?-n:n):null;
  }
  function ccyOf(s){ s=String(s||""); return /USD|US\$|\$/.test(s)?"USD":/EUR|€/.test(s)?"EUR":/GBP|£/.test(s)?"GBP":/CHF/.test(s)?"CHF":null; }
  function parseDate(v){
    if(v instanceof Date&&!isNaN(v)) return dayKey(v.getTime());
    if(typeof v==="number"&&v>20000&&v<80000){ var d=new Date(Math.round((v-25569)*86400000)); return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0"); }
    var s=String(v||"").trim(), m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[1]+"-"+m[2]+"-"+m[3];
    m=s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/); if(m){ var y=m[3].length===2?"20"+m[3]:m[3]; return y+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0"); }
    var t=Date.parse(s); return isNaN(t)?null:dayKey(t);
  }
  var HDR={date:/^(date|fecha|fecha y hora|time)$/i, sym:/^(ticker|symbol|s[ií]mbolo)$/i, type:/^(type|tipo|tipo de operaci[oó]n)$/i, q:/^(quantity|cantidad|shares|acciones)$/i,
    px:/^(price per share|precio por acci[oó]n|price|precio)$/i, amt:/^(total amount|importe total|total|importe)$/i, ccy:/^(currency|divisa|moneda)$/i, fx:/^(fx rate|tipo de cambio|exchange rate)$/i};
  function parseRevolut(rows){
    var hi=-1, col={};
    for(var i=0;i<Math.min(rows.length,30);i++){ var c={}; rows[i].forEach(function(h,j){ h=String(h||"").trim(); Object.keys(HDR).forEach(function(k){ if(c[k]==null&&HDR[k].test(h)) c[k]=j; }); });
      if(c.date!=null&&c.sym!=null&&c.type!=null){ hi=i; col=c; break; } }
    if(hi<0) throw {msg:"No es el «Extracto de cuenta» de acciones de Revolut."};
    var tx=[], skipped=0, types={};
    rows.slice(hi+1).forEach(function(r,idx){
      var type=String(r[col.type]||"").trim(), sym=String(r[col.sym]||"").trim().toUpperCase(), d=parseDate(r[col.date]);
      if(!type||!d) return;
      var k=/^(buy|compra)/i.test(type)?"B":/^(sell|venta)/i.test(type)?"S":/dividend|dividendo/i.test(type)?"D":/split/i.test(type)?"SPLIT":/transfer|traspaso/i.test(type)&&sym?"T":null;
      if(!k||!sym){ skipped++; types[type]=1; return; }
      sym=ALIAS[sym]||sym; if(!isSym(sym)){ skipped++; return; }
      var q=parseAmt(r[col.q]), px=parseAmt(r[col.px]), amt=parseAmt(r[col.amt]), ccy=(col.ccy!=null&&/^[A-Z]{3}$/.test(String(r[col.ccy]).trim())?String(r[col.ccy]).trim():null)||ccyOf(r[col.px])||ccyOf(r[col.amt])||nativeCcy(sym), fx=parseAmt(r[col.fx]);
      if(k==="T"){ if(!(q>0)){ skipped++; return; } k="B"; }   // acciones traspasadas a tu cuenta: cuentan como compra a ese precio
      var t={d:d,sym:sym,k:k,q:Math.abs(q||0),amt:Math.abs(amt||0),ccy:ccy,i:idx};
      if(k==="SPLIT") t.q=q||0;
      if(k==="D"){ t.amt=amt||0; if(/tax|retenci/i.test(type)&&!/refund|correction|devoluci/i.test(type)) t.amt=-Math.abs(t.amt); }
      if(px>0) t.px=px;
      if(ccy==="EUR") t.eur=1; else if(fx>0&&ccy==="USD") t.eur=(1/fx>1.08)?fx:1/fx;   // Revolut da USD por 1 €; si viene al revés se corrige
      if((k==="B"||k==="S")&&!(t.q>0)){ skipped++; return; }
      tx.push(t);
    });
    tx.sort(function(a,b){ return a.d<b.d?-1:a.d>b.d?1:a.i-b.i; });
    tx.forEach(function(t){ delete t.i; });
    return {tx:tx,skipped:skipped,types:Object.keys(types)};
  }
  function importRevolut(file){
    readFileRows(file).then(function(rows){
      var r=parseRevolut(rows);
      if(!r.tx.length) throw {msg:"El archivo no tiene compras, ventas ni dividendos de acciones."};
      showImport(r,file.name);
    }).catch(function(e){ openSheet({title:"No se pudo importar",body:'<p class="lead">'+esc(e&&e.msg||"No se pudo leer el archivo. Descarga el extracto otra vez en formato Excel o CSV.")+'</p>'}); });
  }
  function pl(n,a,b){ return n+" "+(n===1?a:b); }
  /* Un extracto parcial (solo este año, por ejemplo) se suma a lo que ya había: en las fechas que cubre manda el archivo y
     fuera de ellas se conserva lo guardado. Uno completo lo sustituye todo. */
  function juntaTx(viejas,nuevas){
    var from=nuevas[0].d, to=nuevas[nuevas.length-1].d;
    return viejas.filter(function(t){ return t.d<from; }).concat(nuevas,viejas.filter(function(t){ return t.d>to; }));
  }
  function showImport(r,fname){
    var tx=juntaTx(state.tx,r.tx), guard=tx.length-r.tx.length, f=fifo(tx), have={}, inFile={}; state.pos.forEach(function(p){have[p.sym]=p}); f.pos.forEach(function(p){inFile[p.sym]=1});
    var gone=state.pos.filter(function(p){return !inFile[p.sym]}), from=r.tx[0].d, to=r.tx[r.tx.length-1].d;
    var nB=r.tx.filter(function(t){return t.k==="B"}).length, nS=r.tx.filter(function(t){return t.k==="S"}).length, nD=r.tx.filter(function(t){return t.k==="D"}).length;
    var rows=f.pos.sort(function(a,b){return a.sym<b.sym?-1:1}).map(function(p){
      var h=have[p.sym], st=!h?"Nueva":Math.abs(h.q-p.q)<1e-4?"":"Antes "+num(h.q,4);
      return '<li><div class="frow"><span class="info"><span class="n">'+esc(p.sym)+'</span><span class="s">'+(p.avg?"A "+esc(num(p.avg,2))+(p.ccy==="EUR"?" €":" $")+" de media":"Sin precio de compra")+'</span></span><span class="a">'+esc(num(p.q,4))+(st?'<small>'+esc(st)+'</small>':'')+'</span></div></li>'; }).join("");
    var nada=function(n,a,b){ return n?pl(n,a,b):""; }, cu=[nada(nB,"compra","compras"),nada(nS,"venta","ventas"),nada(nD,"dividendo","dividendos")].filter(Boolean), cuTx=cu.length>1?cu.slice(0,-1).join(", ")+" y "+cu[cu.length-1]:cu[0]||"";
    var vs=f.warn.filter(function(s,i,a){return a.indexOf(s)===i});
    var body='<p class="lead">'+esc((cuTx?cuTx+", ":"Movimientos ")+deA(from,to))+'.</p>'+
      (guard?'<p class="muted">Se suman a las '+guard+' operaciones que ya tenías de otras fechas.</p>':'')+
      (vs.length?'<p class="warnp">Hay ventas de '+esc(vs.join(", "))+' sin su compra. Descarga el extracto desde tu primera compra para que las cuentas cuadren.</p>':'')+
      (rows?'<h3 class="sh3">Te quedan</h3><ul class="flist">'+rows+'</ul>':'')+
      (gone.length?'<label class="inline gremember"><input type="checkbox" id="i-gone" checked> <span>Quitar '+esc(gone.map(function(p){return p.sym}).join(", "))+'<small>No '+(gone.length===1?"está":"están")+' en el extracto</small></span></label>':'');
    openSheet({title:"Extracto de acciones",body:body,saveLabel:"Importar",onSave:function(fm){
      var antes={pos:state.pos,tx:state.tx,imp:state.imp,flows:state.flows};
      var drop=fm.querySelector("#i-gone"), keep={}; state.pos.forEach(function(p){keep[p.sym]=p});
      var next=f.pos.map(function(x){ var o=Object.assign({},keep[x.sym]||{id:uid(),sym:x.sym,name:EU_CAT[x.sym]?EU_CAT[x.sym].n:"",kind:guessKind(x.sym)});
        o.q=x.q; o.ccy=x.ccy; if(x.avg) o.avg=Math.round(x.avg*1e4)/1e4; else delete o.avg; if(x.cEur) o.cEur=x.cEur; else delete o.cEur; return o; });
      if(drop&&!drop.checked) gone.forEach(function(p){ next.push(p); });
      state.pos=next; state.tx=tx; state.imp={at:Date.now(),file:fname.slice(0,80),from:tx[0].d,to:tx[tx.length-1].d,n:tx.length};
      state.flows=state.flows.filter(function(x){ return !(x.src==="cartera"&&x.s&&x.d>=from&&x.d<=to); });   // esas compras ya vienen en el extracto
      save(); loadStocks(); if(openKey!=="spx") togglePanel();
      toast("Extracto importado",function(){ Object.keys(antes).forEach(function(k){ state[k]=antes[k]; }); save(); loadStocks(); render(); toast("Todo como antes"); });
    }});
  }
  $("revFile").addEventListener("change",function(){ var file=this.files&&this.files[0]; this.value=""; if(file) abreExtracto(file,importRevolut); });

