// La racha: días seguidos sin pasarse de lo que toca al día (el límite menos los fijos, entre los días del mes; sin límite, la media). Los recibos
// no cuentan, hoy va aparte y lo que aún no se ha traído del banco, tampoco.
const { ok, browser, page, login, reveal, tab, cierra, anio, importa, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), ps = [], T = (p) => async (s) => ((await p.textContent(s)) || "").replace(/\s+/g, " ").trim();
  // enero con un límite de 930: 620 de fijos (alquiler y teléfono), quedan 310 entre 31 días, 10 € al día
  const ene = (d, desc, amt, o) => Object.assign({ id: "e" + d + desc, d: "2027-01-" + String(d).padStart(2, "0"), desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT", cat: "super" }, o || {});
  const datos = () => { const d = anio(); d.gLim = 930; d.gImp = { at: new Date("2027-01-12T10:00:00").getTime(), file: "x.csv", from: "2026-01-01", to: "2027-01-12", n: 9 };
    d.gastos.push(ene(1, "Alquiler Inventado", 600, { t: "TRANSFER", cat: "hogar" }), ene(3, "Mercado Inventado", 25), ene(5, "Telefonía Ejemplo", 20, { cat: "hogar" }), ene(6, "Mercado Inventado", 9), ene(8, "Mercado Inventado", 10), ene(10, "Mercado Inventado", 4));
    d.gastos.sort((a, z) => a.d < z.d ? 1 : -1); return d; };

  await Promise.all([
  (async () => { const p = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-12T20:00:00" }), t = T(p); await login(p); await importa(p, datos()); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  // del 4 al 11 (ocho días): el 5 solo hay un recibo y el 8 se gasta justo el tope
  ok(await t("#rN") === "8 días" && /Hoy te quedan 10 €/.test(await t("#rHoy")), "del 4 al 11, ocho días; el recibo del 5 no cuenta: " + await t("#rN") + ", " + await t("#rHoy"));
  const ult = await p.$$eval("#rCard .rs i", (l) => l.slice(-12).map((x) => x.className)); ok(ult.length === 12 && /no/.test(ult[2]) && /\bq\b/.test(ult[3]) && ult[5] === "si" && /hoy/.test(ult[11]), "cada casilla, su día: " + ult.join(" | "));
  // pasarse hoy no borra la racha hasta mañana
  await p.click("#addBtn"); await p.waitForTimeout(250); await p.fill("#n-amt", "18"); await p.click('#n-cathost [data-c="ocio"]'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450);
  ok(await t("#rN") === "8 días" && /Hoy te has pasado/.test(await t("#rHoy")), "pasarse hoy se dice, pero cuenta mañana: " + await t("#rHoy"));
  await p.click("#rCard .rbt"); await p.waitForTimeout(350); ok(/8 días seguidos/.test(await t("#pgB .big")) && /10 de 11/.test(await t("#pgB .kpis")) && /10,00 €/.test(await t("#pgB .kpis")), "la página: " + await t("#pgB .kpis"));
  await p.click('.rmap [data-d="2027-01-03"]'); await p.waitForTimeout(150); ok(/Domingo 3 de enero ?25,00 €, y el tope era 10 €/.test(await t(".rdia")), "tocar un día dice qué pasó: " + await t(".rdia"));
  await p.click('.rmap [data-d="2026-12-10"]'); await p.waitForTimeout(150); await p.click(".rdia [data-ir]"); await p.waitForTimeout(600); ok(!(await p.evaluate(() => pg.open)) && /Diciembre/.test(await t("#gMonth")) && /10 de diciembre/.test(await t("#mTkt")), "y «Ver el día» lo abre en su mes: " + (await t("#mTkt")).slice(0, 60));
  ok(await p.isHidden("#rCard"), "en un mes pasado no sale: la racha es la de ahora"); await p.click("#gNext"); await p.waitForTimeout(300);
  await p.click("#privBtn"); await p.waitForTimeout(250); ok(!/\d,?\d* €/.test((await t("#rCard")).replace(/•+ €/g, "")), "con los importes ocultos no hay cifras"); ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "cabe a 360 px"); ps.push(p); })(),

  // sin límite: lo que se gasta de media. Y con el extracto atrasado, hasta donde llega
  (async () => { const q = await page(b, { hoy: "2027-01-20T20:00:00" }), d = datos(), t = T(q); d.gLim = 0; await login(q); await importa(q, d); await reveal(q); await tab(q, "gastos"); await q.waitForTimeout(300);
  ok(/Hasta el 12 de enero/.test(await t("#rHoy")) && /9 días/.test(await t("#rN")), "sin límite, contra la media y hasta el día que se conoce: " + await t("#rN") + ", " + await t("#rHoy"));
  await q.click("#rCard .rbt"); await q.waitForTimeout(300); ok(/tu media/.test(await t("#pgB .kpis")), "y lo dice"); await cierra(q); ps.push(q); })(),

  // cuenta nueva, o con dos gastos: no hay racha que enseñar
  (async () => { const r = await page(b, { hoy: "2027-01-20T20:00:00" }); await login(r); await tab(r, "gastos"); ok(await r.isHidden("#rCard"), "sin datos no sale"); ps.push(r); })(),
  ]);
  await done(b, ps);
})();
