// Mi mes: el gráfico del mes (con su límite), el calendario de días, los gastos fijos con su día, la lista por días y el
// resumen en historias (que con los importes ocultos pide la contraseña antes).
const fs = require("fs"), path = require("path");
const { ok, PW, browser, page, login, reveal, tab, lista, cierra, demo, tmp, ymOff, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await login(p, { demo: true }); await tab(p, "gastos"); await reveal(p);
  await p.click('#tab-gastos [data-act="lim"]'); await p.waitForTimeout(200); await p.fill("#l-amt", "1000"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  await p.click('[data-rm="rit"]'); await p.waitForTimeout(200);
  ok(await p.locator(".rit-svg path.cur").count() === 1 && await p.locator(".rit-svg path.prev").count() === 1, "gráfico: este mes y el anterior");
  const fin = new Date(Date.now() + 864e5).getDate() === 1 || new Date().getDate() < 6;   // el último día del mes ya no hay previsión; los primeros, no se compara
  ok(await p.locator("#gStats .rst").count() === (fin ? 1 : 2), "dos cifras debajo: cómo acabarás y frente al mes pasado");
  const lim = await p.evaluate(() => document.querySelector(".rit-svg .lim") ? document.querySelector(".rit-leg").textContent : "");
  ok(/Límite/.test(lim), "con límite, la línea de límite: " + lim);
  await p.locator(".rit-svg").scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  const box = await p.locator(".rit-svg").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + 60); await p.waitForTimeout(150);
  ok(/Día \d+/.test(await p.textContent(".rit-tip")), "al tocar el gráfico, el día y la cifra");
  await p.click('[data-rm="cal"]'); await p.waitForTimeout(200);
  ok(await p.locator(".cal .cd").count() >= 28, "calendario con todos los días");
  await p.click('.cal .cd[data-d="1"]'); await p.waitForTimeout(150);
  const day1 = await p.locator(".cal-day li").count();
  ok(day1 > 0, "tocar el día 1 enseña sus gastos: " + day1);
  await p.locator(".cal-day li button").first().click(); await p.waitForTimeout(250);
  ok(await p.locator("#sheet[open] #g-name").count() === 1, "y desde ahí se abre la ficha");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(150);
  await p.click("#gFixVer"); await p.waitForTimeout(300);
  ok(await p.locator("#gFix li").count() > 0 && /Cobrado el \d+|Hacia el \d+|aún no|Mañana|Hoy/.test(await p.textContent("#gFix")), "gastos fijos con su día"); await p.click("#pgX"); await p.waitForTimeout(150);
  await lista(p); await p.click('#gSort button:has-text("Fecha")'); await p.waitForTimeout(200);
  ok(await p.locator("#gList li.gday").count() > 0, "por fecha, separados por días");
  await p.click('#gSort button:has-text("Importe")'); await p.waitForTimeout(200);
  ok(await p.locator("#gList li.gday").count() === 0, "por importe, sin días"); await cierra(p);
  // historias (del mes pasado: los primeros días el enlace de este mes lleva al cierre)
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
