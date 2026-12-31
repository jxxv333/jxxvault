// La APK simulada (window.Capacitor de mentira): «atrás» cierra la ventana de encima, la copia se guarda donde se elija y se actualiza sola,
// los avisos se programan sin datos personales y el bloqueo automático respeta lo que abre la propia app.
const { ok, browser, page, login, settings, nativeMock, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await p.addInitScript(nativeMock);
  await login(p, { native: true, demo: true });
  const open = () => p.evaluate(() => [...document.querySelectorAll("dialog[open]")].map((d) => d.id).sort().join(","));
  await settings(p); await p.click("#setv [data-themes]"); await p.waitForTimeout(200);
  ok(await open() === "setv,thv", "Ajustes y Temas abiertos");
  await p.evaluate(() => __back()); await p.waitForTimeout(100); ok(await open() === "setv", "«atrás» cierra Temas primero");
  await p.click("#chgPw"); await p.waitForTimeout(200); ok(await open() === "setv,sheet", "hoja encima de Ajustes");
  await p.evaluate(() => __back()); await p.waitForTimeout(100); ok(await open() === "setv", "«atrás» cierra la hoja y deja Ajustes");
  await p.evaluate(() => __back()); await p.waitForTimeout(100); ok(await open() === "", "«atrás» cierra Ajustes");
  await p.evaluate(() => document.querySelector('.tabbar button[data-tab="cartera"]').click()); await p.waitForTimeout(400); await p.click("#a-fiat .row"); await p.waitForTimeout(400); await p.click("#pg .tj", { position: { x: 60, y: 18 } }); await p.waitForTimeout(500);
  ok(await open() === "pg,sheet", "una cuenta, encima de la página de Efectivo"); await p.evaluate(() => __back()); await p.waitForTimeout(150); ok(await open() === "pg", "«atrás» cierra la hoja y deja la página");
  await p.evaluate(() => __back()); await p.waitForTimeout(150); ok(await open() === "" && await p.evaluate(() => document.querySelector('.tabbar button[data-tab="cartera"]').getAttribute("aria-current") === "page" || !document.getElementById("tab-cartera").hidden), "«atrás» cierra la página y sigue en Cartera");
  await settings(p);
  ok(/Android · versión/.test(await p.textContent("#appVer")) && await p.textContent("#keyVal") === "Opcional", "versión de Android y Finnhub opcional");
  ok(!(await p.evaluate(() => notifGrp.hidden)), "salen los avisos");
  await p.evaluate(() => { window.__perm = "denied"; }); await p.click("label:has(#nBk)"); await p.waitForTimeout(250);
  ok(!(await p.isChecked("#nBk")) && /Permite/.test(await p.textContent("#notifMsg")), "sin permiso se queda apagado y lo dice");
  await p.evaluate(() => { window.__perm = "granted"; window.__ln = []; }); await p.click("label:has(#nBk)"); await p.waitForTimeout(250); await p.click("label:has(#nExt)"); await p.waitForTimeout(250);
  const ns = await p.evaluate(() => window.__ln.filter((x) => x[0] === "schedule").pop()[1].notifications);
  ok(ns.length === 2 && ns[0].id === 1 && ns[1].schedule.on.day === 1, "programa el aviso de la copia y el del extracto");
  ok(!/prueba|€|\d+,\d\d|Supermercado/.test(JSON.stringify(ns)), "los avisos no llevan datos personales");
  // copia fuera del móvil: se elige el sitio y la app sabe si se ha guardado
  const fuera = async (sitio, fija) => { await p.evaluate((s) => { window.__sitio = s; }, sitio); await p.click("#exportBtn"); await p.waitForSelector("#bk-fija"); await p.setChecked("#bk-fija", fija); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(700); return p.textContent("#backupMsg"); };
  ok(await p.textContent("#bkLast") === "Nunca" && await p.isVisible("#bkHow"), "sin copia fuera, «Nunca», y cómo funcionan");
  let m = await fuera("cancel", true); ok(/No se ha guardado ninguna/.test(m) && await p.textContent("#bkLast") === "Nunca", "si se cancela, lo dice: " + m);
  m = await fuera("error", true); ok(/Prueba en otro sitio/.test(m) && await p.textContent("#bkLast") === "Nunca", "si no se puede escribir, también: " + m);
  m = await fuera({ donde: "este móvil", fija: true }, false); ok(/Si pierdes el móvil/.test(m) && await p.textContent("#bkLast") === "Hoy", "en el propio móvil, avisa: " + m);
  m = await fuera({ donde: "Google Drive", fija: true }, true); ok(/guardada en Google Drive.*actualizará sola/.test(m) && /Se actualiza sola en Google Drive/.test(await p.textContent("#bkS")), "en Drive, y se actualiza sola: " + m);
  const sal = await p.evaluate(() => window.__fuera); ok(sal.length === 2 && /^jxxvault-copia-\d{4}-\d\d-\d\d\.json$/.test(sal[0].name) && sal[1].name === "jxxvault-copia.json" && JSON.parse(sal[1].data).enc === 1 && !/Supermercado/.test(sal[1].data), "lo que sale va cifrado");
  ok(await p.evaluate(() => window.__fs.some((x) => x[0] === "deleteFile" && x[1].path === "copia-tmp.json")), "no deja el archivo de paso en la caché");
  m = await fuera({ donde: "este móvil", fija: true }, false); ok(/Google Drive/.test(await p.textContent("#bkS")), "una suelta no desactiva la de Drive: " + await p.textContent("#bkS"));
  // enviarla por «Compartir»; si Android no sabe decir si se envió, se pregunta
  await p.click("#exportBtn"); await p.click("#bk-env"); await p.waitForTimeout(700); ok(await p.evaluate(() => window.__shared.length) === 1 && /enviada/.test(await p.textContent("#backupMsg")), "«Enviarla» abre Compartir");
  await p.evaluate(() => { const o = window.__native; window.__native = (a, b, c) => a === "Share" ? (window.__native = o, Promise.reject(new Error("Share canceled"))) : o(a, b, c); });
  await p.click("#exportBtn"); await p.click("#bk-env"); await p.waitForTimeout(700); ok(/¿Has enviado/.test(await p.textContent("#sheetTitle")), "en la duda, pregunta"); await p.click('#sheet [data-ch="0"]'); await p.waitForTimeout(200);
  // bloqueo «Al salir»
  await p.click("#lockAfterBtn"); await p.click('#sheet [data-ch=\"0\"]'); await p.waitForTimeout(200);
  const vis = (h) => p.evaluate((h) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, h);
  await p.evaluate(() => { window.__sitio = "cancel"; }); await p.click("#exportBtn"); await p.waitForSelector("#bk-fija"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300); await vis(true); await p.waitForTimeout(1300); await vis(false); await p.waitForTimeout(600);
  ok(await p.evaluate(() => !document.body.classList.contains("locked")), "volver del selector no bloquea");
  await vis(true); await p.waitForTimeout(1300); await vis(false); await p.waitForTimeout(1500);
  ok(await p.isVisible("#lockBtn"), "salir y volver pide la contraseña");
  // al día siguiente se actualiza sola en el mismo sitio; si falla, lo dice (y el engranaje avisa)
  const otroDia = async (h, sitio) => { await p.addInitScript(([h, s]) => { const n = Date.now.bind(Date); Date.now = () => n() + h * 36e5; window.__sitio = s; }, [h, sitio]); await login(p, { native: true }); };
  await otroDia(22, null); await p.waitForFunction(() => window.__fuera && window.__fuera.length, null, { timeout: 15000 });
  const re = await p.evaluate(() => window.__fuera[0]); ok(re.destino === "content://drive/doc/1" && JSON.parse(re.data).enc === 1, "al día siguiente, la actualiza sola");
  await otroDia(22, "error"); await p.waitForTimeout(7500); ok(!await p.evaluate(() => document.getElementById("setBtn").classList.contains("due")), "un fallo suelto (sin conexión) no da la alarma");
  await otroDia(72, "error"); await p.waitForFunction(() => document.getElementById("setBtn").classList.contains("due"), null, { timeout: 15000 }); await settings(p);
  ok(/No se ha podido actualizar en Google Drive/.test(await p.textContent("#bkS")), "si no puede, lo dice: " + await p.textContent("#bkS"));
  await p.click("#exportBtn"); await p.click("#bk-no"); await p.waitForTimeout(300); ok(/En Drive, por si/.test(await p.textContent("#bkS")), "se puede dejar de actualizar");
  await done(b, [p]);
})();
