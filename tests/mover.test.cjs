// Ordenar las secciones manteniendo pulsado y arrastrando con el dedo, en Mi mes, Análisis y Movimientos, y las fichas de Análisis entre ellas; se recuerda al volver a entrar.
const { ok, browser, page, login, reveal, tab, demo, tmp, done } = require("./lib.cjs");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 760 }, hasTouch: true });
  // con precios inventados, para que las secciones de Análisis no dependan de la red
  await p.route("**/api.coingecko.com/**", (r) => /coins\/markets/.test(r.request().url()) ? r.fulfill({ json: [["bitcoin", 50000], ["tether-gold", 2600], ["kinesis-silver", 31], ["euro-coin", 1.08], ["sp500-xstock", 600]].map(([id, v]) => ({ id, current_price: v, price_change_percentage_24h: 1, last_updated: new Date().toISOString() })) }) : r.abort());
  const d = demo(); d.data.mOrder = ["gastos", "mes", "inv"]; const f = path.join(tmp, "mover.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(p); await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await p.reload(); await login(p); await reveal(p);
  const c = await p.context().newCDPSession(p), T = (type, x, y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const orden = (t) => p.evaluate((t) => [...document.querySelectorAll(`.secs[data-secs="${t}"]>[data-m]`)].map((e) => e.dataset.m).join(), t);
  async function arrastra(sel, dy, espera) {
    const r = await p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: "center" }); const q = e.getBoundingClientRect(); return [q.left + 30, q.top + q.height / 2]; }, sel); await p.waitForTimeout(120);
    await T("touchStart", r[0], r[1]); await p.waitForTimeout(espera || 460); const solo = await p.evaluate(() => { const s = document.querySelector(".secs.compact"); return !!s && s.scrollWidth <= s.clientWidth + 24; });
    for (let i = 1; i <= 10; i++) { await T("touchMove", r[0], r[1] + dy * i / 10); await p.waitForTimeout(25); } await p.waitForTimeout(200);
    const ancho = await p.evaluate(() => { const e = document.querySelector(".secs>.dragging"); const q = e && e.getBoundingClientRect(); return !q || (q.left >= 0 && q.right <= innerWidth); });
    await T("touchEnd"); await p.waitForTimeout(400); return solo && ancho; }
  ok(await orden("gastos") === "racha,fijos,gastos,cats,mes,inv", "un orden guardado antes sigue valiendo: " + await orden("gastos"));
  ok(await arrastra("#iSec h2", -330), "al mover, solo títulos y sin salirse");
  const o = await orden("gastos"); ok(o.split(",").indexOf("inv") < 4, "Inversión, hacia arriba: " + o);
  ok(await p.evaluate(() => !document.querySelector(".secs.compact,.dragging") && !document.querySelector(".secs").style.paddingBottom), "al soltar, todo vuelve a su tamaño");
  const abiertas = await p.locator(".gcl").count(), o1 = await orden("gastos"); await arrastra("#gCats .gc", 130, 600);
  ok(await orden("gastos") !== o1 && await p.locator(".gcl").count() === abiertas, "también desde dentro de la sección, sin abrir lo que hay debajo: " + await orden("gastos"));
  await p.click("#gCats .gc"); await p.waitForTimeout(200); ok(await p.locator(".gcl").count() === 1, "un toque normal sigue abriendo la categoría");
  await p.click("#mSum h2"); await p.waitForTimeout(100); ok(await p.evaluate(() => mSum.classList.contains("folded")), "y un toque en el título, plegando");
  await tab(p, "analisis"); await p.waitForSelector("#cXray h2", { timeout: 15000 }); const a0 = await orden("analisis"); await arrastra("#cXray h2", -140); ok(await orden("analisis") !== a0, "Análisis: " + await orden("analisis"));
  // las fichas: la última, al principio; tocar una sigue abriéndola
  const fichas = () => p.evaluate(() => [...document.querySelectorAll("#cuads .cuad")].map((x) => x.dataset.q).join()), f0 = (await fichas()).split(","), ul = f0[f0.length - 1], caja = (q) => p.evaluate((q) => { const r = document.querySelector(`#cuads [data-q="${q}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150); const A = await caja(ul), B = await caja(f0[1]); await T("touchStart", A[0], A[1]); await p.waitForTimeout(600); for (let i = 1; i <= 12; i++) { await T("touchMove", A[0] + (B[0] - A[0]) * i / 12, A[1] + (B[1] - A[1]) * i / 12); await p.waitForTimeout(25); } await p.waitForTimeout(150); await T("touchEnd"); await p.waitForTimeout(450);
  const f1 = (await fichas()).split(","); ok(f1.indexOf(ul) <= 1 && f1.length === f0.length && !(await p.evaluate(() => pg.open)), "las fichas de Análisis se mueven: " + f0 + " → " + f1);
  ok(await p.evaluate(() => { const c = document.getElementById("cuads").getBoundingClientRect(), r = [...document.querySelectorAll("#cuads .cuad")].map((x) => x.getBoundingClientRect()), s = r.reduce((a, x) => a + (x.width + 10) * (x.height + 10), 0); return r.every((x) => x.left >= 0 && x.right <= innerWidth) && s > c.width * c.height * .9; }), "y no dejan huecos");
  await p.click(`#cuads [data-q="${ul}"]`); await p.waitForTimeout(400); ok(await p.evaluate(() => pg.open), "tocar una la abre"); await p.click("#pgX"); await p.waitForTimeout(200);
  await tab(p, "ingresos"); await arrastra("#incHist h2", -130); ok(await orden("ingresos") === "incHist,incCard", "Movimientos: " + await orden("ingresos"));
  const antes = [await orden("gastos"), await orden("analisis"), await orden("ingresos"), f1.join()].join("|"); await login(p);
  await tab(p, "analisis"); await p.waitForTimeout(500); ok([await orden("gastos"), await orden("analisis"), await orden("ingresos"), await fichas()].join("|") === antes, "se recuerda al volver a entrar");
  await done(b, [p]);
})();
