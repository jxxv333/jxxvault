// Inversión: lo metido y lo sacado van por separado (bitcoin desde la cuenta), los metales cuentan con su día y su precio,
// el pago de una moneda deja de ser gasto, y las tres vistas (Total, año y mes). Datos inventados.
const { ok, browser, page, login, reveal, tab, lista, cierra, fila, demo, tmp, ymOff, day, done } = require("./lib.cjs");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } }), now = Date.now();
  const coin = (id, price) => ({ id, current_price: price, price_change_percentage_24h: 1, sparkline_in_7d: { price: [1, 2, 3, 4].map((x) => price * (1 + x / 100)) }, last_updated: new Date(now).toISOString() });
  await p.route("**/api.coingecko.com/**", (r) => { const u = r.request().url();
    if (/coins\/markets/.test(u)) return r.fulfill({ json: [coin("bitcoin", 50000), coin("tether-gold", 2550), coin("kinesis-silver", 31), coin("euro-coin", 1.25), coin("sp500-xstock", 600)] });
    if (/exchange_rates/.test(u)) return r.fulfill({ json: { rates: { usd: { value: 50000 }, xau: { value: 20 }, xag: { value: 50000 / 30 } } } });
    return r.fulfill({ json: { prices: [[now - 864e5, 1], [now, 2]] } }); });
  // este mes: 2,43 € de redondeos (demo), 90 € sacados de bitcoin y una moneda pagada con la cuenta; hace dos meses, 200 € a un ETF
  const d = demo(), hoy = new Date().getDate(), D = day(ymOff(0), Math.max(1, hoy - 1));
  d.data.gastos.push({ id: "v1", d: D, desc: "Transfer from Revolut Digital Assets Europe Ltd", amt: 60, k: "in", ccy: "EUR", t: "TRANSFER" }, { id: "v2", d: D, desc: "Transfer from Revolut Digital Assets Europe Ltd", amt: 30, k: "in", ccy: "EUR", t: "TRANSFER" },
    { id: "c1", d: D, desc: "Numismatica Inventada", amt: 512.5, k: "out", ccy: "EUR", t: "CARD_PAYMENT" });
  d.data.flows = [{ id: "f1", d: day(ymOff(-2), 5), c: "etf", v: 200, n: "Aportación", src: "manual" },
    { id: "f2", d: D, c: "btc", v: -91, n: "0,001 BTC de bitcoin", src: "cartera" }];   // lo que se contestó en Cartera: es lo mismo que ya está en la cuenta, pero en dos veces
  d.data.flows.push({ id: "f3", d: D, c: "btc", v: -60, n: "0,0008 BTC de bitcoin", src: "cartera" });
  const f = path.join(tmp, "inv.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(p); await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(400);
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " "), ver = async (v) => { await p.click(`#iSeg [data-v="${v}"]`); await p.waitForTimeout(200); };
  const cabe = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll("#iSec *,#mSum *,#pg *")].some((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }));
  // en Mi mes es una fila que se abre: lo que vale y lo metido este mes
  ok(/Este mes has metido 2 €/.test(await t("#iSub")) && !(await p.isVisible("#iBody")) && await cabe(), "la fila dice cuánto y lo del mes: " + await t("#iSec .card-h") + " | " + await t("#iSub"));
  await fila(p, "iSec"); const big = () => t("#pgCab .big");
  // Total: lo que vale todo, con el oro dentro
  ok(await p.getAttribute('#iSeg [data-v="todo"]', "aria-pressed") === "true" && /Oro/.test(await t("#iBody")) && /Bitcoin/.test(await t("#iBody")), "Total enseña lo que tienes, metales incluidos: " + await t("#iBody"));
  ok(/Acciones\s*—\s*Sin precio ahora/.test(await t('#iBody [data-iv="stock"]')), "sin precio no dice que falte lo que pagaste");
  ok(await cabe(), "Total cabe en 360 px");
  await p.click('#iBody [data-iv="gold"]'); await p.waitForTimeout(500); ok(await p.isVisible("#pg #f-gold") && /Oro/.test(await t("#pgT")), "tocar el oro lo abre en su página"); await tab(p, "gastos");
  // el mes: lo metido no se mezcla con lo sacado
  await p.click('#mSum [data-go="iSec"].iv'); await p.waitForTimeout(500);
  ok(await p.getAttribute('#iSeg [data-v="mes"]', "aria-pressed") === "true", "«Invertido» lleva al detalle del mes");
  const sac = await t('#mSum .en[data-go="iSec"]'); ok(/Sacado de inversión/.test(sac) && !/−|-/.test(sac), "«Tu mes» enseña lo sacado como dinero que entra: " + sac);
  ok(/Invertido.*%2 €/.test(await t("#mSum .mt.iv")), "y lo invertido no sale en negativo: " + await t("#mSum .mt.iv"));
  const btc = p.locator('#iBody [data-iv="btc"]');
  ok(/sacado 90 €/.test((await btc.textContent()).replace(/\s+/g, " ")), "bitcoin: " + await btc.textContent());
  await btc.click(); await p.waitForTimeout(200); const l = await p.evaluate(() => [...document.querySelectorAll("#iBody [data-fi]")].map((x) => x.innerText.replace(/\s+/g, " ")));
  ok(!l.some((x) => /0,0008|0,001 BTC/.test(x)), "lo contestado en Cartera que ya está en la cuenta no cuenta dos veces: " + l.join(" | "));
  await p.locator("#iBody [data-fi]", { hasText: "De vuelta en tu cuenta" }).click(); await p.waitForTimeout(250);
  const h = await t("#sheet"); ok(/Sacado de bitcoin/.test(h) && /Has sacado 90,00 € en 2 movimientos/.test(h) && !/−|-\d/.test(h), "la ficha de lo sacado, clara: " + h); await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  await p.locator("#iBody [data-fi]", { hasText: "Redondeos" }).click(); await p.waitForTimeout(250); ok(/Has metido 2,43 € en 4 movimientos/.test(await t("#sheet")), "y la de lo metido: " + await t("#sheet .lead")); await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  ok(await cabe(), "el mes cabe en 360 px");
  // una moneda desde «Inversión»: entra en Cartera, cuenta en su día y su pago deja de ser gasto
  await lista(p); const gasto0 = await t("#gTotal"); ok(/Numismatica/.test(await t("#gList")), "antes, el pago de la moneda es un gasto"); await fila(p, "iSec");
  await p.click("#pgA"); await p.waitForSelector("#fl-v"); await p.fill("#fl-v", "512,50"); await p.click('#sheet [data-fc="gold"]'); await p.click("#fl-met"); await p.waitForSelector("#m-coins button");
  await p.locator("#m-coins button", { hasText: "Krugerrand" }).click(); await p.locator("#m-sizes button", { hasText: "1/4 oz" }).click(); await p.uncheck("#m-l").catch(() => {});
  ok(await p.inputValue("#m-c") === "512,50", "lleva el importe"); await p.fill("#m-d", D); await p.waitForTimeout(150);
  ok(await p.isVisible("#m-pw") && await p.isChecked("#m-pg") && /Numismatica Inventada/.test(await t("#m-pw")), "reconoce el pago: " + await t("#m-pw"));
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(500); await tab(p, "gastos"); await lista(p);
  ok(!/Numismatica/.test(await t("#gList")) && await p.locator("#gList .grow").count() > 0 && await t("#gTotal") !== gasto0, "el pago ya no es gasto"); await fila(p, "iSec");
  ok(/Oro\s*513 €\s*1 movimiento/.test(await t('#iBody [data-iv="gold"]')) && /515 €/.test(await big()), "y la moneda cuenta una sola vez: " + await t('#iBody [data-iv="gold"]') + ", " + await big());
  // objetivo al mes
  await p.click("#iGoal"); await p.fill("#ig-v", "600"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  ok(/515 € de 600 €\s*Faltan 85 €/.test(await t("#iBody .igoal")), "objetivo: " + await t("#iBody .igoal"));
  // el año, mes a mes
  await ver("ano"); const y = ymOff(0).slice(0, 4), dos = ymOff(-2).slice(0, 4) === y;
  ok(await p.locator(".iyear button").count() === 12 && new RegExp(dos ? "715 €" : "515 €").test(await big()) && /Sacado/.test(await t("#iBody")), "el año suma lo metido: " + await big() + ", " + await t("#pgCab .chg")); ok(await cabe(), "el año cabe en 360 px");
  if (dos) { await p.click(`.iyear [data-ym="${ymOff(-2)}"]`); await p.waitForTimeout(300); ok(/ETFs/.test(await t("#iBody")) && /200 €/.test(await big()), "tocar un mes lo abre: " + await big()); await cierra(p); await p.click("#gNext"); await p.click("#gNext"); await p.waitForTimeout(200); await fila(p, "iSec"); }
  // venderla: la compra se queda en su mes y la venta cuenta como sacado
  await ver("mes"); await p.click('#iBody [data-iv="gold"]'); await p.waitForTimeout(150); await p.click("#iBody [data-fi]"); await p.waitForSelector("#m-c"); await p.click("#sheet [data-del]"); await p.waitForSelector("#af-v"); await p.fill("#af-v", "700"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400);
  ok(/Oro\s*513 €\s*2 movimientos, sacado 700 €/.test(await t('#iBody [data-iv="gold"]')), "al venderla: " + await t('#iBody [data-iv="gold"]'));
  // con los importes ocultos no se ve nada
  await cierra(p); await p.click("#privBtn"); await p.waitForTimeout(300); ok(!/\d €/.test((await t("#iSec")).replace(/•+ €/g, "")), "oculto en la fila"); await fila(p, "iSec"); for (const v of ["mes", "ano", "todo"]) { await ver(v); const x = await t("#pg"); ok(!/\d €/.test(x.replace(/•+ €/g, "")), "oculto en «" + v + "»"); }
  await done(b, [p]);
})();
