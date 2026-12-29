// Cartera: cada activo se puede apuntar en su unidad o en euros, y cada uno recuerda el periodo de su rentabilidad.
// Los precios de CoinGecko se simulan (bitcoin a 50.000 $, hace 6 meses a 40.000 $; 1 € = 1,08 $) para no depender de la red.
const { ok, browser, page, login, reveal, tab, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b);
  const now = Date.now(), spark = Array.from({ length: 24 }, (_, i) => 49000 + i * 40);
  const coin = (id, price) => ({ id, current_price: price, price_change_percentage_24h: 1.5, sparkline_in_7d: { price: spark.map((x) => x * price / 50000) }, last_updated: new Date(now).toISOString() });
  await p.route("**/api.coingecko.com/api/v3/coins/markets**", (r) => r.fulfill({ json: [coin("bitcoin", 50000), coin("tether-gold", 2600), coin("kinesis-silver", 31), coin("euro-coin", 1.08), coin("sp500-xstock", 600)] }));
  await p.route("**/api.coingecko.com/api/v3/coins/*/market_chart**", (r) => {
    const days = +new URL(r.request().url()).searchParams.get("days"), n = 60, t0 = now - days * 86400000;
    r.fulfill({ json: { prices: Array.from({ length: n }, (_, i) => [t0 + (i / (n - 1)) * (now - t0 - 60000), 40000 + (10000 * i) / (n - 1)]) } });
  });
  await login(p, { demo: true }); await reveal(p); await tab(p, "cartera"); await p.waitForTimeout(800);
  // bitcoin en euros
  await p.click("#a-btc .row"); await p.waitForSelector("#c-q");
  await p.click('.seg.qm button[data-v="m"]');
  ok(await p.inputValue("#c-q") === "462,96", "al pasar a €, sale lo que vale: " + await p.inputValue("#c-q"));
  ok(/en euros/.test(await p.textContent('label[for="c-q"]')), "la etiqueta dice que es en euros");
  await p.fill("#c-q", "1000"); await p.waitForTimeout(100);
  ok(/≈ 0,0216 BTC/.test(await p.textContent("#sheet .hint2:not([hidden])")), "debajo, la cantidad: " + await p.textContent("#sheet .hint2:not([hidden])"));
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(600);
  if (await p.isVisible("#sheet [data-x]")) { await p.click("#sheet [data-x]"); await p.waitForTimeout(300); }
  ok(/^0,0216/.test(await p.textContent("#a-btc .sub")), "se guarda en bitcoin: " + await p.textContent("#a-btc .sub"));
  // periodo de bitcoin: 6 meses
  await p.click("#a-btc .row"); await p.waitForSelector("#cchart [data-r]");
  ok(await p.locator('#cchart [data-r="180"]').count() === 1, "hay 6M");
  await p.click('#cchart [data-r="180"]'); await p.waitForTimeout(500);
  ok(/\(\+25,0 %\) en 6 meses/.test(await p.textContent("#cchart .plabel")), "el gráfico: " + await p.textContent("#cchart .plabel"));
  await p.click("#sheet [data-x]"); await p.waitForTimeout(800);
  ok(await p.textContent("#a-btc .pill") === "+25,0 % 6M", "la fila de bitcoin enseña su periodo: " + await p.textContent("#a-btc .pill"));
  ok(/24 h$/.test(await p.textContent("#a-gold .pill")), "el oro sigue con su 24 h");
  // en ETFs: el periodo del panel; cantidad en euros en una posición
  await p.click("#a-spx .row"); await p.waitForTimeout(300);
  await p.click('#pview button[data-v="365"]'); await p.waitForTimeout(400);
  ok(await p.getAttribute('#pview button[data-v="365"]', "aria-pressed") === "true", "se elige la rentabilidad que enseña cada posición");
  await p.click('#f-spx .ranges [data-r="365"]'); await p.waitForTimeout(400);
  ok(/último año/.test(await p.textContent("#f-spx .plabel")), "Acciones y ETFs por periodo: " + await p.textContent("#f-spx .plabel"));
  await p.locator("#f-spx .subs .srow").first().click(); await p.waitForSelector("#e-q");
  ok(await p.locator('.seg.qm button[data-v="m"]').count() === 1, "las posiciones también se pueden escribir en €");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  // el periodo de cada activo se recuerda al volver a entrar
  await p.evaluate(() => lockNow.click()); await p.waitForSelector("#lockBtn");
  await login(p); await tab(p, "cartera"); await p.waitForTimeout(1200);
  ok(await p.textContent("#a-btc .pill") === "+25,0 % 6M", "tras volver a entrar, bitcoin sigue en 6M");
  await done(b, [p]);
})();
