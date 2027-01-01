// El primer día del mes, Mi mes enseña solo el mes que empieza. El cierre del anterior (cómo acabó y lo que falta: traer gastos y
// clasificar; sin nada pendiente, el sello) se ve al volver a él: es la última parada al deslizar sus días. Y «Tu año».
const { ok, browser, page, login, reveal, tab, anio, importa, nativeMock, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-01T09:30:00" });
  const d = anio(); d.gastos = d.gastos.filter((g) => g.d < "2026-12-25");   // el extracto se quedó en Nochebuena
  [["2026-12-04", "Zuecos Prueba", 12], ["2026-12-09", "Zuecos Prueba", 15], ["2026-12-11", "Kwyjibo SL", 9], ["2026-12-12", "Wombat 33", 7]].forEach(([x, desc, amt], i) => d.gastos.push({ id: "z" + i, d: x, desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }));
  d.income.push({ id: "x1", month: "2026-12", d: "2026-12-20", concept: "Paga extra", amount: 900, cur: "EUR" });
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " ").trim(), falta = () => p.$$eval("#mTkt .falta button", (l) => l.map((x) => x.textContent.trim()));
  ok(/Enero/.test(await t("#gMonth")) && /^Hoy, 1 de enero/.test(await t("#mTkt")) && !/diciembre/.test(await t("#mTkt")), "el día 1, solo enero: " + await t("#mTkt"));
  ok(/Faltan los gastos desde el 25 de diciembre/.test(await t("#mTraer")) && await p.isHidden("#anoBtn"), "con lo que falta por traer en una línea: " + await t("#mTraer"));
  // lo que entra: una paga extra no se repite sola
  await p.click("#mRep"); await p.waitForTimeout(250);
  ok(await p.isChecked("#sheet .reps input >> nth=0") && !(await p.isChecked("#sheet .reps input >> nth=1")), "pregunta qué ingresos se repiten y marca la nómina");
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450); ok(!(await p.locator("#mRep").count()) && /Ha entrado\s?1800 €/.test(await t("#mSum")), "apuntada, ya sale en «Tu mes»");
  // diciembre se abre por su cierre
  await p.click("#gPrev"); await p.waitForTimeout(500); const T = await t("#mTkt"), eje = () => t("#mDesl .eje .sel");
  ok(/^Así acabó diciembre/.test(T) && /Entró\s?2700,00 €/.test(T) && /Al bolsillo/.test(T) && await eje() === "Cierre", "diciembre se abre por su cierre: " + T);
  ok((await falta()).join("|") === "Traer gastos desde el día 25|Clasificar 3 comercios", "y lo que falta: " + (await falta()).join(" | "));
  ok(!(await p.locator("#mTkt .sello").count()), "con cosas pendientes no hay sello");
  // clasificar: un toque y al siguiente; atrás deshace; y no todo es un gasto
  await p.click('#mTkt .falta button:has-text("Clasificar")'); await p.waitForTimeout(300); const nom = () => t("#wz .wzname"), n1 = await nom();
  ok(await t("#sheetTitle") === "1 de 3" && /Zuecos Prueba/.test(n1) && /2 veces, 27,00 €\. La última, el 9 de diciembre/.test(await t("#wz")), "Clasificar empieza por lo que más pesa: " + await t("#wz"));
  await p.click('#sheet .gpick [data-c="compras"]'); await p.waitForTimeout(260); ok(await t("#sheetTitle") === "2 de 3" && await nom() !== n1, "un toque en la categoría y sale el siguiente: " + await nom());
  await p.click("#sheet [data-atras]"); await p.waitForTimeout(120); ok(await nom() === n1 && await p.evaluate(() => !document.querySelector("#sheet .gpick [aria-checked=true]")), "la flecha vuelve y lo deshace");
  await p.click('#sheet .gpick [data-c="compras"]'); await p.waitForTimeout(260); await p.click("#sheet [data-excl]"); await p.waitForTimeout(260); await p.click("#sheet [data-skip]"); await p.waitForTimeout(350);
  ok(/Queda 1 comercio por clasificar/.test(await t("#toast")) && (await falta()).includes("Clasificar 1 comercio"), "saltar deja uno pendiente: " + await t("#toast"));
  await p.click('#mTkt .falta button:has-text("Clasificar")'); await p.waitForTimeout(300); await p.click('#sheet .gpick [data-c="ocio"]'); await p.waitForTimeout(400);
  ok(/Todo en su sitio/.test(await t("#toast")) && (await falta()).length === 1, "y al acabar, todo en su sitio");
  // traer los gastos: los pasos, desde el día que toca
  await p.click('#mTkt .falta button'); await p.waitForTimeout(250); ok(/hasta el 24 de diciembre/.test(await t("#sheet")) && await p.locator("#sheet .pasos li").count() === 3, "traer gastos: " + await t("#sheet .lead")); await p.click("#sheet [data-x]"); await p.waitForTimeout(250);
  // deslizar en un mes acabado: el cierre es la última parada
  await p.focus("#mDesl"); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(250); ok(/Jueves|24 de diciembre/.test(await t("#mTkt .tk-h")) && await eje() !== "Cierre", "hacia atrás, los días: " + await t("#mTkt .tk-h"));
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(250); ok(await eje() === "Cierre", "y hacia delante, otra vez el cierre");
  await p.click("#gPrev"); await p.waitForTimeout(500); ok(await p.locator("#mTkt .sello").count() === 1 && /1 ?NOV|30 NOV 2026/.test(await t("#mTkt .sello")), "un mes sin nada pendiente lleva el sello");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "nada se sale a 360 px");
  // tu año: el rótulo la primera vez y después un enlace
  await p.click("#gNext"); await p.waitForTimeout(400); ok(await p.isVisible("#anoBtn") && await p.isHidden("#anoLnk"), "el rótulo de «Tu 2026», en los meses de ese año");
  await p.click("#anoBtn"); await p.waitForTimeout(500); const n = await p.locator("#stProg i").count(), vistos = [];
  for (let i = 0; i < n; i++) { vistos.push((await t("#stBody")).slice(0, 60)); ok(await p.evaluate(() => stBody.scrollWidth <= 360 && stBody.scrollHeight <= stBody.clientHeight + 1), `historia ${i + 1} de ${n} cabe: ${vistos[i]}`); if (i < n - 1) { await p.mouse.click(300, 420); await p.waitForTimeout(480); } }
  ok(n >= 8 && vistos.some((x) => /Has gastado/.test(x)) && vistos.some((x) => /Mercadona/.test(x)) && vistos.some((x) => /Días sin gastar/.test(x)) && vistos.some((x) => /Has guardado/.test(x)), "gastado, el sitio de siempre, los días sin gastar y lo guardado");
  await p.click("#stX"); await p.waitForTimeout(300); ok(await p.isHidden("#anoBtn") && await t("#anoLnk") === "Tu 2026", "ya visto, se queda en un enlace");
  await login(p); ok(await p.isHidden("#anoBtn") && await p.isVisible("#anoLnk"), "y se recuerda al volver a entrar");
  await p.click("#gPrev"); await p.waitForTimeout(400); ok(!/\d,\d\d €/.test((await t("#mTkt")).replace(/•+ €/g, "")), "con los importes ocultos, el cierre no enseña cifras: " + (await t("#mTkt")).slice(0, 80));

  // en la APK, «Abrir Revolut» lo abre; si no está, lo dice
  const n2 = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-01T09:30:00" }); await n2.addInitScript(nativeMock); await login(n2, { native: true }); await importa(n2, d); await reveal(n2); await tab(n2, "gastos"); await n2.click("#gPrev"); await n2.waitForTimeout(400);
  await n2.evaluate(() => { window.__sinRevolut = true; }); await n2.click('#mTkt .falta button:has-text("Traer gastos")'); await n2.waitForTimeout(250); await n2.click("#sheet button[type=submit]"); await n2.waitForTimeout(250);
  ok(/No encuentro Revolut/.test(await n2.textContent("#sheet .err")), "sin Revolut en el móvil, lo dice");
  await n2.evaluate(() => { window.__sinRevolut = false; }); await n2.click("#sheet button[type=submit]"); await n2.waitForTimeout(300);
  ok((await n2.evaluate(() => __cap.opened)).includes("abrirRevolut") && !(await n2.evaluate(() => sheet.open)), "y si está, lo abre");
  // al volver con el extracto entero y todo clasificado, cae el sello
  const csv = "Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\n" + [["2026-12-26", "Mercadona", -31], ["2027-01-01", "Cafetería Luna", -3.5]].map(([x, c, a]) => `CARD_PAYMENT,Current,${x} 08:00:00,${x} 08:00:00,${c},${a},0,EUR,COMPLETED,100`).join("\n");
  await n2.evaluate((csv) => { __cap.file = { name: "extracto.csv", data: btoa(unescape(encodeURIComponent(csv))) }; __cbs["Captura.archivo"]({}); }, csv);
  await n2.waitForSelector("#sheet[open] .lead", { timeout: 8000 }); await n2.click("#sheet button[type=submit]"); await n2.waitForTimeout(600); await n2.evaluate(() => { if (sheet.open) sheet.close(); }); await n2.waitForTimeout(300);
  const e2 = async () => (await n2.textContent("#mTkt")).replace(/\s+/g, " ");
  ok(await n2.isHidden("#mTraer") && !/Traer gastos/.test(await e2()), "con el extracto entero ya no falta nada por traer: " + (await e2()).slice(0, 90));
  await done(b, [p, n2]);
})();
