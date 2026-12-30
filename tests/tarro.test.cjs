// Cartera: el tarro de monedas. Se llena hacia la meta (la siguiente cifra redonda o la tuya), con cada activo en su color.
const fs = require("fs"), path = require("path");
const { ok, PW, browser, page, login, reveal, tab, demo, tmp, done } = require("./lib.cjs");
(async () => {
  const d = demo(); d.data.q = { spx: 0, gold: 0, btc: 0, silver: 0, fiat: 0, dep: 1000 }; d.data.pos = []; d.data.met = []; d.data.cost = {}; d.data.banks = [{ id: "b1", name: "Banco inventado", amount: 3000, cur: "EUR" }];
  const f = path.join(tmp, "tarro.json"); fs.writeFileSync(f, JSON.stringify(d));
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await login(p); await tab(p, "cartera"); ok(await p.locator("#jar").isHidden(), "sin nada en la cartera no hay tarro");
  await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await tab(p, "cartera"); await p.waitForTimeout(300);
  ok(await p.locator("#jar").isVisible() && await p.locator("#jarT").isHidden(), "con los importes ocultos, el tarro sin cifras");
  await p.click("#jar"); await p.waitForTimeout(250); ok(await p.locator("#sheet[open] #rv-pw").count() === 1, "y para abrirlo pide la contraseña");
  await p.fill("#rv-pw", PW); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(1600);
  ok(/Llevas 4000/.test(await p.textContent("#sheet .lead")) && /5000/.test(await p.textContent("#sheet .lead")) && /80 %/.test(await p.textContent("#sheet .lead")), "lleva 4000 de 5000: " + await p.textContent("#sheet .lead"));
  const mon = await p.evaluate(() => { const o = {}; document.querySelectorAll(".tarro-g .tarro g[fill]").forEach((g) => { const c = g.getAttribute("fill"); if (/--/.test(c)) o[c] = (o[c] || 0) + 1; }); return o; });
  ok(mon["var(--fiat)"] === 34 && mon["var(--dep)"] === 11, "las monedas, en proporción a lo que tienes: " + JSON.stringify(mon));
  await p.fill("#jr-v", "abc"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(150); ok(await p.locator("#sheet .err:not([hidden])").count() === 1, "una meta que no es un número avisa");
  await p.fill("#jr-v", "8.000"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400);
  ok(/Faltan 4000\s€ para 8000\s€/.test(await p.textContent("#jarT")), "con tu meta: " + await p.textContent("#jarT"));
  await p.click("#jarT"); await p.waitForTimeout(250); ok(await p.inputValue("#jr-v") === "8000,00", "se recuerda"); await p.fill("#jr-v", ""); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400);
  ok(/para 5000\s€/.test(await p.textContent("#jarT")), "vacía, vuelve la cifra redonda");
  // al pasar una cifra redonda, se celebra una sola vez
  await p.click("#a-fiat .row"); await p.waitForTimeout(250); await p.click('#f-fiat .subs button:has-text("Banco inventado")'); await p.waitForTimeout(300);
  const amt = p.locator("#sheet input[inputmode=decimal]").first(); await amt.fill("4500"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400);
  const aviso = await p.textContent("#toast"); ok(/Has llenado el tarro de 5000\s€/.test(aviso), "al llenarlo lo dice: " + aviso);
  if (await p.locator("#sheet[open]").count()) { await p.click("#sheet [data-x]"); await p.waitForTimeout(200); }
  ok(/para 6000\s€/.test(await p.textContent("#jarT")), "y empieza otro");
  // una cifra larga cabe junto al tarro
  const g = await page(b, { viewport: { width: 360, height: 780 } }); d.data.banks[0].amount = 1234567.89; const f2 = path.join(tmp, "tarro2.json"); fs.writeFileSync(f2, JSON.stringify(d));
  await login(g); await g.setInputFiles("#importFile", f2); await g.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await tab(g, "cartera"); await reveal(g); await g.waitForTimeout(400);
  const m = await g.evaluate(() => { const t = total.getBoundingClientRect(), j = jar.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(total); const w = r.getBoundingClientRect(); return { linea: w.height / parseFloat(getComputedStyle(total).lineHeight), libre: Math.round(j.left - w.right), fuera: document.documentElement.scrollWidth }; });
  ok(m.linea < 1.5 && m.libre >= 0 && m.fuera <= 360, "un millón largo, en una línea y sin pisar el tarro: " + JSON.stringify(m));
  await done(b, [p, g]);
})();
