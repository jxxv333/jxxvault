// «Apuntar» con el teclado de la hoja: teclas, sumas, borrar, la línea que dice lo que te queda, los atajos con su importe, la nota,
// y el ticket del día al terminar. Con otro campo a la vista, el teclado se aparta y vuelve al tocar el importe.
const { ok, browser, page, login, reveal, tab, demo, importa, nativeMock, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 700 } }), d = demo().data, hoy = new Date().toISOString().slice(0, 10);
  d.gLim = 5000; d.gBud = { super: 150 };
  for (let i = 0; i < 3; i++) d.gastos.push({ id: "m" + i, d: d.gastos[i].d, desc: "Café Prueba", amt: 1.6, k: "out", ccy: "EUR", t: "MANUAL", cat: "rest" });
  await p.addInitScript(nativeMock); await login(p, { native: true }); await importa(p, d); await reveal(p); await tab(p, "gastos");
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " ").trim(), v = () => p.inputValue("#n-amt");
  const pulsa = async (s) => { for (const k of s) await p.click(`.tec [data-t="${k === "<" ? "del" : k}"]`); };
  await p.click("#addBtn"); await p.waitForTimeout(350);
  ok(await p.isVisible(".tec") && await p.evaluate(() => document.activeElement.id === "n-amt" && document.activeElement.inputMode === "none"), "sale el teclado de la hoja y no el del móvil");
  await pulsa("12,505"); ok(await v() === "12,50", "dos decimales como mucho: " + await v()); await pulsa(",");
  ok(await v() === "12,50", "ni dos comas"); await pulsa("+3,2×2"); ok(await v() === "12,50+3,2×2" && /= 18,90 €/.test(await t("#apq")), "suma y multiplica: " + await v() + " " + await t("#apq"));
  ok(await t("#sheet button[type=submit]") === "Apuntar 18,90 €", "el botón dice lo que va a apuntar"); await pulsa("+"); ok(await t("#sheet button[type=submit]") === "Apuntar 18,90 €", "un signo suelto al final no molesta");
  await pulsa("<<<"); ok(await v() === "12,50+3,2", "borrar, de uno en uno: " + await v());
  const del = await p.locator('.tec [data-t="del"]').boundingBox(); await p.mouse.move(del.x + 20, del.y + 15); await p.mouse.down(); await p.waitForTimeout(620); await p.mouse.up(); ok(await v() === "", "y mantenido, todo");
  await pulsa("0,"); ok(await v() === "0,", "«0,»"); await pulsa("<<"); await pulsa(",5"); ok(await v() === "0,5", "empezar por la coma pone el cero: " + await v()); await pulsa("<<<");
  ok((await p.evaluate(() => window.__toques || [])).includes("tecla"), "cada tecla da un toque en el dedo");
  // sin importe o sin saber en qué, no se guarda y se dice
  await p.click("#sheet button[type=submit]"); ok(await t("#sheet .err") === "Falta el importe.", "sin importe, lo dice"); await pulsa("20"); ok(await p.isHidden("#sheet .err"), "y al escribir se quita el aviso");
  ok(/^Te quedarán \d+ €$/.test(await t("#apq")), "con límite, lo que te quedará: " + await t("#apq"));
  await p.click('#n-cathost [data-c="super"]'); ok(/^Súper: te (quedarán|pasarás) \d+ €$/.test(await t("#apq")), "con presupuesto, lo que queda en la categoría: " + await t("#apq"));
  // la nota y el nombre: el teclado se aparta
  await p.click('#sheet [data-ver="n-notab"]'); await p.waitForTimeout(150); ok(!(await p.isVisible(".tec")), "al escribir la nota, el teclado se aparta"); await p.fill("#n-note", "Fruta y pan");
  await p.click(".apv"); await p.waitForTimeout(150); ok(await p.isVisible(".tec"), "y vuelve al tocar el importe");
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(500); const T = await t("#mTkt");
  ok(/^Hoy/.test(T) && /20,00 €/.test(T) && /20,00/.test(await t("#mTkt li.nuevo")), "al guardar, el ticket sale con ese día y lo marca: " + await t("#mTkt li.nuevo")); ok(/Gasto apuntado/.test(await t("#toast")), "y lo dice");
  // los atajos: el café de siempre, con su precio
  await p.click("#addBtn"); await p.waitForTimeout(350); const caf = p.locator("#n-hab button", { hasText: "Café Prueba" }); ok(/1,60\s€/.test(await caf.textContent()), "atajo con lo que siempre cuesta: " + await caf.textContent());
  ok(!/Supermercado/.test(await t("#n-hab")), "lo apuntado solo con la categoría no es un atajo: " + await t("#n-hab"));
  await caf.click(); ok(await v() === "1,60" && await p.inputValue("#n-name") === "Café Prueba" && await p.getAttribute('#n-cathost [data-c="rest"]', "aria-checked") === "true", "un toque y está todo puesto");
  await pulsa("2"); ok(await v() === "2", "y el importe se puede escribir encima"); await caf.click(); ok(await v() === "2", "sin pisar lo que escribes tú"); await p.click("#sheet [data-x]"); await p.waitForTimeout(250);
  // el día de ayer
  await p.click("#addBtn"); await p.waitForTimeout(300); ok(await t("#sheet .pil span") === "Hoy", "el día, hoy"); await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  // con los importes ocultos, la hoja no dice lo que queda
  await p.click("#privBtn"); await p.waitForTimeout(250); await p.click("#addBtn"); await p.waitForTimeout(300); await pulsa("5"); ok(await t("#apq") === "", "con los importes ocultos no dice lo que queda"); await p.click("#sheet [data-x]");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "nada se sale a 360 px");
  // en un móvil bajo, el teclado no tapa «Dónde»
  await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(200); await p.click("#addBtn"); await p.waitForTimeout(350);
  const cabe = await p.evaluate(() => { const h = document.getElementById("n-hab").hidden ? 0 : 1, a = document.getElementById("n-name").getBoundingClientRect(), t = document.querySelector("#sheet .tec").getBoundingClientRect(), s = document.getElementById("sheet"); return { h, a: Math.round(a.bottom), t: Math.round(t.top), y: Math.round(s.getBoundingClientRect().top) }; });
  ok(cabe.a <= cabe.t + (cabe.h ? 48 : 0) && cabe.y >= 0, "a 640 px de alto se ve «Dónde»: " + JSON.stringify(cabe));
  await done(b, [p]);
})();
