// Mi mes: la evolución del mes (con su límite, contra cualquier otro mes y contra la media), todos los meses día a día, lo que se repite, la lista por días y el
// resumen en historias (que con los importes ocultos pide la contraseña antes).
const fs = require("fs"), path = require("path");
const { ok, PW, browser, page, login, reveal, tab, lista, cierra, demo, tmp, ymOff, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await login(p, { demo: true }); await tab(p, "gastos"); await reveal(p);
  await p.click('#tab-gastos [data-act="lim"]'); await p.waitForTimeout(200); await p.fill("#l-amt", "1000"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  ok(await p.locator(".rit-svg path.cur").count() === 1 && await p.locator(".rit-svg path.prev").count() === 1, "evolución: este mes y el anterior");
  const fin = new Date(Date.now() + 864e5).getDate() === 1 || new Date().getDate() < 6;   // el último día del mes ya no hay previsión; los primeros, no se compara
  ok(await p.locator("#gStats .rst").count() === (fin ? 1 : 2), "dos cifras debajo: cómo acabarás y frente al mes pasado");
  const lim = await p.evaluate(() => document.querySelector(".rit-svg .lim") ? document.querySelector(".rit-leg").textContent : "");
  ok(/Límite/.test(lim), "con límite, la línea de límite: " + lim);
  await p.locator(".rit-svg").scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  const box = await p.locator(".rit-svg").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + 60); await p.waitForTimeout(150);
  ok(/Día \d+/.test(await p.textContent(".rit-tip")), "al tocar el gráfico, el día y la cifra");
  // contra otro mes, o contra la media de los anteriores
  const vs = await p.$$eval(".rit-vs [data-vs]", (l) => l.map((x) => x.textContent.trim())), pr = () => p.getAttribute(".rit-svg path.prev", "d"), d0 = await pr();
  ok(vs.length >= 3 && vs.some((x) => /^Media/.test(x)), "se puede comparar con cualquier mes y con la media: " + vs.join(", "));
  await p.click(".rit-vs [data-vs] >> nth=1"); await p.waitForTimeout(250); const d1 = await pr();
  ok(d1 !== d0 && await p.getAttribute(".rit-vs [data-vs] >> nth=1", "aria-pressed") === "true", "otro mes, otra línea");
  await p.click('.rit-vs button:has-text("Media")'); await p.waitForTimeout(250); ok(await pr() !== d1, "y la media, la suya");
  // todos los meses, día a día
  await p.click("#gDias"); await p.waitForTimeout(350); ok(await p.locator("#pgB .mdia").count() >= 3, "todos los meses, día a día");
  const otro = await p.getAttribute("#pgB .mdia >> nth=1", "data-m"); await p.click("#pgB .mdia >> nth=1"); await p.waitForTimeout(500);
  ok(!(await p.evaluate(() => pg.open)) && await p.getAttribute("#mDesl", "aria-valuemax") !== "1" && await p.isEnabled("#gNext"), "tocar uno lo abre en Mi mes, con sus días: " + otro);
  const r0 = await p.locator("#mDesl").boundingBox(); await p.mouse.click(r0.x + r0.width / 2, r0.y + r0.height / 2); await p.waitForTimeout(500);
  ok(/de /.test(await p.textContent("#mTkt .tk-h")) && await p.getAttribute("#mDesl", "aria-valuenow") > "0", "y se recorre día a día: " + (await p.textContent("#mTkt .tk-h")).trim());
  await p.click("#gNext"); await p.waitForTimeout(300);
  await p.click("#gFixVer"); await p.waitForTimeout(300);
  ok(await p.locator("#gFix li").count() > 0 && /cobrado el \d+|el \d+|aún no|mañana|hoy/.test(await p.textContent("#gFix")), "lo que se repite, con su día"); await p.click("#pgX"); await p.waitForTimeout(150);
  await lista(p); await p.click('#gSort button:has-text("Fecha")'); await p.waitForTimeout(200);
  ok(await p.locator("#gList li.gday").count() > 0, "por fecha, separados por días");
  await p.click('#gSort button:has-text("Importe")'); await p.waitForTimeout(200);
  ok(await p.locator("#gList li.gday").count() === 0, "por importe, sin días"); await cierra(p);
  // historias (del mes pasado, que tiene de todo)
  await p.click("#gPrev"); await p.waitForTimeout(300);
  await p.click("#privBtn"); await p.waitForTimeout(300);
  await p.click("#storyBtn"); await p.waitForTimeout(400);
  ok(await p.locator("#sheet[open]").count() === 1 && !(await p.evaluate(() => story.open)), "con los importes ocultos, pide la contraseña");
  await p.fill("#sheet input[type=password]", PW); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => story.open), "y después abre el resumen");
  const n = await p.locator("#stProg i").count();
  ok(n >= 5, "varias pantallas: " + n);
  for (let i = 1; i < n; i++) { await p.mouse.click(300, 420); await p.waitForTimeout(150); }
  ok(await p.locator("#stBody [data-stx]").count() === 1, "se pasan tocando hasta la última");
  await p.mouse.click(40, 420); await p.waitForTimeout(200);
  ok(await p.locator("#stBody [data-stx]").count() === 0, "tocando a la izquierda se vuelve");
  const over = await p.evaluate(() => [document.documentElement.scrollWidth, stBody.scrollWidth]);
  ok(over[0] <= 360 && over[1] <= 360, "nada se sale por los lados: " + over);
  await p.click("#stX"); await p.waitForTimeout(200);
  ok(!(await p.evaluate(() => story.open)), "se cierra");
  // gastos fijos: solo lo que se repite de verdad (importe y día parecidos); un bar al que vas cada mes no lo es
  const q = await page(b), d = demo(); [[-3, 10, 3], [-2, 22, 12], [-1, 35, 20]].forEach(([m, amt, dia], i) => d.data.gastos.push({ id: "bar" + i, d: ymOff(m) + "-" + String(dia).padStart(2, "0"), desc: "Bar Variable", amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }));
  [[-3, 30.1], [-2, 31.4], [-1, 29.8]].forEach(([m, amt], i) => d.data.gastos.push({ id: "piz" + i, d: ymOff(m) + "-15", desc: "Pizzería Luna", amt, cat: "rest", k: "out", ccy: "EUR", t: "CARD_PAYMENT" }));   // ni aunque vayas siempre el día 15
  const f = path.join(tmp, "fijos.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(q); await q.setInputFiles("#importFile", f); await q.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await tab(q, "gastos"); await q.click("#gPrev"); await q.waitForTimeout(300);
  await q.click("#gFixVer"); await q.waitForTimeout(300); const fijos = await q.textContent("#gFix"); ok(/Telefonía Ejemplo/.test(fijos) && !/Bar Variable|Pizzería/.test(fijos), "gastos fijos: la telefonía sí, el bar de cada mes no");
  await done(b, [p, q]);
})();
