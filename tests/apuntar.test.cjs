// El botón «+» (Apuntar): gasto, ingreso e inversión en la misma hoja sin perder el importe; repetir los ingresos del mes
// anterior; y una cuenta recién creada, que enseña las cifras (aún no hay nada que ocultar).
const { ok, browser, page, login, reveal, tab, lista, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await login(p, { demo: true }); await reveal(p);
  const vis = (s) => p.isVisible(s), hoja = async () => { await p.click("#addBtn"); await p.waitForTimeout(250); };
  await tab(p, "analisis"); await hoja();
  ok(await p.textContent("#sheetTitle") === "Apuntar" && await vis("#n-amt"), "«+» abre Apuntar desde cualquier pestaña");
  await p.fill("#n-amt", "37,50"); await p.click('#sheet [data-ap="inc"]'); await p.waitForTimeout(200);
  ok(await p.inputValue("#s-amt") === "37,50", "al pasar a Ingreso se conserva el importe");
  await p.click('#sheet [data-ap="inv"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => [...document.querySelectorAll("#sheet input")].some((i) => i.value === "37,50")), "y a Inversión, también");
  ok(await p.evaluate(() => sheet.scrollWidth <= sheet.clientWidth && document.documentElement.scrollWidth <= 360), "la hoja cabe en 360 px");
  await p.click('#sheet [data-ap="inc"]'); await p.waitForTimeout(200);
  await p.fill("#s-con", "Clase suelta"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(350);
  await tab(p, "ingresos"); ok(/Clase suelta/.test(await p.textContent("#incList")), "el ingreso queda apuntado");
  // un gasto sin concepto: basta con la categoría; se puede deshacer desde la misma pestaña
  await hoja(); await p.click('#sheet [data-ap="gas"]'); await p.waitForTimeout(200); await p.fill("#n-amt", "4"); await p.click("#sheet button[type=submit]");
  ok(/Toca una categoría/.test(await p.textContent("#sheet .err")), "sin concepto ni categoría, lo dice");
  await p.click('#n-cathost [data-c="super"]'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(350);
  ok(/Gasto apuntado/.test(await p.textContent("#toast")) && await p.isVisible("#tab-ingresos"), "queda apuntado sin salir de la pestaña");
  await p.click("#toast button"); await p.waitForTimeout(200); await tab(p, "gastos"); await lista(p); ok(await p.locator("#gList .grow").count() > 0 && !(await p.locator("#gList .grow", { hasText: "4,00" }).count()), "«Deshacer» lo quita"); await tab(p, "ingresos");
  // un mes sin ingresos ofrece repetir los del anterior
  await p.click("#incNext"); await p.waitForTimeout(250);
  ok(/Repetir/.test(await p.textContent("#incRep")), "mes vacío: " + (await p.textContent("#incRep")).trim());
  await p.click("#incRep"); await p.waitForTimeout(300);
  const que = () => p.$$eval("#sheet .reps label", (l) => l.map((x) => x.textContent.trim().replace(/\s+/g, " ") + (x.querySelector("input").checked ? " ✓" : "")).join(", "));
  ok(/Nómina ?2000,00 € ✓/.test(await que()) && /Clase suelta ?37,50 €$/.test(await que()), "si hubo algo suelto, pregunta qué se repite: " + await que());
  await p.check('#sheet .reps input >> nth=1'); await p.check('#sheet .reps input >> nth=0'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450);
  const n = await p.locator("#incList li").count(); ok(n >= 2 && /Clase suelta/.test(await p.textContent("#incList")), "repetidos: " + n);
  await p.click("#toast button"); await p.waitForTimeout(300);
  ok(!/Clase suelta/.test(await p.textContent("#incList")), "y se puede deshacer");
  // cuenta nueva
  const q = await page(b); await login(q);
  ok(await q.getAttribute("#privBtn", "aria-pressed") !== "true" && !/••/.test(await q.textContent("#tab-gastos .stage")), "una cuenta nueva no esconde ceros");
  await done(b, [p, q]);
})();
