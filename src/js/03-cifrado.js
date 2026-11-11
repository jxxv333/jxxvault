  /* ---------- datos cifrados ----------
     Los datos se cifran con una clave aleatoria (AES-GCM). Esa clave se guarda dos veces:
     cifrada con tu contraseña (PBKDF2) y cifrada con la clave pública del administrador (RSA-OAEP).
     La clave privada del administrador va aquí cifrada con su contraseña: el código no contiene la contraseña. */
  var ENC="micartera.enc.v1", ITER=250000, ADMIN_USER="administrador";
  var ADMIN={"pub": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArQ4xvtRPrJiVBMu0FPvxt1lzpSVCTYERJ6MdPnQMgUm4bYFYFyaqQw0XvGmGYgQrKsAA5+0HdOlmSKvhowJpu9+yJzIDAX44M/s2VHBo1zbcmovEcefJpFj/fu+rvW72tSbb5Gfx1xqbwHPvhKUQTuvnXcgbSrg8+Usum5wC7S4w8Jsz6Uf63HLIW5JnW/dp/BnRlTfLWKsOs/gfPFo+wVT78quOC/RXTYMSDKdErEnPpqIJvvIe7ELBWw3UWkzWs6zfMlYbfqu3esbhb5hjbeMEn+wXXLUx9EXzCqDe5b2+ui6zK2Dn4USq69LfefD0LCwO7EKmTBxvd1WcT70MDQIDAQAB", "salt": "OTM1Ry7OxcHf7gDwAI4Hug==", "iv": "LmERnR8HLhCsklHc", "it": 600000, "priv": "UFASBAMpy61koaGvZpPwFDpUN7y+FWjcna7H1eZ9Po3FX3dopOsdxhSQT6nN0WQ26ysToSuvTL70ISu/B2uFyIuF2zZ/X31LVPgAWsafcUm+31wAHj8iijTZcfkiqRNQhhcfsS31fUJk3zKkNnEh9aWkGBmaiJWi04rFwuoeydaQsClhtwpsY+cdGfyxVkb1U7uaAJ7mwxgaMscVtCJZafbniI5irvul2vi+eLfn4/5cyAqHpge85J7KYbVSSAhhgLOrVjCDuKQmsy5216AuUDMGvCVJ4gMZIreNJKz0/KfsyF2YCv4+scaDds0USxGt0UnBJkqN7uHWTt4eTcZ3VfWdEPPR4AOekz2Xe19/OBudnTH1SJ7jrPkmpIhV8Zhm6Rj7bvHR/U6KCu02Tb9jYIO44wh/RGD5xOIymZSZga/e9j6mpbkfHQUsF7hSq85Wzj0hOX+kAc/zHdsNDi9/w06TVCobihWlLCNaUmSZirYUIPzisdOcM+6zhwzy7j2IvkbwBp6tD2RV5I9ztIX9potV1b+7YFMu7/k3SFaOuPx4NwpDyXMSfabU2J1cFZgEvU6EGAXzWBarg+C36WNQAqssE9hbhAi6ywYlJo7kfGwWUewi7K2Cfqer+x6Bc+6BtWl2FVWMeT/gh6Twu7vBoEWmEcWqfrGMm3GnXgRJQQcQ0RVFYSD2xVkC527+e9FfHe2bE2jbIBcp6XwHR5i4g6C8TqsyL/jsYoWPdMIJs68r/ZLDxG8wV4uCX2dZz8Fps3o7qvt2StXUxrUrJRgdfg37BP2WlUB0pKDISpmjn7S+ASE7rBEspZKZmUHSzFHtd3bcz8rHGNpFpSgVwMmKHuU9IUtHLld4z8g5gjGJa32icNOtlqrGX4indoRbQYE0YIor3nDGN9IuLeI888UOgTSP/FWjOFQ6KTn8a6a/CL0s71uinJvqSxhYLSnIEonBQobi2KbPi3AC3I0W9watU5CxSY1K8+4Ft45vrNeB7RM+k5PvcUBMxdPPv9Ac7poZzTnMfzG6QlG30/pONa49LTrhh2xCVL3kTP7WtuvzscTMCg/1mzkd6cO+m+/n8g0v5lPtRS7Ui5pCMzJR3nF8MTy/eo2hrDJUemO4JDO2oGonwepEIcNgD6cFJZLY+mo9DnU89pWTHvrSZ9NBB5EJtJvYF4gS3dZS41ILVyTXrsx6bUTW0ZrxYWv3ctURnDNoIW7yoD+v5fvgPPGL9zyraqKy090bFSc/2vertBqarzhpkZ4dlhbfbn16YR7ATgBsyAzfnUyELx/2161eG6hp7+SKL5CpBOq6cEtz0l2diolmNhsREn3vPFAzJh+HW3AQB659fdul8sjkCb55OhHsTcRCOYlZWdH3bhZ9TvRMFBfqyRN4JcbqIxYwOSb492ZUiycjGx3DXKuvenlkT72DbjUkwQQsvbufKBDJOBDYDYDhc0r8s+y60IALXuKtcXJ0qHOQflm63fWy5pjRdaEb56MMsrfEFR4OCI+C4lPUQTFk+w9LcmLb0v3m4jVhHSY2spLVt5HT6SR+lkilijmB1KuqDsSHDo/K+uBAXoRg3lUTBlC5q6LJ9eKoJSILez/wWuMd4dLu/S4uicPMyiPraG6aTFW/0DLG16qMY33d1aPR"};
  var DEK=null, REC=null, saveQ=Promise.resolve(), started=false, sessionAdmin=false;
  var SUB=window.crypto&&crypto.subtle;
  function rnd(n){return crypto.getRandomValues(new Uint8Array(n))}
  function b64(u8){ var s=""; for(var i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); }
  function unb64(s){ var b=atob(s), u=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
  function normUser(u){ return String(u||"").trim().toLowerCase(); }
  function pbkdf(pw,salt,it,usages){
    return SUB.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]).then(function(k){
      return SUB.deriveKey({name:"PBKDF2",salt:salt,iterations:it,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,usages); });
  }
  function unwrapDEK(wrapped,key,alg){ return SUB.unwrapKey("raw",wrapped,key,alg,{name:"AES-GCM"},true,["encrypt","decrypt"]); }
  function userWrap(user,pw,dek){
    var salt=rnd(16), iv=rnd(12);
    return pbkdf(pw,salt,ITER,["wrapKey","unwrapKey"]).then(function(k){ return SUB.wrapKey("raw",dek,k,{name:"AES-GCM",iv:iv}); })
      .then(function(w){ return {user:user,salt:b64(salt),it:ITER,iv:b64(iv),wrap:b64(new Uint8Array(w))}; });
  }
  function adminWrap(dek){
    return SUB.importKey("spki",unb64(ADMIN.pub),{name:"RSA-OAEP",hash:"SHA-256"},false,["wrapKey"])
      .then(function(pk){ return SUB.wrapKey("raw",dek,pk,{name:"RSA-OAEP"}); }).then(function(w){ return b64(new Uint8Array(w)); });
  }
  function adminPriv(pw){
    return pbkdf(pw,unb64(ADMIN.salt),ADMIN.it,["decrypt"])
      .then(function(k){ return SUB.decrypt({name:"AES-GCM",iv:unb64(ADMIN.iv)},k,unb64(ADMIN.priv)); })
      .then(function(pk8){ return SUB.importKey("pkcs8",pk8,{name:"RSA-OAEP",hash:"SHA-256"},false,["unwrapKey"]); });
  }
  function openWith(dek,rec){
    return SUB.decrypt({name:"AES-GCM",iv:unb64(rec.iv)},dek,unb64(rec.ct)).then(function(pt){
      DEK=dek; REC=rec; applySaved(JSON.parse(new TextDecoder().decode(pt))); });
  }
  function login(user,pw){
    var rec=get(ENC), bad=function(){ throw {msg:"Usuario o contraseña incorrectos."}; };
    if(!rec) throw {msg:"Aún no hay datos en este móvil."};
    if(user===ADMIN_USER){
      if(rec.v!==2||!rec.a) throw {msg:"Entra una vez con tu usuario para activar el acceso de administrador."};
      return adminPriv(pw).catch(bad).then(function(pk){ return unwrapDEK(unb64(rec.a),pk,{name:"RSA-OAEP"}); })
        .then(function(dek){ sessionAdmin=true; return openWith(dek,rec); });
    }
    if(rec.v===2){
      if(user!==rec.u.user) return Promise.reject({msg:"Usuario o contraseña incorrectos."});
      return pbkdf(pw,unb64(rec.u.salt),rec.u.it,["wrapKey","unwrapKey"])
        .then(function(k){ return unwrapDEK(unb64(rec.u.wrap),k,{name:"AES-GCM",iv:unb64(rec.u.iv)}); }).catch(bad)
        .then(function(dek){ return openWith(dek,rec); });
    }
    // datos de la versión anterior (solo contraseña): se abren y se pasan al formato nuevo con este usuario
    return pbkdf(pw,unb64(rec.salt),rec.it||ITER,["decrypt"])
      .then(function(k){ return SUB.decrypt({name:"AES-GCM",iv:unb64(rec.iv)},k,unb64(rec.ct)); }).catch(bad)
      .then(function(pt){ applySaved(JSON.parse(new TextDecoder().decode(pt))); return newVault(user,pw); });
  }
  /* ---------- huella (WebAuthn + PRF) ----------
     La huella no guarda la contraseña: el sensor del móvil genera un secreto (extensión PRF)
     que solo sale tras verificar la huella, y con él se cifra una copia más de la clave de datos. */
  var BIO_INFO=new TextEncoder().encode("vaultjxxv-huella");
  /* En la APK no hay WebAuthn: el complemento NativeBiometric guarda un secreto en el almacén seguro de Android (Keystore)
     que solo se entrega tras verificar la huella, y con él se cifra la copia de la clave de datos (modo «native»).
     Es el equivalente al modo PRF. La contraseña sigue sirviendo siempre (CLAUDE.md, regla 6). */
  var NB_KEY="jxxvault-huella";
  function nbio(){ return plugin("NativeBiometric"); }
  function nbioTxt(){ extAt=Date.now(); return {reason:"Entrar en Jxxvault",title:"Jxxvault",subtitle:"Usa tu huella para entrar",negativeButtonText:"Usar contraseña"}; }
  function nbioErr(e){ var c=String(e&&e.code!=null?e.code:""), m=String(e&&e.message||"");
    if(c==="16"||c==="15"||/cancel/i.test(m)) return {cancel:true,msg:"Has cancelado la huella.",code:c};
    if(c==="21") return {msg:"La huella guardada ya no sirve. Entra con la contraseña y actívala de nuevo.",code:c};
    if(c==="2"||c==="4") return {msg:"Demasiados intentos. Espera un poco o entra con la contraseña.",code:c};
    return {msg:"No se pudo usar la huella.",code:c||m}; }
  function bioCapable(){
    if(NATIVE){ var nb=nbio(); if(!SUB||!nb) return Promise.resolve(false);
      return nb.isAvailable({useFallback:false}).then(function(r){ return !!(r&&r.isAvailable); }).catch(function(){ return false; }); }
    if(!SUB||!window.PublicKeyCredential||!PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function(){return false});
  }
  function bioKey(out){
    return SUB.importKey("raw",out,"HKDF",false,["deriveKey"]).then(function(k){
      return SUB.deriveKey({name:"HKDF",hash:"SHA-256",salt:new Uint8Array(32),info:BIO_INFO},k,{name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]); });
  }
  function prfOut(cred){ var r=cred&&cred.getClientExtensionResults&&cred.getClientExtensionResults(); return r&&r.prf&&r.prf.results&&r.prf.results.first||null; }
  function bioAssert(id,salt){
    var pk={challenge:rnd(32),allowCredentials:[{type:"public-key",id:id}],userVerification:"required",timeout:60000};
    if(salt) pk.extensions={prf:{eval:{first:salt}}};
    return navigator.credentials.get({publicKey:pk});
  }
  /* Modo «llave»: para móviles cuyo gestor de huellas no da el secreto PRF (p. ej. Samsung Pass).
     La clave de datos se cifra con una clave del navegador que no se puede exportar (IndexedDB),
     y la app solo la usa después de que el móvil verifique la huella. Menos seguro que el modo PRF. */
  function idbReq(mode,fn){ return new Promise(function(res,rej){
    var o=indexedDB.open("vaultjxxv",1); o.onupgradeneeded=function(){ o.result.createObjectStore("k"); };
    o.onerror=function(){ rej(o.error); };
    o.onsuccess=function(){ var tx=o.result.transaction("k",mode), q=fn(tx.objectStore("k"));
      tx.oncomplete=function(){ res(q&&q.result); }; tx.onerror=function(){ rej(tx.error); }; };
  }); }
  var GATE_ASK="Tu móvil no deja usar la huella para cifrar los datos, solo para comprobar que eres tú.\n\n"+
    "Se puede activar igualmente: la huella hará de llave para entrar y la clave de tus datos se guardará en este navegador, protegida y sin poder copiarse, pero no cifrada con la huella. Es algo menos seguro que entrar con contraseña.\n\n¿Activar la huella así?";
  function wrapWith(k,b){ var iv=rnd(12);
    return SUB.wrapKey("raw",DEK,k,{name:"AES-GCM",iv:iv}).then(function(w){ b.iv=b64(iv); b.wrap=b64(new Uint8Array(w)); REC.b=b; return save(); }); }
  function bioEnable(){
    if(NATIVE){ var nb=nbio(), sec=rnd(32);
      return nb.setData({key:NB_KEY,value:b64(sec),accessControl:2})   // 2 = BIOMETRY_ANY: sigue valiendo si añades otra huella
        .then(function(){ return nb.getSecureData(Object.assign({key:NB_KEY},nbioTxt(),{subtitle:"Confirma tu huella para activarla"})); })
        .then(function(d){ return bioKey(unb64(d.value)); })
        .then(function(k){ return wrapWith(k,{mode:"native"}); })
        .catch(function(e){ nb.deleteData({key:NB_KEY}).catch(function(){}); throw e&&e.msg?e:nbioErr(e); }); }
    var salt=rnd(32), user=REC.u.user, id;
    return navigator.credentials.create({publicKey:{rp:{name:"Jxxvault"},user:{id:rnd(16),name:user,displayName:user},challenge:rnd(32),
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],timeout:60000,attestation:"none",
      authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"discouraged"},
      extensions:{prf:{eval:{first:salt}}}}}).then(function(c){
        var r=c.getClientExtensionResults()||{}; id=new Uint8Array(c.rawId);
        if(r.prf&&r.prf.results&&r.prf.results.first) return r.prf.results.first;
        if(r.prf&&r.prf.enabled===true) return bioAssert(id,salt).then(prfOut);   // algunos móviles solo dan el secreto al volver a poner el dedo
        return null;
      }).then(function(out){
        if(out) return bioKey(out).then(function(k){ return wrapWith(k,{mode:"prf",id:b64(id),salt:b64(salt)}); });
        if(!confirm(GATE_ASK)) throw {msg:"No se ha activado la huella."};
        return SUB.generateKey({name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]).then(function(k){
          return idbReq("readwrite",function(st){ return st.put(k,"bio"); }).then(function(){ return wrapWith(k,{mode:"gate",id:b64(id)}); }); });
      });
  }
  function bioDisable(){ delete REC.b; var nb=nbio();
    return Promise.all([save(), nb?nb.deleteData({key:NB_KEY}).catch(function(){}):idbReq("readwrite",function(st){ return st.delete("bio"); }).catch(function(){})]); }
  function bioLogin(){
    var rec=get(ENC); if(!rec||rec.v!==2||!rec.b) return Promise.reject({msg:"La huella no está activada."});
    var b=rec.b, gate=b.mode==="gate";
    if(b.mode==="native"){ var nb=nbio(); if(!nb) return Promise.reject({msg:"La huella no está disponible."});
      return nb.getSecureData(Object.assign({key:NB_KEY},nbioTxt())).catch(function(e){ throw nbioErr(e); })
        .then(function(d){ return bioKey(unb64(d.value)); })
        .then(function(k){ return unwrapDEK(unb64(b.wrap),k,{name:"AES-GCM",iv:unb64(b.iv)}).catch(function(){ throw {msg:"La huella guardada ya no sirve. Entra con la contraseña y vuelve a activarla."}; }); })
        .then(function(dek){ return openWith(dek,rec); }); }
    return bioAssert(unb64(b.id),gate?null:unb64(b.salt)).then(function(c){
        if(gate) return idbReq("readonly",function(st){ return st.get("bio"); }).then(function(k){
          if(!k) throw {msg:"La huella ya no sirve en este navegador. Entra con la contraseña y actívala de nuevo."}; return k; });
        var o=prfOut(c); if(!o) throw {msg:"Este móvil no permite usar la huella para cifrar."}; return bioKey(o);
      })
      .then(function(k){ return unwrapDEK(unb64(b.wrap),k,{name:"AES-GCM",iv:unb64(b.iv)}); })
      .catch(function(e){ if(e&&e.msg) throw e;
        var n=e&&e.name||"";
        throw {cancel:n==="NotAllowedError", msg:n==="NotAllowedError"?"El móvil no dejó usar la huella (cancelado o no encuentra la huella guardada para esta app).":
          n==="OperationError"?"La huella guardada ya no sirve. Entra con la contraseña y vuelve a activarla.":"No se pudo entrar con la huella.", code:n||String(e&&e.message||e)}; })
      .then(function(dek){ return openWith(dek,rec); });
  }
  function newVault(user,pw){
    return SUB.generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"]).then(function(dek){
      return Promise.all([userWrap(user,pw,dek),adminWrap(dek)]).then(function(r){ DEK=dek; REC={v:2,u:r[0],a:r[1]}; return save(); });
    });
  }

