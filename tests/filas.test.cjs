// Secciones en una línea que se abren en su página (Análisis e Inversión), la lista de gastos en la suya y las categorías resumidas.
const { ok, browser, page, login, reveal, tab, pagina, cierra, fila, lista, anio, importa, nativeMock, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 760 }, hoy: "2026-12-20T12:00:00" }), d = anio(); d.gastos = d.gastos.filter((g) => g.d <= "2026-12-20");
  await p.route("**/api.coingecko.com/**", (r) => /coins\/markets/.test(r.request().url()) ? r.fulfill({ json: [["bitcoin", 60000], ["tether-gold", 2600], ["kinesis-silver", 31], ["euro-coin", 1.2], ["sp500-xstock", 600]].map(([id, v]) => ({ id, current_price: v, price_change_percentage_24h: 1, last_updated: new Date().toISOString() })) }) : r.abort());
  "viajes,subs,salud,ocio,transf,trans,efectivo".split(",").forEach((c, i) => d.gastos.push({ id: "c" + i, d: "2026-12-0" + (i + 1), desc: "Sitio " + c, amt: 9 + i, cat: c, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }));
  d.q.btc = 0.05; const foto = (dia, total) => ({ at: new Date(dia + "T12:00:00").getTime(), rate: 1, v: { spx: 0, gold: 0, silver: 0, btc: total / 3, fiat: total * 2 / 3, dep: 0 }, h: {}, spy: 600 });
  d.days = { "2026-06-30": foto("2026-06-30", 6000), "2026-09-30": foto("2026-09-30", 7000), "2026-11-30": foto("2026-11-30", 8000) };
  await p.addInitScript(nativeMock); await login(p, { native: true }); await importa(p, d); await reveal(p); await tab(p, "analisis"); await p.waitForTimeout(900);
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " ").trim(), cabe = () => p.evaluate(() => document.documentElement.scrollWidth <= 360 && document.getElementById("pg").scrollWidth <= 360);
  const filas = await p.$$eval("#tab-analisis .card[data-fila]", (l) => l.filter((x) => x.offsetParent).map((x) => [x.id, x.offsetHeight, x.querySelector(".fv") ? x.querySelector(".fv").textContent : ""]));
  ok(filas.length >= 1 && filas.every((x) => x[1] < 90), "en Análisis, una línea por sección: " + JSON.stringify(filas));
  await fila(p, "cHist"); ok(await pagina(p) === "fila" && await p.isVisible("#cHist .bars, #cHist #histBars, #pg #cHist") && await p.isVisible("#pg #cmpCard") && await cabe(), "«Patrimonio por mes» se abre entero, con «Comparar dos fechas»");
  await p.evaluate(() => __back()); await p.waitForTimeout(300); ok(await pagina(p) === "" && await p.evaluate(() => !!document.querySelector("#tab-analisis .secs>#cHist")), "«atrás» la cierra y vuelve a su sitio");
  await fila(p, "cHist"); await p.evaluate(() => document.querySelector('.tabbar button[data-tab="gastos"]').click()); await p.waitForTimeout(400); ok(await pagina(p) === "" && await p.isVisible("#tab-gastos"), "cambiar de pestaña también la cierra");
  // Mi mes: Inversión en una línea
  ok(await p.evaluate(() => iSec.offsetHeight < 110) && await p.isHidden("#iBody"), "Inversión, en una línea: " + await t("#iSec .card-h"));
  await fila(p, "iSec"); await p.click("#pgA"); await p.waitForTimeout(350); ok(await p.isVisible("#fl-v"), "su «+» apunta una inversión");
  await p.fill("#fl-v", "120"); await p.click('#sheet [data-fc="etf"]'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450); ok(await pagina(p) === "fila" && /120 €/.test(await t("#pg")) || /120 €/.test(await t("#iSub")), "y se ve sin salir de la página");
  await cierra(p); ok(/Este mes has metido 120 €/.test(await t("#iSub")), "la fila lo dice: " + await t("#iSub"));
  // categorías: las seis primeras, en una línea cada una
  const n = await p.locator("#gCats .gc[data-c]").count(); ok(n === 6 && /Ver las \d+/.test(await t("#gCats [data-todas]")), "las 6 que más pesan y «" + await t("#gCats [data-todas]") + "»");
  await p.click("#gCats [data-todas]"); await p.waitForTimeout(200); ok(await p.locator("#gCats .gc[data-c]").count() >= 9, "al pedirlo, todas");
  await p.locator("#gCats .gc", { hasText: "Supermercado" }).click(); await p.waitForTimeout(250); ok(/3 gastos/.test(await t("#gCats")) && await p.locator(".gcl li").count() >= 3, "tocar una enseña sus gastos debajo");
  // la lista de gastos, en su página
  await lista(p); ok(await pagina(p) === "lista" && /diciembre/i.test(await t("#pg")) && await cabe(), "la lista, en su página");
  await p.click("#gLPrev"); await p.waitForTimeout(250); ok(/noviembre/i.test(await t("#pg")) && /Tienda K/.test(await t("#gList")), "con sus meses");
  await p.fill("#gQ", "mercadona"); await p.waitForTimeout(350); ok(await p.locator("#gList .grow").count() >= 40, "y el buscador, en todos los meses"); await cierra(p);
  ok(await p.inputValue("#gQ") === "" && await p.evaluate(() => /noviembre/i.test(document.querySelector("#tab-gastos .mpill").textContent)), "al cerrarla se queda en ese mes y sin búsqueda");
  // «Gasto por meses» enseña el mes que se toca y deja ver tu año
  await tab(p, "analisis"); await p.click('#cuads [data-q="meses"]'); await p.waitForTimeout(400); await p.click('.tms [data-j="3"]'); await p.waitForTimeout(150); ok(/octubre/i.test(await t("#pg .hl")), "tocar un mes lo enseña: " + await t("#pg .hl"));
  await p.click("#pg [data-ano]"); await p.waitForTimeout(400); ok(await p.evaluate(() => story.open), "y desde ahí, tu año"); await p.click("#stX");
  await done(b, [p]);
})();
