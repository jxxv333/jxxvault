// Gastos: cambiar el día de un gasto (p. ej. un traspaso del 30 que es del mes siguiente) y la regla «siempre».
const { ok, browser, page, login, tab, lista, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b);
  await login(p, { demo: true }); await tab(p, "gastos"); await lista(p);
  const go = async (k) => { for (let i = 0; i < Math.abs(k); i++) { await p.click(k < 0 ? "#gLPrev" : "#gLNext"); await p.waitForTimeout(200); } };
  const ana = async () => p.locator("#gList .grow", { hasText: "Ana Prueba" }).allTextContents();
  await go(-2);
  ok((await ana()).length === 1, "el traspaso del último día sale en su mes");
  await p.locator("#gList .grow", { hasText: "Ana Prueba" }).click(); await p.waitForTimeout(250);
  const d0 = await p.inputValue("#g-day");
  ok(await p.isHidden("#g-nrl"), "la regla no sale hasta que hace falta");
  await p.click("#g-next");
  const d1 = await p.inputValue("#g-day");
  ok(d1.endsWith("-01") && d1 > d0, `«Al mes siguiente»: ${d0} → ${d1}`);
  ok(await p.isVisible("#g-nrl"), "y ofrece hacerlo siempre");
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  ok((await ana()).length === 0, "ya no cuenta en ese mes");
  await go(1);
  let t = await ana();
  ok(t.length === 2 && t.some((x) => /, del \d+ \S+/.test(x)), "cuenta en el siguiente, con el día del extracto: " + t.join(" | "));
  // la regla: lo de esa persona de los últimos días, al mes siguiente
  await p.locator("#gList .grow", { hasText: "del " }).filter({ hasText: "Ana Prueba" }).click(); await p.waitForTimeout(250);
  ok(/En el extracto/.test(await p.textContent("#sheet")), "la ficha dice el día del extracto");
  await p.check("#g-nr"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  t = await ana(); ok(t.length === 1 && /, del /.test(t[0]), "con «siempre», el de este mes pasa al siguiente");
  await go(-2); t = await ana(); ok(t.length === 0, "y el de hace tres meses también");
  // volver al día del extracto (el de hace tres meses, que movió la regla)
  await go(1); await p.locator("#gList .grow", { hasText: "Ana Prueba" }).click(); await p.waitForTimeout(250);
  const moved = await p.inputValue("#g-day"); await p.click("#g-orig"); const back = await p.inputValue("#g-day");
  ok(moved.endsWith("-01") && back < moved && !back.endsWith("-01"), `«Volver» pone el día del extracto: ${moved} → ${back}`);
  await p.uncheck("#g-nr"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  ok((await ana()).length === 0, "deja de contar en este mes");
  await go(-1); t = await ana(); ok(t.length === 1 && !/, del /.test(t[0]), "vuelve a su mes");
  await go(3); ok((await ana()).length === 0, "quitar la regla devuelve el de este mes al anterior");
  await go(-1); ok((await ana()).length === 2, "y el que moviste a mano se queda donde lo pusiste");
  await done(b, [p]);
})();
