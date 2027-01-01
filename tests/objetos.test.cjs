// Caja fuerte, cartera de piel, deslizar los días y el ticket, próximos cobros, y los cuadros de Análisis con sus gráficos y sus páginas. Y que los dibujos salgan de la propia app, sin pedir nada por internet.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, demo, tmp, ymOff, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } }), fuera = [], rotas = [];
  p.on("response", (r) => { if (/\/img\//.test(r.url()) && r.status() !== 200) rotas.push(r.url()); });
  p.on("request", (r) => { if (/\.(webp|png|jpg)/.test(r.url()) && !/localhost/.test(r.url())) fuera.push(r.url()); });
  await p.route("**/api.coingecko.com/**", (r) => /coins\/markets/.test(r.request().url()) ? r.fulfill({ json: [["bitcoin", 50000], ["tether-gold", 2600], ["kinesis-silver", 31], ["euro-coin", 1.08], ["sp500-xstock", 600]].map(([id, v]) => ({ id, current_price: v, price_change_percentage_24h: 1, last_updated: new Date().toISOString() })) }) : r.abort());
  const d = demo(); d.data.gLim = 1200; d.data.gBud = { super: 30, ocio: 60 };
  d.data.banks = [["Revolut", 1500], ["Banco Inventado", 300], ["Hucha viaje", 90], ["Cuenta casa", 40], ["Efectivo", 20], ["Otra", 10]].map(([name, amount], i) => ({ id: "b" + i, name, amount, cur: "EUR" }));
  const f = path.join(tmp, "obj.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(p); await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await p.reload(); await login(p);
  const cierra = async () => { await p.click("#pgX"); await p.waitForTimeout(150); };

  // caja fuerte: cerrada con los importes ocultos; al verlos se abre, y solo enseña lo que hay
  await tab(p, "cartera"); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !caja.classList.contains("ab")), "con los importes ocultos, la caja está cerrada");
  await p.click("#caja"); await p.waitForTimeout(250); ok(await p.locator("#sheet[open] #rv-pw").count() === 1, "tocarla pide la contraseña"); await p.fill("#rv-pw", "prueba1234"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(1300);
  ok(await p.evaluate(() => caja.classList.contains("ab")), "y al verlos se abre");
  const capas = await p.evaluate(() => [...document.querySelectorAll("#caja [data-c]")].filter((x) => getComputedStyle(x).display !== "none" && !x.hidden && getComputedStyle(x).opacity !== "0").map((x) => x.dataset.c));
  ok(capas.includes("fiat") && !capas.includes("silver") && !capas.includes("dep"), "dentro, solo lo que tienes: " + capas);

  // efectivo: una tarjeta por cuenta, y tocarla abre su saldo
  await p.click("#a-fiat .row"); await p.waitForTimeout(500);
  ok(await p.locator("#pg[open] .tj").count() === 6, "Efectivo: una tarjeta por cuenta");
  const tj = await p.evaluate(() => { const r = [...document.querySelectorAll("#pg .tj")].map((x) => x.getBoundingClientRect()); return r.every((q, i) => q.left >= 0 && q.right <= innerWidth && (!i || q.top - r[i - 1].top >= 36)); });
  ok(tj, "se ven todas y se pueden tocar");
  await p.click("#pg .tj", { position: { x: 60, y: 18 } }); await p.waitForTimeout(500); ok(await p.locator("#sheet[open]").count() === 1, "tocar una abre su saldo"); await p.click("#sheet [data-x]"); await p.waitForTimeout(200); await cierra();
  ok(await p.evaluate(() => !pg.open && pgB.textContent === ""), "la página se cierra");

  // mi mes: deslizar los días
  await tab(p, "gastos"); await p.waitForTimeout(300); const hoy = await p.textContent("#mStV");
  const r = await p.locator("#mDesl").boundingBox(); await p.mouse.move(r.x + r.width - 14, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2, r.y + 30, { steps: 6 }); await p.mouse.move(r.x + 4, r.y + 30, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(700);
  ok(await p.getAttribute("#mDesl", "aria-valuenow") === "1" && /1 de/.test(await p.textContent("#mTkt")), "al deslizar al principio, el ticket del día 1");
  ok(await p.textContent("#mStV") !== hoy || new Date().getDate() <= 2, "y la cifra de ese día: " + await p.textContent("#mStK"));
  await p.focus("#mDesl"); await p.keyboard.press("ArrowRight"); ok(await p.getAttribute("#mDesl", "aria-valuenow") === (new Date().getDate() > 1 ? "2" : "1"), "también con las flechas");
  await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(500); await p.click("#mTkt li button"); await p.waitForTimeout(250); ok(await p.locator("#sheet[open] #g-name").count() === 1, "tocar un gasto del ticket abre su ficha"); await p.click("#sheet [data-x]");

  // próximos cobros
  ok(await p.locator("#gHojas .hoja:not(.mas)").count() > 0, "próximos cobros, uno al lado de otro"); await p.locator("#gHojas .hoja:not(.mas)").first().click(); await p.waitForTimeout(250);
  ok(/Próximo cobro/.test(await p.textContent("#sheet")), "tocar una abre su ficha"); await p.click("#sheet [data-x]"); await p.waitForTimeout(150);

  // cuadros de Análisis y sus páginas
  await tab(p, "analisis"); await p.waitForTimeout(300); const qs = await p.evaluate(() => [...document.querySelectorAll("#cuads .cuad")].map((x) => x.dataset.q));
  ok(["meses", "presu", "ahorro", "fijos", "reparto"].every((k) => qs.includes(k)), "los cuadros: " + qs);
  await p.click('[data-q="presu"]'); await p.waitForTimeout(350); ok(/Te has pasado/.test(await p.textContent("#pg")) && await p.locator("#pg .ani").count() === 2, "presupuestos: un anillo por categoría y el que se ha pasado");
  await p.click("#pg [data-i]"); await p.waitForTimeout(250); ok(await p.locator("#sheet[open]").count() === 1, "y se cambian desde ahí"); await p.click("#sheet [data-x]"); await p.waitForTimeout(150); await cierra();
  ok(await p.evaluate(() => [...document.querySelectorAll("#cuads .cuad")].every((x) => { const g = x.querySelector(".im").firstElementChild, r = g && g.getBoundingClientRect(); return r && r.width > 40 && r.height > 8; })), "cada cuadro, con su gráfico");
  await p.click('[data-q="meses"]'); await p.waitForTimeout(600); ok(await p.locator("#pg .tms [data-j]").count() >= 3, "gasto por meses, una barra por mes"); const t1 = await p.textContent("#pg .big"); await p.click('.tms [data-j="3"]'); await p.waitForTimeout(700);
  ok(await p.textContent("#pg .big") !== t1 && await p.locator("#pg .flist li").count() > 0, "tocar un mes enseña en qué se fue"); await cierra();
  await p.click('[data-q="reparto"]'); await p.waitForTimeout(350); ok(await p.evaluate(() => pg.contains(cDist) && cDist.offsetHeight > 100), "Reparto, en grande"); await cierra();
  ok(await p.evaluate(() => document.querySelector('.secs[data-secs="analisis"]').contains(cDist)), "y al cerrar vuelve a su sitio");
  await p.click('[data-q="ahorro"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById("tab-ingresos").hidden), "Ahorro lleva a Movimientos");
  const n = await p.evaluate(() => [incKeep.textContent, incTotal.textContent, incOut.textContent].map((x) => parseFloat(x.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""))));
  ok(Math.abs(n[1] - n[2] - n[0]) <= 1.01 || n[1] < n[2], "te estás quedando = lo que entró menos lo gastado: " + n);

  // importes ocultos: ni una cifra en las páginas ni en los cuadros
  await p.click("#privBtn"); await tab(p, "analisis"); await p.waitForTimeout(300);
  ok(!/\d\s*€/.test(await p.textContent("#cuads")), "importes ocultos en los cuadros"); for (const k of ["meses", "presu", "fijos"]) { await p.click('[data-q="' + k + '"]'); await p.waitForTimeout(300); ok(!/\d\s*€/.test(await p.textContent("#pg")), "y en la página " + k); await cierra(); }
  await tab(p, "cartera"); await p.waitForTimeout(1300); ok(await p.evaluate(() => !caja.classList.contains("ab")), "la caja se cierra");

  ok(!fuera.length && !rotas.length, "los dibujos salen de la app: " + fuera.concat(rotas));
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 360, "nada se sale por los lados");
  await done(b, [p]);
})();
