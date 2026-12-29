// Ajustes: se abre con el logo y el engranaje, enseña los valores y abre sus hojas y Temas encima.
const { ok, PW, browser, page, login, settings, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 800 } });
  await login(p, { demo: true });
  ok(await p.evaluate(() => setBtn.classList.contains("due")), "punto en el engranaje: aún no hay copia");
  await p.click(".top .brand"); await p.waitForTimeout(250);
  ok(await p.evaluate(() => setv.open), "el logo abre Ajustes");
  const v = await p.evaluate(() => ({ th: thName.textContent, u: acctUser.textContent, bk: bkLast.textContent, lim: limVal.textContent, cat: catVal.textContent, lock: lockAfterVal.textContent, mov: movVal.textContent }));
  ok(v.th === "Líneas" && v.u === "prueba" && v.bk === "Nunca" && v.lock === "A los 5 minutos" && v.mov === "Automático", "valores: " + JSON.stringify(v));
  ok(!(await p.evaluate(() => [...setv.querySelectorAll("*")].some((e) => e.getBoundingClientRect().right > innerWidth + 0.5))), "nada se sale de Ajustes");
  await p.click("#setv [data-themes]"); await p.waitForTimeout(250);
  await p.click("#thv .thc[data-k=aura]"); await p.click("#thvX"); await p.waitForTimeout(200);
  ok(await p.textContent("#thName") === "Dinámico" && await p.evaluate(() => setv.open), "Temas se abre encima y al cerrarlo sigue Ajustes");
  await p.click("#setv [data-act=lim]"); await p.waitForTimeout(250);
  await p.fill("#l-amt", "900"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(250);
  ok(/•|900/.test(await p.textContent("#limVal")), "el límite se actualiza: " + await p.textContent("#limVal"));
  for (const [sel, what] of [["[data-scats]", "Categorías"], ["[data-sbud]", "Presupuestos"], ["#chgPw", "Usuario y contraseña"], ["#keyBtn", "Clave de Finnhub"], ["#lockAfterBtn", "Bloqueo"], ["#movBtn", "Fondo animado"]]) {
    await p.click("#setv " + sel); await p.waitForTimeout(200); ok(await p.evaluate(() => sheet.open), what + " abre su hoja"); await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  }
  await p.click("#lockAfterBtn"); await p.click('#sheet [data-ch=\"1\"]'); await p.waitForTimeout(200);
  ok(await p.textContent("#lockAfterVal") === "A 1 minuto", "bloqueo: «A 1 minuto»");
  await p.click("#movBtn"); await p.click('#sheet [data-ch=\"2\"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.body.classList.contains("still")) && await p.textContent("#movVal") === "Quieto", "fondo quieto");
  ok(await p.evaluate(() => notifGrp.hidden), "en la web no salen los avisos");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exportBtn")]); await p.waitForTimeout(300);
  ok(await p.textContent("#bkLast") === "Hoy" && !(await p.evaluate(() => setBtn.classList.contains("due"))), "tras exportar: «Hoy» y sin punto");
  await p.click("#setvX"); await p.waitForTimeout(150); ok(!(await p.evaluate(() => setv.open)), "la X cierra Ajustes");
  await settings(p); ok(await p.evaluate(() => setv.open), "el engranaje abre Ajustes");
  // cambiar la contraseña pide la de ahora
  await p.click("#chgPw"); await p.fill("#c-pw0", "no-es-esta"); await p.fill("#c-pw1", "otra-clave-9"); await p.fill("#c-pw2", "otra-clave-9"); await p.click("#sheet button[type=submit]");
  await p.waitForSelector("#sheet .err:not([hidden])"); ok(/contraseña actual/.test(await p.textContent("#sheet .err")), "sin la contraseña de ahora no se puede cambiar");
  await p.fill("#c-pw0", PW); await p.click("#sheet button[type=submit]"); await p.waitForFunction(() => /cambiada/.test(toast.textContent));
  await p.click("#lockNow"); await p.waitForSelector("#lockBtn"); await p.fill("#pw1", "otra-clave-9"); await p.click("#lockBtn"); await p.waitForSelector("#lock", { state: "hidden" }); ok(true, "y se entra con la nueva");
  await done(b, [p]);
})();
