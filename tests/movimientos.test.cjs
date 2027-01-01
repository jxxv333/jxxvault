// Movimientos: lo ingresado, lo gastado y lo que falta por pagar; el mes en calendario o en lista por días, y los ingresos debajo.
const { ok, browser, page, login, reveal, tab, cierra, anio, importa, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-09T12:00:00" }), d = anio(), t = async (s) => ((await p.textContent(s)) || "").replace(/\s+/g, " ").trim();
  const ene = (n, desc, amt, o) => d.gastos.push(Object.assign({ id: "e" + n + desc, d: "2027-01-" + String(n).padStart(2, "0"), desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o || {}));
  for (let m = 9; m <= 12; m++) d.gastos.push({ id: "g" + m, d: "2026-" + String(m).padStart(2, "0") + "-22", desc: "Gimnasio Ejemplo", amt: 30, k: "out", ccy: "EUR", t: "CARD_PAYMENT", cat: "salud" });
  ene(1, "Alquiler Inventado", 600, { t: "TRANSFER", cat: "hogar" }); ene(5, "Telefonía Ejemplo", 20, { cat: "hogar" }); ene(7, "Mercadona", 52); ene(7, "Cafetería Luna", 3.5); ene(9, "Mercadona", 24.5);
  d.gastos.sort((a, z) => a.d < z.d ? 1 : -1); d.income.push({ id: "i1", month: "2027-01", d: "2027-01-07", concept: "Nómina", amount: 1800, cur: "EUR" });
  d.gImp = { at: new Date("2027-01-09T10:00:00").getTime(), file: "x.csv", from: "2026-01-01", to: "2027-01-09", n: 9 };
  await login(p); await importa(p, d); await reveal(p); await tab(p, "ingresos"); await p.waitForTimeout(300);
  ok(await t('[data-tab="ingresos"]') === "Movimientos" && /1100,00 €/.test(await t("#incKeep")), "la pestaña, y lo que te estás quedando: " + await t("#incKeep"));
  ok(/^Ingresado ?1800 €/.test(await t("#mvIn")) && /^Gastado ?700 € ?5 gastos/.test(await t("#mvOut")) && /^Por pagar ?30 € ?1 cobro/.test(await t("#mvPay")), "ingresado, gastado y por pagar: " + [await t("#mvIn"), await t("#mvOut"), await t("#mvPay")].join(" | "));
  ok(/^Hoy/.test(await t(".cal-day")) && /Mercadona/.test(await t(".cal-day")), "el calendario se abre por hoy: " + await t(".cal-day"));
  await p.click('.cd[data-d="7"]'); await p.waitForTimeout(150); ok(/Mercadona ?52,00 €.*Cafetería Luna ?3,50 €.*Nómina ?\+1800,00 €/.test(await t(".cal-day")), "un día con gastos e ingresos: " + await t(".cal-day"));
  // las tres cifras llevan a lo suyo
  await p.click("#mvPay"); await p.waitForTimeout(350); ok(await p.evaluate(() => pg.open && pg.dataset.k === "fijos") && /Gimnasio Ejemplo/.test(await t("#pgB")), "«Por pagar» abre los recurrentes"); await cierra(p);
  await p.click("#mvOut"); await p.waitForTimeout(350); ok(await p.evaluate(() => pg.open) && await p.locator("#gList .grow").count() === 5, "«Gastado», la lista de gastos"); await cierra(p); ok(await p.isVisible("#tab-ingresos"), "sin salir de la pestaña");
  await p.click("#mvQ"); await p.waitForTimeout(350); await p.fill("#gQ", "gimnasio"); await p.waitForTimeout(350); ok(await p.locator("#gList .grow").count() === 4, "la lupa busca en todos los meses"); await cierra(p);
  // la lista
  await p.click('#mvSeg [data-v="lista"]'); await p.waitForTimeout(200); const dias = await p.$$eval("#mvBody .ld", (l) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
  ok(dias.length === 4 && /^Hoy.*[−-]24,50 €/.test(dias[0]) && /\+1744,50 €/.test(dias[1]), "por días, con lo que suma cada uno: " + dias.join(" | ")); ok(await p.locator("#mvBody .mov li").count() === 6, "los gastos y los ingresos juntos");
  await p.click('#mvBody .mov li:has-text("Nómina") button'); await p.waitForTimeout(250); ok(await p.locator("#sheet[open] #s-amt").count() === 1, "tocar uno abre su ficha"); await p.click("#sheet [data-x]"); await p.waitForTimeout(150);
  // otro mes, y el que viene
  await p.click("#incPrev"); await p.waitForTimeout(250); ok(/Diciembre/.test(await t("#incMonth")) && /Gimnasio Ejemplo/.test(await t("#mvBody")) && !/Por pagar/.test(await t("#mvPayK")), "en diciembre, la tercera cifra son los fijos: " + await t("#mvPay"));
  await p.click('#mvSeg [data-v="cal"]'); await p.waitForTimeout(150); await p.click('.hj [data-mv="1"]'); await p.waitForTimeout(250); ok(/Enero 2027/.test(await t(".hj-h h2")) && /Enero/.test(await t("#incMonth")), "las flechas del calendario mueven la pestaña entera");
  await p.click('.hj [data-mv="1"]'); await p.waitForTimeout(250); ok(/Febrero 2027/.test(await t(".hj-h h2")) && /\bpv\b/.test(await p.getAttribute('.cd[data-d="22"]', "class")) && /650 €/.test(await t("#mvPay")), "el mes que viene, lo que se espera: " + await t("#mvPay"));
  ok(await p.evaluate(() => [...document.querySelectorAll(".mk3 button,.hj .cd,#mvSeg button")].every((x) => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height >= 34)) && await p.evaluate(() => document.documentElement.scrollWidth) === 360, "todo cabe a 360 px y se puede tocar");
  await done(b, [p]);
})();
