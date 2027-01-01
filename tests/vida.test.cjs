// «Autonomía» (Análisis): cuánto tiempo se puede vivir con lo que hay, y qué cambia al gastar más o menos.
const { ok, PW, browser, page, login, reveal, tab, anio, importa, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 740 }, hoy: "2026-12-10T12:00:00" }), d = anio();
  // un año y pico de gastos (los de junio a noviembre, de media): 3.000 € en bitcoin y el resto en la cuenta. La fianza no cuenta
  await p.route("**/api.coingecko.com/**", (r) => /coins\/markets/.test(r.request().url()) ? r.fulfill({ json: [["bitcoin", 60000], ["tether-gold", 2600], ["kinesis-silver", 31], ["euro-coin", 1.2], ["sp500-xstock", 600]].map(([id, v]) => ({ id, current_price: v, price_change_percentage_24h: 1, last_updated: new Date().toISOString() })) }) : r.abort());
  const medio = [6, 7, 8, 9, 10, 11].map((m) => d.gastos.filter((g) => +g.d.slice(5, 7) === m).reduce((s, g) => s + g.amt, 0)).reduce((s, x) => s + x, 0) / 6;
  d.banks[0].amount = Math.round(medio * 12.3 - 3000); d.q.btc = 0.06; d.q.dep = 700;
  await login(p); await importa(p, d); await tab(p, "analisis"); await p.waitForSelector('#cuads [data-q="vida"]'); await p.waitForTimeout(600);
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " ").trim();
  ok(!/año|mes(es)? y|\d/.test(await t('[data-q="vida"] b') + await t('[data-q="vida"] .s')) && !(await p.locator('[data-q="vida"] .gx .si').count()), "con los importes ocultos, el cuadro no dice cuánto: " + await t('[data-q="vida"]'));
  await p.click('[data-q="vida"]'); await p.waitForTimeout(250); await p.fill("#rv-pw", PW); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(700);
  ok(await p.evaluate(() => pg.open && pg.dataset.k === "vida") && await t("#vdB") === "1 año", "pide la contraseña y abre: " + await t("#vdB"));
  ok(/sin trabajar, hasta diciembre de 2027/.test(await t("#vdS")), "y dice hasta cuándo: " + await t("#vdS"));
  const on = () => p.evaluate(() => [...document.querySelectorAll("#vdSol .meses i.si")].filter((e) => e.style.getPropertyValue("--a") === "0%" && e.style.getPropertyValue("--f") === "100%").length); const s0 = await on(); ok(s0 === 11 || s0 === 12, "una casilla por mes: " + s0);
  const ult = () => p.evaluate(() => { const c = [...document.querySelector("#vdSol .meses").children].slice(13); let r = ""; c.forEach((e, i) => { if (e.classList.contains("si")) r = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ")[i % 13 - 1] + " de " + c[i - i % 13].textContent; }); return r; });
  ok((await t("#vdS")).endsWith("hasta " + await ult()), "la última casilla es el mes que dice el texto: " + await ult());
  await p.click('#vdSeg [data-v="1"]'); await p.waitForTimeout(150); ok(/^9 meses/.test(await t("#vdB")) && await on() < s0, "solo con el efectivo, menos: " + await t("#vdB")); await p.click('#vdSeg [data-v="0"]');
  const pon = (v) => p.evaluate((v) => { const r = document.getElementById("vdR"); r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await pon(Math.round(medio * 2)); await p.waitForTimeout(120); ok(/^6 meses/.test(await t("#vdB")), "gastando el doble, la mitad: " + await t("#vdB"));
  await pon(0); await p.waitForTimeout(120); ok(/^1 año y [5-9] meses/.test(await t("#vdB")) && /620 € al mes/.test(await t("#vdV")), "y lo mínimo, los gastos fijos: " + await t("#vdB") + ", " + await t("#vdV"));
  await p.click("#vdN"); await p.waitForTimeout(120); ok(await t("#vdB") === "1 año", "«lo de siempre» vuelve");
  ok(/Cada mes que guardas/.test(await t("#vdF")) && /Para llegar a año y medio/.test(await t("#vdF")), "lo que da ahorrar: " + (await t("#vdF")).slice(0, 140));
  ok(await p.evaluate(() => { const g = document.getElementById("pg"); return g.scrollWidth <= 360 && document.documentElement.scrollWidth === 360; }), "cabe a 360 px");
  await p.click("#pgX"); await p.waitForTimeout(300); ok(/1 año/.test(await t('[data-q="vida"]')), "y el cuadro, ya a la vista, lo dice: " + await t('[data-q="vida"]'));
  // sin gastos no hay nada que contar
  const q = await page(b, { hoy: "2026-12-10T12:00:00" }); await login(q); await tab(q, "analisis"); ok(!(await q.locator('#cuads [data-q="vida"]').count()), "una cuenta nueva no lo enseña");
  await done(b, [p, q]);
})();
