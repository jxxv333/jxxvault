  /* ---------- monedas y lingotes en 3D ----------
     Un motor pequeño (WebGL, sin librerías): una moneda es un disco con canto estriado y un lingote, una pastilla con los bordes matados. El
     dibujo de cada modelo es un relieve (img/rel/*.webp, hechos en assets/monedas): cuatro cuadros en gris: la pendiente a lo ancho y
     a lo alto, las sombras de los huecos y lo que sobresale. Las letras (nombre, peso, año) se escriben aquí, así que valen para cualquier tamaño.
     La luz es la de los demás objetos: un foco grande arriba a la izquierda, una tira a la derecha y el suelo oscuro. */
  var G3=null, RELS={};
  var G3_V="attribute vec3 p,n;attribute vec2 q;uniform mat3 R;uniform vec4 E;varying vec3 N,P;varying vec2 U;varying vec3 T,B;void main(){vec3 w=R*p;P=p;N=n;U=q;T=R*vec3(1,0,0);B=R*vec3(0,1,0);float z=1./(1.-w.z*E.w);gl_Position=vec4(w.x*E.x*z,w.y*E.y*z,-w.z*.2,1.);}";
  var G3_F="#extension GL_OES_standard_derivatives:enable\nprecision highp float;varying vec3 N,P;varying vec2 U;uniform mat3 R;uniform sampler2D M,L;uniform vec3 C,O;uniform vec4 K,Q;uniform vec2 W;"+
    // el estudio: lo que se refleja en el metal según hacia dónde mira
    "float foco(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}"+
    "vec3 cielo(vec3 r,float s){vec3 c=mix(vec3(.012,.010,.009),vec3(.17,.16,.15),smoothstep(-.75-s,.12+s,r.y));c=mix(c,vec3(.46,.47,.49),smoothstep(-.02-s,.75+s,r.y));"+
    "c+=vec3(1.,.97,.92)*2.3*foco(r,vec3(-.50,.66,.56)+O,.76-s*1.4,.95+s*.25);c+=vec3(.92,.97,1.)*1.7*foco(r,vec3(.90,.10,.36)+O,.80-s*1.4,.97+s*.2);c+=vec3(1.,.98,.95)*.42*foco(r,vec3(.10,-.34,.93)+O*.6,.86-s*1.4,1.02);return c;}"+
    "float let(vec2 u){return texture2D(L,u).r;}"+
    "void main(){vec3 n=normalize(N);vec2 g=vec2(0.);float ao=1.,al=0.,ru=K.y,cara=step(.995,abs(N.z));"+
    "if(cara>.5){float s=sign(N.z);vec2 u=vec2(U.x*s,U.y);float r=length(u);vec2 rr=u/max(r,1e-4);"+
      "if(K.x<.5){g+=rr*(smoothstep(.885,.905,r)*(1.-smoothstep(.905,.925,r))*1.5-smoothstep(.965,.99,r)*.5-.035*r*(1.-step(.9,r)));ao*=1.-.35*smoothstep(.84,.90,r)*(1.-smoothstep(.90,.92,r));"+
        "if(Q.z>0.){float a=atan(u.y,u.x)*Q.z/6.2831853;vec2 k=vec2(fract(a)-.5,(r-.862)*Q.z/5.4);float d=length(k);if(d<.42){vec2 tt=vec2(-rr.y,rr.x);g-=(tt*k.x+rr*k.y)*3.2*smoothstep(.42,.3,d);}ao*=1.-.3*smoothstep(.55,.42,d)*smoothstep(.34,.42,d);}}"+
      "if(s>0.&&Q.x>0.){vec2 m=u/(2.*Q.x)+.5;if(m.x>0.&&m.y>0.&&m.x<1.&&m.y<1.){vec4 t=texture2D(M,m);al=t.a;vec2 e=(t.rg*255.-128.)/127.;g+=e*abs(e)*1.4*Q.y;ao*=mix(1.,t.b,.9);}}"+
      "vec2 v=vec2(u.x/W.x,u.y)*.5+.5;v.x=(s>0.?v.x*.5:v.x*.5+.5);vec2 d=vec2(K.w,0.);float h=let(v);g+=vec2((let(v+d.xy*vec2(.5,1.))-let(v-d.xy*vec2(.5,1.)))/W.x,let(v+d.yx)-let(v-d.yx))*K.z;al=max(al,h*.8);ao*=1.-.28*(1.-h)*smoothstep(.0,.5,texture2D(L,v,3.).r);"+
      "n=normalize(vec3(-g.x*s,-g.y,s));ru+=.05*min(1.,length(g));}"+
    "else if(K.x<.5&&abs(N.z)<.05){float a=atan(P.y,P.x)*Q.w;float k=abs(fract(a)-.5)*2.;float q=(fract(a)-.5)*2.;vec3 t=vec3(-n.y,n.x,0.);float fi=1.-smoothstep(.25,.6,fwidth(a));n=normalize(n+t*sin(q*3.14159)*.75*fi);ao*=mix(.78,.55+.45*k,fi);}"+
    "vec3 w=normalize(R*n);vec3 r=reflect(vec3(0.,0.,-1.),w);float q=mix(.14,.50,al);vec3 c=(cielo(r,ru+.06*al)*(1.-q*.55)+cielo(w,.42)*q)*ao;float l=dot(c,vec3(.3,.5,.2));"+
    // un metal con color lo gana en la sombra, donde la luz rebota dos veces
    "vec3 k=mix(C*C*mix(vec3(1.),C,.5),C,smoothstep(.02,.5,l));k=mix(k,mix(C,vec3(1.),.46),smoothstep(.9,3.,l));c*=k*W.y;c=c/(1.+c*.42);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}";
  function g3(){   // un solo lienzo para todas; null si el móvil no puede
    if(G3) return G3.gl?G3:null; G3={}; var c=document.createElement("canvas"), gl=null, op={alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:"low-power"};
    try{ gl=c.getContext("webgl",op); }catch(e){} if(!gl||!gl.getExtension("OES_standard_derivatives")) return null;
    function sh(t,s){ var x=gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var p=gl.createProgram(); try{ gl.attachShader(p,sh(gl.VERTEX_SHADER,G3_V)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,G3_F)); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); }catch(e){ console.warn("3D:",e.message); return null; }
    gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    var U={}; ["R","E","M","L","C","O","K","Q","W"].forEach(function(k){ U[k]=gl.getUniformLocation(p,k); }); gl.uniform1i(U.M,0); gl.uniform1i(U.L,1);
    c.addEventListener("webglcontextlost",function(){ G3=null; RELS={}; });   // Android lo suelta a veces en segundo plano: se hace otro
    G3={gl:gl,c:c,p:p,U:U,malla:{}}; return G3;
  }
  // un cuerpo plano con el contorno dado: cara, bisel, canto, bisel y cara. q: la posición en la cara
  function g3Malla(G,k,cont,t,bis){
    if(G.malla[k]) return G.malla[k]; var gl=G.gl, v=[], n=cont.length, PF=[[1,1],[.72,.30],[0,0]], an=[];   // perfil: cuánto entra y cuánto baja el bisel
    function pt(c,i,j){ return [c[0]-c[2]*i*bis,c[1]-c[3]*i*bis,j]; }
    function tri(a,b,c){ [a,b,c].forEach(function(x){ v.push(x[0][0],x[0][1],x[0][2],x[1][0],x[1][1],x[1][2],x[0][0],x[0][1]); }); }
    function cuad(a,b,c,d){ tri(a,b,c); tri(a,c,d); }
    for(var i=0;i<n;i++){ var a=cont[i], b=cont[(i+1)%n]; [1,-1].forEach(function(s){
        var A=pt(a,1,s*t),B=pt(b,1,s*t),O=[0,0,s*t],N=[0,0,s]; if(s>0) tri([O,N],[A,N],[B,N]); else tri([O,N],[B,N],[A,N]);
        for(var k=0;k<2;k++){ var u=k===0?[.25,.968]:[.80,.6], w=k===0?[.80,.6]:[1,0], za=s*(t-bis*(1-PF[k][1])), zb=s*(t-bis*(1-PF[k+1][1])), f=function(c,i,z,m){ return [pt(c,i,z),[c[2]*m[0],c[3]*m[0],s*m[1]]]; };
          var q=[f(a,PF[k][0],za,u),f(a,PF[k+1][0],zb,w),f(b,PF[k+1][0],zb,w),f(b,PF[k][0],za,u)]; if(s>0) cuad(q[0],q[1],q[2],q[3]); else cuad(q[3],q[2],q[1],q[0]); } });
      var z=t-bis, na=[a[2],a[3],0], nb=[b[2],b[3],0]; cuad([pt(a,0,z),na],[pt(a,0,-z),na],[pt(b,0,-z),nb],[pt(b,0,z),nb]); }
    var bf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW); return G.malla[k]={b:bf,n:v.length/8};
  }
  function g3Disco(){ var o=[]; for(var i=0;i<160;i++){ var a=i/160*2*Math.PI, c=Math.cos(a), s=Math.sin(a); o.push([c,s,c,s]); } return o; }
  function g3Placa(w,h,r){ var o=[]; [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(function(q){ for(var i=0;i<=10;i++){ var a=(q[2]+i/10)*Math.PI/2, c=Math.cos(a), s=Math.sin(a); o.push([q[0]*(w-r)+r*c,q[1]*(h-r)+r*s,c,s]); } }); return o; }
  function g3Tex(G,img,mip){ var gl=G.gl, t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); return t; }

  /* Lo que lleva escrito cada moneda. r: su relieve (si no es el de su nombre); t y b: arriba y abajo ({z}: el peso, {M}: FINE GOLD o FINE
     SILVER); l y d: a los lados; an: el año cuando siempre es el mismo (reacuñaciones); g: gránulos en el borde; cu: 22 quilates, más rojiza.
     El año sale de la nota de la pieza («2024, en casa»). No son copias de las de verdad: el animal o el emblema de cada una, dibujado aquí. */
  var MON_DIB={
    krug:{t:"KRUGERRAND",b:{gold:"FYNGOUD {z} FINE GOLD",silver:"FYNSILWER {z} FINE SILVER"},cu:1,lados:1},
    maple:{t:"CANADA",b:{gold:"FINE GOLD {z} OR PUR",silver:"FINE SILVER {z} ARGENT PUR"},l:"9999",d:"9999"},
    phil:{t:"WIENER PHILHARMONIKER",b:{gold:"{z} GOLD 999,9",silver:"{z} SILBER 999"}},
    brit:{t:"BRITANNIA",b:"{z} {M} 999"}, kang:{t:"AUSTRALIAN KANGAROO",b:"{z} {M} 9999"}, kook:{t:"AUSTRALIAN KOOKABURRA",b:"{z} {M} 999"}, koala:{t:"AUSTRALIAN KOALA",b:"{z} {M} 999"},
    eagle:{t:"UNITED STATES OF AMERICA",b:"{z} {M}",cu:1}, buff:{t:"UNITED STATES OF AMERICA",b:"{z} {M} 9999"}, sov:{g:110,cu:1},
    panda:{t:"PANDA",b:{gold:"{z} Au 999",silver:"{z} Ag 999"}}, lib:{t:{gold:"{z} ORO PURO",silver:"{z} PLATA PURA"},b:"LEY 999"}, lunar:{t:"LUNAR",b:"{z} {M} 9999"},
    fr:{t:"LIBERTE EGALITE FRATERNITE",b:"{Z}",g:120,cu:1}, pes:{t:"ESPAÑA",b:"{Z}",g:120,cu:1}, cent:{r:"lib",t:"50 PESOS",b:"37,5 GR ORO PURO",an:"1947",g:130,cu:1},
    cor:{r:"bicef",t:"100 CORONA",b:"ORO 900",an:"1915",g:130,cu:1}, duc:{r:"bicef",t:"{Z}",b:"ORO 986",an:"1915",g:130}, de:{t:"UNITED STATES OF AMERICA",b:"TWENTY DOLLARS",g:110,cu:1},
    arca:{t:"NOAH’S ARK",b:"{z} {M} 999"}, eur:{t:"ESPAÑA",b:"PLATA 925"}, dol:{r:"eagle",t:"E PLURIBUS UNUM",b:"ONE DOLLAR",g:120}, tal:{r:"bicef",t:"MARIA THERESIA",b:"BURGUND · TYR",an:"1780",g:130}
  };
  function pzAno(p){ var m=/(?:^|\D)(1[6-9]\d\d|20\d\d)(?!\d)/.exec(p.nt||""), d=MON_DIB[p.m]; return m?m[1]:d&&d.an||""; }
  function pzEs(p){ return p.t==="bar"?"bar":p.t==="g"?"bar":"coin"; }
  function pzClave(p){ return [p.k,p.t,p.m,p.t==="g"?"":p.z,p.m==="otra"?p.n:"",pzAno(p)].join("|"); }   // lo que cambia cómo se ve
  function relDe(p){ var d=MON_DIB[p.m]; return p.t==="coin"&&d?d.r||p.m:null; }
  // el relieve de un modelo: se pide una vez y sus cuatro cuadros pasan a ser los cuatro colores de una imagen. Si no llega, la moneda sale sin dibujo
  function pideRel(r,fn){
    if(!r){ fn(); return; }
    var e=RELS[r]; if(!e){ e=RELS[r]={q:[]}; var im=new Image(), ya=function(){ e.ok=true; e.q.splice(0).forEach(function(f){ f(); }); }; im.onload=function(){ try{
        var n=im.height, c=document.createElement("canvas"), x; c.width=n*4; c.height=n; x=c.getContext("2d"); x.drawImage(im,0,0); var d=x.getImageData(0,0,n*4,n).data, o=x.createImageData(n,n), k=0;
        for(var j=0;j<n;j++) for(var i=0;i<n;i++,k+=4){ var b=(j*n*4+i)*4; o.data[k]=d[b]; o.data[k+1]=d[b+n*4]; o.data[k+2]=d[b+n*8]; o.data[k+3]=d[b+n*12]; }
        e.d=o; }catch(x){} ya(); }; im.onerror=ya; im.src="img/rel/"+r+".webp"; }
    if(e.ok) fn(); else e.q.push(fn); }

  /* las letras: dos cuadros, la cara y el reverso, en blanco sobre negro (el blanco es lo que sobresale) */
  function letras(p,T){
    var c=document.createElement("canvas"), x, coin=pzEs(p)==="coin", d=MON_DIB[p.m]||{}, oro=p.k==="gold", W=coin?1:.6; c.width=T*2; c.height=T; x=c.getContext("2d");
    x.fillStyle="#000"; x.fillRect(0,0,T*2,T); x.fillStyle=x.strokeStyle="#fff"; x.textAlign="center"; x.textBaseline="alphabetic"; if("filter" in x) x.filter="blur("+(T/900).toFixed(2)+"px)";
    var FT=function(s,w){ x.font=(w||700)+" "+(s*T/2).toFixed(1)+"px Figtree, sans-serif"; };
    function cara(f){ x.save(); if(f){ x.translate(T,0); } x.beginPath(); x.rect(0,0,T,T); x.clip(); x.translate(T/2,T/2); if(!coin) x.scale(1/W,1); return function(){ x.restore(); }; }
    // texto en arco: r, el radio; de arriba o de abajo; sep, el aire entre letras
    function arco(t,r,s,abajo,sep,max,w){ if(!t) return; FT(s,w); var l=Array.from(t), an=l.map(function(q){ return x.measureText(q).width/(T/2)+sep; }), su=an.reduce(function(a,b){ return a+b; },0), e=Math.min(1,(max||2.6)*r/su); if(e<1){ FT(s*e,w); an=an.map(function(q){ return q*e; }); su*=e; }
      var R=r*T/2, a=-su/2/r; l.forEach(function(q,i){ var m=a+an[i]/2/r; x.save(); x.rotate(abajo?-m:m); x.translate(0,abajo?R:-R); x.fillText(q,0,0); x.restore(); a+=an[i]/r; }); }
    function recto(t,X,Y,s,w,max){ if(!t) return; FT(s,w); var q=x.measureText(t).width/(T/2); if(max&&q>max) FT(s*max/q,w); x.fillText(t,X*T/2,-Y*T/2); }
    function val(v){ v=v&&typeof v==="object"?v[p.k]:v; return v?v.replace("{z}",p.z).replace("{Z}",p.z).replace("{M}",oro?"GOLD":"SILVER").replace(/ oz\b/i," OZ").toUpperCase().replace("AU 999","Au 999").replace("AG 999","Ag 999"):""; }
    var ano=pzAno(p), fin;
    if(coin){
      fin=cara(0); var ch=d.g?.728:.775, otra=!MON_DIB[p.m];
      if(otra){ arco(p.n.toUpperCase(),.76,.135,false,.022,4.2); recto(p.z,0,-.12,.40,800,1.25); recto(ano,0,-.42,.15,700); }
      else { arco(val(d.t),ch,.125,false,.022,3.0); arco(val(d.b),ch+(d.g?.082:.088),.105,true,.018,2.7);
        if(d.lados&&ano){ recto(ano.slice(0,2),-.66,-.06,.15,700); recto(ano.slice(2),.64,-.06,.15,700); } else if(d.l){ recto(d.l,-.74,-.06,.105,700); recto(d.d,.74,-.06,.105,700); if(ano) recto(ano,0,-.64,.12,700); }
        else if(ano) recto(ano,0,p.m==="sov"?-.70:-.66,.12,700); }
      fin(); fin=cara(1);   // el reverso: lo que es, para quien la gire
      arco(oro?"ORO FINO":"PLATA FINA",.765,.13,false,.03,2.6); arco(num(p.g,p.g<10?2:1)+" GRAMOS",.855,.115,true,.026,2.6); recto(p.z,0,-.10,.42,800,1.15);
      for(var s=-1;s<=1;s+=2) for(var i=0;i<7;i++){ var a=(i-3)*.17, r=.80; x.save(); x.scale(s,1); x.rotate(-a); x.translate(r*T/2,0); x.rotate(.5); x.beginPath(); x.ellipse(0,0,.02*T/2,.062*T/2,0,0,7); x.fill(); x.restore(); }
      fin();
    }else{
      [0,1].forEach(function(f){ fin=cara(f); var Q=T/2, w=W*.84, h=.90; x.lineWidth=.022*Q; x.beginPath(); rr(x,-w*Q,-h*Q,2*w*Q,2*h*Q,.05*Q); x.stroke();
        if(!f){ x.save(); x.translate(0,-.57*Q); x.scale(.00066*Q,-.00066*Q); x.translate(-342,-321); x.fill(new Path2D(document.querySelector("#i-vault path").getAttribute("d"))); x.beginPath(); x.arc(468,150,60,0,7); x.arc(618,150,60,0,7); x.fill(); x.restore();
          recto(p.t==="g"?"g":p.z,0,-.06,.34,800,.84); recto(oro?"ORO FINO":"PLATA FINA",0,-.38,.12,700,.84); recto(oro?"999,9":"999",0,-.56,.12,700); recto(ano,0,-.76,.10,600); }
        else { recto(oro?"Au":"Ag",0,-.06,.62,800); recto(num(p.g,p.g<10?2:1)+" g",0,-.42,.15,700,.86); }
        fin(); }); }
    return c; }
  function rr(x,a,b,w,h,r){ x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
  // pinta una pieza en el lienzo común. o: {px: lado, rx, ry, rz (radianes), luz: [x,y], e: escala, T: finura de las letras}
  function g3Pinta(p,o){
    var G=g3(); if(!G) return null; var gl=G.gl, U=G.U, coin=pzEs(p)==="coin", W=.6, px=o.px, r=relDe(p), e0=r&&RELS[r], d=MON_DIB[p.m]||{}, oro=p.k==="gold";
    if(G.c.width!==px||G.c.height!==px){ G.c.width=px; G.c.height=px; } gl.viewport(0,0,px,px); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    var t=p.g>100?.13:.075, m=coin?g3Malla(G,"c",g3Disco(),.062,.014):g3Malla(G,"b"+t,g3Placa(W,1,.07),t,.03);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.b); [["p",3,0],["n",3,12],["q",2,24]].forEach(function(a){ var l=gl.getAttribLocation(G.p,a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,a[1],gl.FLOAT,false,32,a[2]); });
    G.rel=G.rel||{}; if(e0&&e0.d&&!G.rel[r]){ G.rel[r]=g3Tex(G,e0.d); e0.d=null; } var rel=r&&G.rel[r]; G.vac=G.vac||g3Tex(G,Object.assign(document.createElement("canvas"),{width:4,height:4})); var tm=rel||G.vac, T=o.T||(px>460?1024:px>170?512:256), kl=pzClave(p)+T;
    if(G.kl!==kl){ if(G.let) gl.deleteTexture(G.let); G.let=g3Tex(G,letras(p,T)); G.kl=kl; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tm); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,G.let); gl.activeTexture(gl.TEXTURE0);
    var cx=Math.cos(o.rx||0), sx=Math.sin(o.rx||0), cy=Math.cos(o.ry||0), sy=Math.sin(o.ry||0), cz=Math.cos(o.rz||0), sz=Math.sin(o.rz||0);
    // R = Rx·Ry·Rz, por columnas
    gl.uniformMatrix3fv(U.R,false,[cy*cz,cx*sz+sx*sy*cz,sx*sz-cx*sy*cz, -cy*sz,cx*cz-sx*sy*sz,sx*cz+cx*sy*sz, sy,-sx*cy,cx*cy]);
    var e=(o.e||1)*.94; gl.uniform4f(U.E,e,e,1,.10); gl.uniform3fv(U.C,oro?(d.cu?[1,.605,.165]:[1,.655,.15]):[.93,.935,.95]); gl.uniform3f(U.O,o.luz?o.luz[0]:0,o.luz?o.luz[1]:0,0);
    gl.uniform4f(U.K,coin?0:1,coin?.10:.13,.55,1.3/T); gl.uniform4f(U.Q,rel?.80:0,1,d.g||0,d.g?150:120); gl.uniform2f(U.W,coin?1:W,oro?1.3:1.05);
    gl.drawArrays(gl.TRIANGLES,0,m.n); return G.c; }

  /* una pieza pequeña (el estuche, la lista, elegir moneda): se pinta una vez por tamaño y se guarda, así que repintar la pantalla no
     cuesta nada. Van de una en una, para no parar el dedo. Si el móvil no puede con el 3D, la marca redonda de siempre (metBadge) */
  var MINI={}, MINIS=[], MCOLA=[], mVa=0;
  function pieza(p,css,o){
    if(!g3()) return metBadge(p); o=o||{};
    var px=Math.round(css*Math.min(3,window.devicePixelRatio||1)), k=[pzClave(p),px,o.rz||0,o.luz||0].join("@"), c=document.createElement("canvas"); c.className="pz"; c.width=c.height=px; c.style.width=c.style.height=css+"px"; c.setAttribute("aria-hidden","true");
    function pon(){ c.getContext("2d").drawImage(MINI[k],0,0); c.classList.add("ya"); }
    if(MINI[k]){ pon(); return c; }
    pideRel(relDe(p),function(){ MCOLA.push(function(){
      if(!MINI[k]){ var s=g3Pinta(p,{px:px,rx:o.rx||0,rz:o.rz||0,luz:o.luz}), m=document.createElement("canvas"); if(!s) return; m.width=m.height=px; m.getContext("2d").drawImage(s,0,0); MINI[k]=m; MINIS.push(k); if(MINIS.length>140) delete MINI[MINIS.shift()]; }
      pon(); }); mTira(); });
    return c; }
  function mTira(){ if(mVa) return; mVa=requestAnimationFrame(function paso(){ var t=performance.now(); while(MCOLA.length&&performance.now()-t<7) MCOLA.shift()(); mVa=MCOLA.length?requestAnimationFrame(paso):0; }); }

  /* la pieza en grande: gira con el dedo (con su inercia, y acaba siempre de cara o de cruz), se da la vuelta al tocarla y los reflejos
     cambian al mover el móvil. Quieta si está puesto «reducir movimiento» o el fondo quieto; a los 20 s sin tocarla se para */
  function giro(bt,p){
    var cv=bt.querySelector("canvas"), x=cv.getContext("2d"), L=cv.clientWidth||260, px=Math.min(840,Math.round(L*Math.min(3,window.devicePixelRatio||1))), q=still(), dl=bt.closest("dialog");
    var ry=q?0:-3.6, rx=0, v=0, meta=0, dedo=null, movio=false, t0=performance.now(), vivo=t0, ant=0, pint="", lentos=0, n=0, gi=null, g0=null, gs=[0,0];
    function orienta(e){ if(e.gamma==null||e.beta==null) return; var a=[e.gamma,e.beta]; if(!g0) g0=a.slice(); gi=[0,1].map(function(i){ var d=a[i]-g0[i]; if(Math.abs(d)>90) g0[i]=a[i]; g0[i]+=d*.01; return Math.max(-1,Math.min(1,d/32)); }); }
    if(!q) window.addEventListener("deviceorientation",orienta);
    function pinta(){ var k=[ry.toFixed(3),rx.toFixed(3),px].join(); if(k===pint) return; var s=g3Pinta(p,{px:px,rx:rx,ry:ry,e:.94}); if(!s) return; pint=k; if(cv.width!==px) cv.width=cv.height=px; else x.clearRect(0,0,px,px); x.drawImage(s,0,0); bt.dataset.cara=Math.cos(ry)<0?"cruz":"cara"; }
    function paso(t){
      if(!bt.isConnected||dl&&!dl.open){ window.removeEventListener("deviceorientation",orienta); return; } requestAnimationFrame(paso);
      var dt=Math.min(.05,(t-(ant||t))/1000); ant=t; if(!G3) pideRel(relDe(p),function(){ pint=""; });   // se perdió el lienzo: otra vez
      var am=q?0:Math.max(0,Math.min(1,1-(t-vivo-20000)/2500)), s=(t-t0)/1000, oy=am*Math.sin(s*.9)*(gi?.08:.24), ox=am*Math.sin(s*.63+1)*.07;
      if(gi) for(var i=0;i<2;i++) gs[i]+=(gi[i]-gs[i])*Math.min(1,dt*8);
      if(!dedo){ var h=dt/2; for(var j=0;j<2;j++){ v+=((meta+oy+gs[0]*.5-ry)*26-v*6.4)*h; ry+=v*h; } rx+=(ox-gs[1]*.34-rx)*Math.min(1,dt*6); }
      if((n++&1)&&!dedo&&Math.abs(v)<.5) return;   // casi quieta: con la mitad de fotogramas basta
      pinta(); if(dt>.03&&(dedo||Math.abs(v)>.5)){ if(++lentos>10&&px>320){ px=Math.round(px*.75); lentos=0; } } else if(lentos) lentos--;   // un móvil lento: con menos detalle, pero fluida
    }
    bt.addEventListener("pointerdown",function(e){ dedo={x:e.clientX,y:e.clientY,t:performance.now(),ry:ry}; movio=false; v=0; vivo=performance.now(); try{ bt.setPointerCapture(e.pointerId); }catch(z){} });
    bt.addEventListener("pointermove",function(e){ if(!dedo) return; var t=performance.now(), d=(e.clientX-dedo.x)*3.4/L, dd=Math.max(.004,(t-dedo.t)/1000); if(Math.abs(e.clientX-dedo.x)+Math.abs(ry-dedo.ry)*40>5) movio=true; ry+=d; v=v*.55+d/dd*.45; rx=Math.max(-.5,Math.min(.5,rx+(e.clientY-dedo.y)*1.2/L)); dedo.x=e.clientX; dedo.y=e.clientY; dedo.t=t; });
    function suelta(){ if(!dedo) return; if(performance.now()-dedo.t>90) v=0; dedo=null; v=Math.max(-22,Math.min(22,v)); meta=Math.round((ry+v*.26)/Math.PI)*Math.PI; if(q){ ry=meta; v=0; rx=0; } vivo=performance.now(); if(movio) toque("paso"); }
    ["pointerup","pointercancel","lostpointercapture"].forEach(function(k){ bt.addEventListener(k,suelta); });
    bt.addEventListener("click",function(){ if(movio){ movio=false; return; } meta+=Math.PI; vivo=performance.now(); if(q) ry=meta; toque("coge"); });
    pideRel(relDe(p),function(){ requestAnimationFrame(paso); });
  }
