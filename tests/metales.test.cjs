// Oro y plata: monedas y lingotes elegidos de una lista, a precio spot (metal fino, sin prima), y lo que ya estaba apuntado en gramos.
// Precios simulados: spot del oro 2.500 $/oz y de la plata 30 $/oz; los tokens, algo más caros; 1 € = 1,25 $.
const { ok, browser, page, login, reveal, tab, settings, demo, tmp, PW, done } = require("./lib.cjs");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await browser(), now = Date.now();
  let spot = true;
  async function net(p) {
    const coin = (id, price) => ({ id, current_price: price, price_change_percentage_24h: 1, sparkline_in_7d: { price: [1, 2, 3, 4].map((x) => price * (1 + x / 100)) }, last_updated: new Date(now).toISOString() });
    await p.route("**/api.coingecko.com/**", (r) => {
      const u = r.request().url();
      if (/coins\/markets/.test(u)) return r.fulfill({ json: [coin("bitcoin", 50000), coin("tether-gold", 2550), coin("kinesis-silver", 31), coin("euro-coin", 1.25), coin("sp500-xstock", 600)] });
      if (/exchange_rates/.test(u)) return spot ? r.fulfill({ json: { rates: { usd: { value: 50000 }, xau: { value: 20 }, xag: { value: 50000 / 30 } } } }) : r.fulfill({ status: 429, json: {} });
      return r.fulfill({ json: { prices: Array.from({ length: 30 }, (_, i) => [now - (30 - i) * 86400000, 2000 + i * 10]) } });
    });
  }
  const p = await page(b, { viewport: { width: 360, height: 780 } }); await net(p);
  const txt = (s) => p.textContent(s), chip = (box, t) => p.locator(box + " button", { hasText: new RegExp("^" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }).click();
  const guardar = async () => { await p.click("#sheet button[type=submit]"); await p.waitForTimeout(500); };
  const cabe = () => p.evaluate(() => { const s = document.getElementById("sheet"), r = s.open ? s : document.documentElement;
    return r.scrollWidth <= r.clientWidth + 1 && ![...r.querySelectorAll("button,input,.srow,.stats,.mprev")].some((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }); });

  await login(p, { demo: true }); await reveal(p); await tab(p, "cartera"); await p.waitForTimeout(700);
  // lo que ya estaba en gramos (10 g) sigue contando, ahora a precio spot
  ok(/643,01\s€/.test(await txt("#a-gold .v")) && /10 g/.test(await txt("#a-gold .sub")), "10 g de antes, a spot: " + await txt("#a-gold .v"));
  await p.click("#a-gold .row"); await p.waitForTimeout(500);
  ok(await p.isVisible("#f-gold .subs") && /Sin detallar/.test(await txt("#f-gold .subs")), "salen en la lista como «Sin detallar»");
  ok(/2\.?000,00\s€/.test(await txt("#f-gold .stats")), "la onza, a precio spot");
  ok(await p.locator("#f-gold .bchart svg.pc").count() === 1, "el gráfico del oro");
  // dos Krugerrand de 1/4 oz
  ok(await p.isVisible("#pg .est") && await p.locator("#pg .est button.hu").count() === 2, "se abre en su página, con el estuche: los gramos y un hueco para añadir");
  await p.click("#pgA"); await p.waitForSelector("#m-coins button");
  await guardar(); ok(/Elige la moneda/.test(await txt("#sheet .err")), "sin moneda, lo dice");
  await chip("#m-coins", "Krugerrand"); ok(await p.locator("#m-sizes [aria-pressed=true]").textContent() === "1 oz", "al elegir la moneda viene puesta 1 oz"); await chip("#m-sizes", "1/4 oz"); await p.click('.step [data-d="1"]');
  ok(/1\.?000,00\s€/.test(await txt("#m-prev")) && /15,55 g/.test(await txt("#m-prev")), "2 × 1/4 oz: " + await txt("#m-prev"));
  ok(!(await p.isChecked("#m-l")), "15,55 g no caben en los 10 g: no se restan");
  ok(await cabe(), "la hoja cabe en 360 px");
  ok(/Sin lo que pagaste/.test(await txt("#m-h")) && /1\.?000,00/.test(await txt("#m-now")), "ofrece poner el precio de ahora: " + await txt("#m-now"));
  await p.click("#m-now"); ok(/^1\.?000/.test(await p.inputValue("#m-c")), "y lo pone");
  await p.fill("#m-c", "900"); await p.fill("#m-nt", "Año 2024"); ok(/Cuenta como inversión de/.test(await txt("#m-h")), "con precio y día, cuenta sola: " + await txt("#m-h")); await guardar();
  ok(!(await p.isVisible("#sheet")), "y no pregunta nada más");
  const kr = p.locator("#f-gold .srow", { hasText: "Krugerrand 1/4 oz" });
  ok(await kr.count() === 1 && /2 unidades, 15,55 g/.test(await kr.textContent()) && /1\.?000,00\s€/.test(await kr.textContent()) && /\+11,1 %/.test(await kr.textContent()) && /Año 2024/.test(await kr.textContent()), "la moneda en la lista: " + await kr.textContent());
  ok(/25,55 g/.test(await txt("#a-gold .sub")) && /1\.?643,01\s€/.test(await txt("#a-gold .v")), "el total del oro: " + await txt("#a-gold .v"));
  ok(/\+100,00\s€/.test(await txt("#f-gold .stats")), "la ganancia, solo de lo que tiene precio de compra");
  // un lingote que ya estaba en los gramos: el total no cambia y no pregunta
  // en el estuche, un hueco por moneda; tocarla la saca en grande y se gira
  ok(await p.locator('#pg .est button.hu[aria-label="Krugerrand 1/4 oz"]').count() === 2, "dos monedas, dos huecos");
  await p.locator('#pg .est button.hu[aria-label="Krugerrand 1/4 oz"]').first().click(); await p.waitForTimeout(700);
  ok(/1\.?000,00/.test(await txt("#sheet .gh")) && /15,55 g/.test(await txt("#sheet .rstats")) && /Año 2024/.test(await txt("#sheet .rstats")) && await cabe(), "la ficha de la moneda: " + await txt("#sheet .rstats"));
  if (await p.locator("#sheet .gira").count()) {
    ok(await p.getAttribute("#sheet .gira", "data-cara") === "cara", "enseña la cara"); await p.click("#sheet .gira"); await p.waitForTimeout(1500);
    ok(await p.getAttribute("#sheet .gira", "data-cara") === "cruz", "al tocarla, se da la vuelta");
    const B = await p.locator("#sheet .gira").boundingBox(), y = B.y + B.height / 2; await p.mouse.move(B.x + 60, y); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(B.x + 60 + i * 17, y); await p.waitForTimeout(160); await p.mouse.up(); await p.waitForTimeout(1800);
    ok(await p.getAttribute("#sheet .gira", "data-cara") === "cara", "y con el dedo también se gira"); }
  await p.click("#sheet [data-x]"); await p.waitForTimeout(300);
  await p.click("#pgA"); await p.click('.mtp [data-v="bar"]'); await chip("#m-sizes", "5 g");
  ok(await p.isChecked("#m-l") && await p.inputValue("#m-d") === "", "5 g sí caben en los 10 g sin detallar, y no son dinero de hoy"); await guardar();
  ok(!(await p.isVisible("#sheet")) && /25,55 g/.test(await txt("#a-gold .sub")), "se resta de los gramos: el total no cambia ni pregunta");
  ok(/Lingote de 5 g/.test(await txt("#f-gold .subs")) && /Sin detallar\s*5 g/.test(await txt("#f-gold .subs")), "queda el lingote y 5 g sin detallar");
  // cambiar las unidades
  await kr.click(); await p.click("#sheet [data-cam]"); await p.waitForSelector("#m-u"); ok(await p.inputValue("#m-u") === "2" && !(await p.isVisible(".mtp")), "la ficha trae lo que había");
  await p.fill("#m-u", "3"); ok(/añádelo aparte/.test(await txt("#m-h")), "si hay más, aconseja añadirlas aparte"); await guardar();
  ok(/3 unidades, 23,33 g/.test(await kr.textContent()), "3 unidades: " + await kr.textContent());
  // plata: otra moneda, con su nombre y en onzas
  await p.click("#pgX"); await p.click("#a-silver .row"); await p.waitForTimeout(400);
  await p.click("#pgA"); await chip("#m-coins", "Otra"); await p.fill("#m-n", "Moneda inventada"); await p.click('#m-gu [data-v="oz"]'); await p.fill("#m-g", "2");
  await p.fill("#m-u", "1,5"); await guardar(); ok(/cuántas/.test(await txt("#sheet .err")), "media moneda no vale");
  await p.fill("#m-u", "10"); await guardar();
  ok(/480,00\s€/.test(await txt("#a-silver .v")) && /Moneda inventada/.test(await txt("#f-silver .subs")), "20 oz de plata a 30 $: " + await txt("#a-silver .v"));
  ok(await cabe(), "la lista cabe en 360 px");
  // ocultar importes tapa también la lista
  await p.click("#pgX"); await p.click("#privBtn"); await p.waitForTimeout(300); await p.click("#a-silver .row"); await p.waitForTimeout(300);
  ok(!/480|622/.test(await txt("#pg")) && await p.isVisible("#pg .est.cerrado") && await p.locator("#pg .hu").count() === 0, "con los importes ocultos no se ve cuánto hay: el estuche, cerrado"); await p.click("#pgX"); await reveal(p);
  // la copia lleva la lista, y otro móvil la recupera
  await settings(p); const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exportBtn")]);
  const f = path.join(tmp, "DOC-20261229-WA0001._"); await dl.saveAs(f);
  ok(!(await p.getAttribute("#importFile", "accept")), "se puede elegir la copia aunque WhatsApp le cambie el nombre");
  const q = await page(b); await net(q); await login(q); await q.setInputFiles("#importFile", f); await q.waitForSelector("#sheet input[type=password]");
  await q.fill("#sheet input[type=password]", PW); await q.click("#sheet button[type=submit]");
  await q.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await reveal(q); await tab(q, "cartera"); await q.waitForTimeout(700); await q.click("#a-gold .row");
  const lista = await q.textContent("#f-gold .subs");
  ok(/Krugerrand 1\/4 oz/.test(lista) && /Lingote de 5 g/.test(lista) && /33,33 g/.test(await q.textContent("#a-gold .sub")), "la copia conserva monedas y lingotes");
  // quitar una moneda
  await q.locator("#f-gold .srow", { hasText: "Krugerrand" }).click(); await q.click("#sheet [data-cam]"); await q.click("#sheet [data-del]"); await q.waitForTimeout(500); await q.click("#sheet [data-x]"); await q.waitForTimeout(300);
  ok(/^10 g/.test(await q.textContent("#a-gold .sub")), "al quitarla, baja el total: " + await q.textContent("#a-gold .sub"));
  // una copia antigua con lo que se pagó: se conserva; y sin spot, vale el precio del token
  spot = false; const r = await page(b); await net(r); const d = demo(); d.data.q.gold = 31.1; d.data.cost = { gold: { v: 1500, cur: "EUR" } }; const g = path.join(tmp, "antigua.json"); fs.writeFileSync(g, JSON.stringify(d));
  await login(r); await r.setInputFiles("#importFile", g); await r.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await reveal(r); await tab(r, "cartera"); await r.waitForTimeout(700);
  ok(/2\.?039,7\d\s€/.test(await r.textContent("#a-gold .v")), "sin precio spot, el del token: " + await r.textContent("#a-gold .v"));
  await r.click("#a-gold .row"); await r.click("#pgA"); await r.locator("#m-coins button", { hasText: "Maple Leaf" }).click(); await r.locator("#m-sizes button", { hasText: /^1 oz$/ }).click();
  ok(await r.isChecked("#m-l"), "31,1 g apuntados son una onza"); await r.click("#sheet button[type=submit]"); await r.waitForTimeout(600);
  const l2 = await r.textContent("#f-gold .subs"); ok(/Maple Leaf 1 oz/.test(l2) && !/Sin detallar/.test(l2) && /\+36/.test(l2) && !(await r.isVisible("#sheet")), "pasa a ser la moneda, con lo que se pagó: " + l2);
  await done(b, [p, q, r]);
})();
