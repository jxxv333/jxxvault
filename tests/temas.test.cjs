// Temas: el elegido se guarda (también para la pantalla de acceso) y el fondo quieto no se mueve.
const { ok, browser, page, login, settings, tab, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 390, height: 844 } });
  await login(p, { demo: true });
  ok(await p.evaluate(() => document.documentElement.classList.contains("papel") && !document.body.classList.contains("wall")), "Papel por defecto, en claro");
  await settings(p); await p.click("#setv [data-themes]"); await p.waitForTimeout(250);
  ok(await p.locator("#thv .thc").count() === 8, "ocho temas");
  await p.click("#thv .thc[data-k=silk]"); ok(await p.evaluate(() => document.body.classList.contains("wall") && !document.documentElement.classList.contains("papel")), "los demás, en oscuro"); await p.click("#thvX"); await p.click("#setvX"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem("jxxvault.tema"))) === "silk", "el tema se guarda para la pantalla de acceso");
  await p.evaluate(() => lockNow.click()); await p.waitForSelector("#lockBtn");
  ok(await p.evaluate(() => document.querySelector('.lock .aura, #lock .aura') ? document.querySelector('.lock .aura, #lock .aura').dataset.th : document.querySelector(".aura").dataset.th) === "silk", "la pantalla de acceso usa el tema");
  await login(p); await settings(p); await p.click("#setv [data-themes]"); await p.click("#thv .thc[data-k=lines]"); await p.click("#thvX");
  await p.click("#movBtn"); await p.click('#sheet [data-ch=\"2\"]'); await p.click("#setvX"); await p.waitForTimeout(300);
  await tab(p, "cartera");
  const pic = () => p.evaluate(() => { const c = [...document.querySelectorAll('.aura[data-th="lines"] .cv')].find((c) => c.getClientRects().length); return c ? c.toDataURL() : ""; });
  await p.waitForTimeout(600); const a1 = await pic(); await p.waitForTimeout(900); const a2 = await pic();
  ok(a1.length > 1000 && a1 === a2, "con el fondo quieto, Líneas no se mueve");
  await settings(p); await p.click("#movBtn"); await p.click('#sheet [data-ch=\"1\"]'); await p.click("#setvX");
  await p.waitForTimeout(600); const b1 = await pic(); await p.waitForTimeout(900); const b2 = await pic();
  ok(b1 !== b2, "con «Siempre», sí se mueve");
  // una copia de antes de la 41 no cambia el tema de este móvil; una de la 41 trae el suyo
  const fs = require("fs"), path = require("path"), { demo, tmp } = require("./lib.cjs"), cls = () => p.evaluate(() => document.documentElement.className);
  const trae = async (n, f) => { const d = demo(); f(d.data); const x = path.join(tmp, n + ".json"); fs.writeFileSync(x, JSON.stringify(d)); await p.evaluate(() => { document.getElementById("backupMsg").textContent = ""; }); await p.setInputFiles("#importFile", x); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await p.waitForTimeout(200); };
  await settings(p); await p.click("#setv [data-themes]"); await p.click("#thv .thc[data-k=papel]"); await p.click("#thvX"); await p.click("#setvX");
  await trae("vieja", (d) => { d.theme = "lines"; }); ok(/papel/.test(await cls()), "una copia antigua deja el tema que tienes");
  await trae("nueva", (d) => { d.theme = "lines"; d.v41 = true; }); ok(/wall/.test(await cls()), "una de la 41 trae el suyo");
  await done(b, [p]);
})();
