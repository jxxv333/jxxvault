// Que no se pierda nada: importar una copia se puede deshacer y no borra fotos, avisa si no puede guardar, y sin conexión
// las acciones siguen contando con su último precio. Además: textos raros en los datos no se ejecutan como código.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, lista, cierra, settings, jpeg, demo, demoFile, nativeMock, tmp, PW, BASE, done } = require("./lib.cjs");
const importada = (p, re) => p.waitForFunction((r) => new RegExp(r).test(document.getElementById("backupMsg").textContent), re || "importada", { timeout: 20000 });
(async () => {
  const b = await browser(), a = await page(b);
  await login(a, { demo: true });
  ok(await a.getAttribute("#privBtn", "aria-pressed") === "true", "importar una copia no destapa los importes");
  await reveal(a); await tab(a, "gastos"); await lista(a);
  await a.locator("#gList .grow").first().click(); await a.waitForTimeout(200);
  await a.setInputFiles("#g-tks input[data-in=gal]", await jpeg(a));
  await a.waitForFunction(() => document.querySelectorAll("#g-tks .tk[data-i]").length === 1, null, { timeout: 15000 });
  await a.click("#sheet button[type=submit]"); await a.waitForTimeout(400);
  ok(await a.locator("#gList .tki").count() === 1, "un gasto con su foto");
  // otra copia (sin fotos y con un solo gasto) y vuelta atrás
  const otra = demo(); otra.data.gastos = otra.data.gastos.slice(-6, -5); const f = path.join(tmp, "otra.json"); fs.writeFileSync(f, JSON.stringify(otra));
  await a.setInputFiles("#importFile", f); await importada(a, "importada: 1 gasto");
  await settings(a); ok(await a.isVisible("#undoImp"), "sale «Deshacer importación»");
  await a.click("#undoImp"); await importada(a, "Han vuelto"); await a.click("#setvX"); await tab(a, "gastos"); await lista(a);
  ok(await a.locator("#gList .tki").count() === 1, "al deshacer vuelve todo, también la foto");
  await a.locator("#gList .grow:has(.tki)").first().click();
  await a.waitForFunction(() => { const i = document.querySelector("#g-tks .tk img"); return i && i.naturalWidth > 0; }, null, { timeout: 8000 });
  ok(true, "la foto se abre"); await a.click("#sheet [data-x]"); await a.waitForTimeout(250); await cierra(a);
  // almacenamiento lleno
  await a.evaluate(() => { const o = Storage.prototype.setItem; window.__o = o; Storage.prototype.setItem = function (k, v) { if (k === "micartera.enc.v1") throw new DOMException("lleno", "QuotaExceededError"); return o.call(this, k, v); }; });
  await a.click("#privBtn"); await a.waitForTimeout(500);
  ok(/No se ha podido guardar/.test(await a.textContent("#toast")) && await a.isVisible("#toast"), "si no se puede guardar, lo dice");
  await a.evaluate(() => { Storage.prototype.setItem = window.__o; });

  // sin conexión: el último precio de las acciones
  const n = await page(b); await n.addInitScript(nativeMock);
  await n.addInitScript(() => { const o = window.__native; window.__red = localStorage.getItem("__red") !== "no";
    window.__native = async (p, m, x) => { if (p === "CapacitorHttp") { if (!window.__red) throw new Error("sin red");
      if (/fc\.yahoo/.test(x.url)) return { status: 200, headers: { "set-cookie": "A3=abc; path=/" }, data: "" };
      if (/getcrumb/.test(x.url)) return { status: 200, headers: {}, data: "crumb1" };
      if (/v7\/finance\/quote/.test(x.url)) return { status: 200, headers: {}, data: { quoteResponse: { result: [{ symbol: "AAPL", regularMarketPrice: 200, regularMarketChangePercent: 1, regularMarketTime: Math.floor(Date.now() / 1000), currency: "USD" }] } } }; } return o(p, m, x); }; });
  await n.route(/api\.coingecko\.com/, (r) => r.fulfill({ json: /coins\/markets/.test(r.request().url()) ? [["bitcoin", 98000], ["tether-gold", 3900], ["kinesis-silver", 46], ["euro-coin", 1.16], ["sp500-xstock", 690]].map(([id, x]) => ({ id, current_price: x, price_change_percentage_24h: 1 })) : {} }));
  const d = demo(); d.data.pos = d.data.pos.filter((p) => p.sym === "AAPL"); const g = path.join(tmp, "aapl.json"); fs.writeFileSync(g, JSON.stringify(d));
  const fila = () => n.evaluate(() => [...document.querySelectorAll('#assets>li')].filter((l) => /Acciones/.test(l.textContent))[0].textContent);
  await login(n, { native: true }); await n.setInputFiles("#importFile", g); await importada(n); await n.waitForTimeout(1200);
  await reveal(n); await tab(n, "cartera"); const con = await fila();
  await n.evaluate(() => localStorage.setItem("__red", "no")); await n.reload(); await n.waitForTimeout(300);
  await n.fill("#usr", "prueba"); await n.fill("#pw1", PW); await n.click("#lockBtn"); await n.waitForSelector("#lock", { state: "hidden" }); await n.waitForTimeout(1200);
  await reveal(n); await tab(n, "cartera"); const sin = await fila();
  const val = (t) => (t.match(/\d[\d.]*,\d\d\s*€/) || [""])[0];
  if (!val(con)) console.log(con, '|', sin);
  ok(val(con) && val(con) === val(sin), `sin conexión, las acciones siguen contando (${val(con)} · ${val(sin)})`);

  // textos con HTML dentro
  const x = await page(b), mal = '<img src=x onerror="window.__xss=1">', h = demo();
  h.data.gastos.forEach((e, i) => { if (i % 3 === 0) { e.desc = mal + i; e.nt = mal; e.n = mal; } }); h.data.banks[0].name = mal; h.data.income[3].concept = mal; h.data.pos[0].name = mal;
  h.data.gCats = [{ id: "otra", n: mal, c: "#fff" }]; h.data.flows = [{ id: "f1", d: h.data.gastos[40].d, c: "etf", v: 10, n: mal, src: "manual" }];
  const hf = path.join(tmp, "html.json"); fs.writeFileSync(hf, JSON.stringify(h));
  await login(x); await x.setInputFiles("#importFile", hf); await importada(x); await reveal(x);
  for (const t of ["gastos", "cartera", "analisis", "ingresos"]) await tab(x, t);
  await tab(x, "gastos"); await lista(x); await x.locator("#gList .grow").nth(1).click(); await x.waitForTimeout(300); await x.click("#sheet [data-x]"); await x.waitForTimeout(200); await cierra(x);
  await x.click("#gPrev"); await x.waitForTimeout(300); await x.click("#storyBtn"); await x.waitForTimeout(300);
  for (let i = 0; i < 4; i++) { await x.locator("#story").click({ position: { x: 330, y: 500 } }).catch(() => {}); await x.waitForTimeout(150); }
  ok(!(await x.evaluate(() => window.__xss)) && !(await x.locator('img[src="x"]').count()), "un texto con HTML se enseña como texto");
  // y la app no puede mandar nada a otro sitio
  ok(await x.evaluate(() => fetch("https://example.com/").then(() => false, () => true)) && await x.evaluate(() => new Promise((r) => { document.addEventListener("securitypolicyviolation", () => r(true)); fetch("https://example.com/").catch(() => {}); setTimeout(() => r(false), 1500); })), "no puede conectar con un sitio que no sea de precios");
  await done(b, [a, n, x]);
})();
