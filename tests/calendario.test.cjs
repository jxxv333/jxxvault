// Mi mes: el calendario (logo o icono de cada día, cuántos hay, lo que entra y lo que falta por cobrar), y las suscripciones y
// gastos fijos (al mes, al año, subidas de precio, quitar uno y poner otro). El día se fija en el 15 para que haya días por venir.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, demo, tmp, ymOff, done } = require("./lib.cjs");
(async () => {
  const hoy = new Date(), k = new Date(hoy.getFullYear(), hoy.getMonth(), 15, 12).getTime() - hoy.getTime();
  const quince = (p) => p.addInitScript(`(()=>{const O=Date;Date=class extends O{constructor(...a){a.length?super(...a):super(O.now()+${k})}static now(){return O.now()+${k}}}})()`);
  const d = demo(), G = []; let n = 0;
  const add = (m, dia, desc, amt, o) => G.push(Object.assign({ id: "c" + n++, d: ymOff(m) + "-" + String(dia).padStart(2, "0"), desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o));
  for (let m = -3; m <= 0; m++) { add(m, 4, "Netflix", m === 0 ? 14.99 : 12.99); if (m < 0) { add(m, 20, "Spotify", 10.99); add(m, 27, "Transfer to Casera Inventada", 500, { t: "TRANSFER", cat: "hogar" }); } }
  add(-1, 18, "OpenAI ChatGPT", 23); add(-2, 18, "OpenAI ChatGPT", 23);          // dos meses bastan en una suscripción conocida
  add(-1, 9, "Amazon", 4.99); add(0, 9, "Amazon", 4.99); add(0, 9, "Amazon", 61); add(0, 9, "Mercado Inventado", 20); add(0, 3, "Transfer to Claude Inventado", 12, { t: "TRANSFER", cat: "rest" });
  add(0, 6, "Zara", -30, { k: "ref", t: "CARD_REFUND" });
  d.data.gastos = G; d.data.income = [{ id: "i1", month: ymOff(0), d: ymOff(0) + "-02", concept: "Nómina inventada", amount: 1500, cur: "EUR" }]; d.data.gRules = {}; d.data.gInvR = {};
  const f = path.join(tmp, "cal.json"); fs.writeFileSync(f, JSON.stringify(d));
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } }); await quince(p);
  const pide = []; p.on("request", (r) => { if (!/localhost|^data:|^blob:/.test(r.url())) pide.push(r.url()); });
  await login(p); await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const cell = (x) => p.evaluate((x) => { const e = document.querySelector('.cd[data-d="' + x + '"]'), u = e.querySelector("use"); return { ic: u && u.getAttribute("href"), t: e.querySelector(":scope>b").textContent, mas: (e.querySelector("small") || {}).textContent || "", c: e.className, off: e.disabled }; }, x);
  ok(await p.isVisible("#tab-gastos .cal") && await p.locator(".cal").count() === 1 && /Próximos cobros/.test(await p.textContent("#gCal")), "Mi mes lleva el calendario, y debajo los próximos cobros");
  let c = await cell(4); ok(c.ic === "#m-netflix" && c.t === "15", "el logo del comercio y el importe: " + JSON.stringify(c));
  c = await cell(9); ok(c.ic === "#m-amazon" && c.t === "86" && c.mas === "+2", "con varios, el mayor y cuántos más: " + JSON.stringify(c));
  c = await cell(3); ok(/^#gi-/.test(c.ic), "una persona no lleva logo aunque se llame como una marca");
  c = await cell(2); ok(c.ic === "#gi-cash" && /^\+1\.?500$/.test(c.t), "un día en el que solo entra dinero: " + c.t);
  c = await cell(6); ok(c.t === "+30", "una devolución, en positivo");
  c = await cell(20); ok(c.ic === "#m-spotify" && /\bpv\b/.test(c.c) && !c.off, "lo que se suele cobrar, en los días que vienen");
  c = await cell(18); ok(c.ic === "#m-openai", "una suscripción conocida cuenta con dos meses");
  ok((await cell(22)).off, "un día por venir sin nada no se toca");
  await tab(p, "ingresos"); await p.waitForTimeout(200); ok(/^Por pagar534 €3 cobros$/.test((await p.textContent("#mvPay")).replace(/\s+/g, " ").trim()), "por pagar: " + await p.textContent("#mvPay")); await tab(p, "gastos"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => [...document.querySelectorAll('use[href^="#m-"]')].every((u) => document.querySelector(u.getAttribute("href")))), "cada logo está dentro de la app");
  ok(!pide.some((u) => /netflix|spotify|amazon|zara|openai/i.test(u)), "no se pide nada de los comercios por internet");
  await p.click('.cd[data-d="20"]'); await p.waitForTimeout(150);
  ok(/Spotify previsto/.test(await p.textContent(".cal-day")), "al tocarlo, lo previsto");
  await p.click(".cal-day li button"); await p.waitForTimeout(250);
  ok(/131,88/.test(await p.textContent("#sheet")) && /En 5 días/.test(await p.textContent("#sheet")), "su ficha: lo que cuesta al año y cuándo vuelve");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(150);
  await p.click('.cd[data-d="2"]'); await p.click(".cal-day li button"); await p.waitForTimeout(250);
  ok(await p.locator("#sheet[open] #s-amt").count() === 1, "un ingreso abre su ficha"); await p.click("#sheet [data-x]"); await p.waitForTimeout(150);
  // suscripciones y fijos
  await p.click('.cd[data-d="2"]'); await p.waitForTimeout(150); ok(await p.locator("#gCal .cal-day li").count() === 4 && /^OpenAI ChatGPT en 3 días/.test(await p.textContent("#gCal .cal-day li")) && await p.isVisible("#gCal [data-rec]"), "sin un día elegido, los próximos cobros, y el primero el que toca antes: " + await p.textContent("#gCal .cal-day li"));
  await p.click("#gFixVer"); await p.waitForTimeout(350);
  let t = await p.textContent("#pg");
  ok(/Al mes\s*549\s€/.test(t) && /Falta por cobrar\s*534\s€/.test(t) && /Suscripciones/.test(t) && /Otros fijos/.test(t) && /Antes, 12,99/.test(t), "suscripciones y fijos, con la subida de precio");
  ok(!/Amazon/.test(t), "las compras de Amazon no son un fijo");
  await p.click('#gFix li:has-text("Netflix") button'); await p.waitForTimeout(250);
  ok(/Ha subido/.test(await p.textContent("#sheet")) && await p.locator(".fijo-l li").count() === 4, "la ficha dice cuánto ha subido y lo cobrado");
  await p.click("#fx-no"); await p.waitForTimeout(250);
  ok(!/Netflix/.test(await p.textContent("#gFix")), "«No es un gasto fijo» lo quita");
  await p.click("#toast button"); await p.waitForTimeout(250);
  ok(/Netflix/.test(await p.textContent("#gFix")), "y se puede deshacer"); await p.click("#pgX"); await p.waitForTimeout(150);
  // Amazon Prime: solo el movimiento de ese importe
  await p.click('.cd[data-d="9"]'); await p.click('.cal-day li button:has-text("4,99")'); await p.waitForTimeout(250); await p.click("#g-fix"); await p.waitForTimeout(250); await p.click("#gFixVer"); await p.waitForTimeout(250);
  t = await p.textContent('#gFix li:has-text("Amazon")'); ok(/4,99/.test(t), "«Se cobra todos los meses», con su importe y no con el de las demás compras: " + t);
  await p.click("#pgX"); await p.waitForTimeout(150);
  // las flechas del calendario no mueven Mi mes, y llegan hasta el mes que viene
  const mes = await p.textContent(".hj-h h2"), arriba = await p.textContent("#gMonth"); await p.click('.hj [data-mv="1"]'); await p.waitForTimeout(150);
  ok(await p.textContent(".hj-h h2") !== mes && await p.textContent("#gMonth") === arriba && /\bpv\b/.test(await p.getAttribute('.cd[data-d="20"]', "class")) && await p.isDisabled('.hj [data-mv="1"]') && /^Cobros de/.test(await p.textContent(".cal-dh")), "el mes que viene, lo que se espera: " + await p.textContent(".cal-dh"));
  await p.click('.hj [data-mv="-1"]'); await p.click('.hj [data-mv="-1"]'); await p.waitForTimeout(150); ok(/Netflix el 4/.test(await p.textContent(".cal-day")), "el pasado, lo que se cobró: " + await p.textContent(".cal-day")); await p.click('.hj [data-mv="1"]'); await p.waitForTimeout(150);
  // con los importes ocultos no hay cifras
  await p.click("#privBtn"); await p.waitForTimeout(250);
  ok(await p.evaluate(() => [...document.querySelectorAll(".cd>b")].every((x) => !x.textContent)), "importes ocultos: el calendario no enseña cifras");
  const over = await p.evaluate(() => document.documentElement.scrollWidth); ok(over <= 360, "nada se sale por los lados");
  // a final de mes, con todo cobrado, lo primero del mes que viene
  const u = await page(b, { viewport: { width: 360, height: 780 } }), fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0, 12), k2 = fin.getTime() - hoy.getTime();
  await u.addInitScript(`(()=>{const O=Date;Date=class extends O{constructor(...a){a.length?super(...a):super(O.now()+${k2})}static now(){return O.now()+${k2}}}})()`);
  d.data.gastos = []; for (let m = -3; m <= 0; m++) d.data.gastos.push({ id: "z" + m, d: ymOff(m) + "-02", desc: "Netflix", amt: 12.99, k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
  const f3 = path.join(tmp, "cal3.json"); fs.writeFileSync(f3, JSON.stringify(d));
  await login(u); await u.setInputFiles("#importFile", f3); await u.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await tab(u, "gastos"); await reveal(u); await u.waitForTimeout(300);
  await u.click("#gFixVer"); await u.waitForTimeout(300);
  const uf = await u.textContent("#pgB"); ok(/Próximo cobro, en 2 días/.test(uf) && /cobrado el 2/.test(uf), "a final de mes, el próximo cobro: " + uf.slice(0, 60));
  await done(b, [p, u]);
})();
