// La APK simulada (window.Capacitor de mentira): «atrás» cierra la ventana de encima, exportar abre Compartir,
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
  await settings(p);
  ok(/Android · versión/.test(await p.textContent("#appVer")) && await p.textContent("#keyVal") === "Opcional", "versión de Android y Finnhub opcional");
  ok(!(await p.evaluate(() => notifGrp.hidden)), "salen los avisos");
  await p.evaluate(() => { window.__perm = "denied"; }); await p.click("label:has(#nBk)"); await p.waitForTimeout(250);
  ok(!(await p.isChecked("#nBk")) && /Permite/.test(await p.textContent("#notifMsg")), "sin permiso se queda apagado y lo dice");
  await p.evaluate(() => { window.__perm = "granted"; window.__ln = []; }); await p.click("label:has(#nBk)"); await p.waitForTimeout(250); await p.click("label:has(#nExt)"); await p.waitForTimeout(250);
  const ns = await p.evaluate(() => window.__ln.filter((x) => x[0] === "schedule").pop()[1].notifications);
  ok(ns.length === 2 && ns[0].id === 1 && ns[1].schedule.on.day === 1, "programa el aviso de la copia y el del extracto");
  ok(!/prueba|€|\d+,\d\d|Supermercado/.test(JSON.stringify(ns)), "los avisos no llevan datos personales");
  await p.click("#exportBtn"); await p.waitForTimeout(700);
  ok(await p.evaluate(() => window.__shared.length) === 1 && await p.textContent("#bkLast") === "Hoy", "exportar abre Compartir");
  // bloqueo «Al salir»
  await p.click("#lockAfterBtn"); await p.check('#sheet input[name=ch][value="0"]'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(200);
  const vis = (h) => p.evaluate((h) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, h);
  await p.click("#exportBtn"); await vis(true); await p.waitForTimeout(1300); await vis(false); await p.waitForTimeout(600);
  ok(await p.evaluate(() => !document.body.classList.contains("locked")), "volver de Compartir no bloquea");
  await vis(true); await p.waitForTimeout(1300); await vis(false); await p.waitForTimeout(1500);
  ok(await p.isVisible("#lockBtn"), "salir y volver pide la contraseña");
  await done(b, [p]);
})();
