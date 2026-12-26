// El día a día: borrar con «Deshacer», apuntar deprisa (habituales y categoría adivinada), nombres limpios, «Entra y sale»,
// Análisis sin tarjetas vacías, copia automática en la APK y los interruptores de Ajustes en su sitio.
const { ok, browser, page, login, reveal, tab, settings, nativeMock, PW, done } = require("./lib.cjs");
const openBk = require("./bkdec.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } });
  await login(p, { demo: true }); await reveal(p); await tab(p, "gastos");
  const rows = (t) => p.locator("#gList .grow", { hasText: t });
  // apuntar
  const nuevo = async (amt, name) => { await p.locator("#tab-gastos [data-gadd]").first().click(); await p.waitForTimeout(150); await p.fill("#n-amt", amt); if (name) await p.fill("#n-name", name); };
  await nuevo("4,20", "Cafetería Sol");
  ok(await p.getAttribute("#n-cathost .sug", "data-c") === "rest" || /Restaurantes/.test(await p.textContent("#n-cathost .sug")), "adivina la categoría al escribir");
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(350);
  ok(await rows("Cafetería Sol").count() === 1, "gasto apuntado");
  await p.locator("#tab-gastos [data-gadd]").first().click(); await p.waitForTimeout(150);
  await p.locator("#n-hab button", { hasText: "Cafetería Sol" }).click();
  ok(await p.inputValue("#n-name") === "Cafetería Sol" && await p.locator('#n-cathost [aria-checked="true"]').count() === 1, "un habitual rellena nombre y categoría");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(250);
  // borrar y deshacer
  await rows("Cafetería Sol").click(); await p.waitForTimeout(200); await p.click("#sheet [data-del]"); await p.waitForTimeout(300);
  ok(await rows("Cafetería Sol").count() === 0 && await p.isVisible("#toast button"), "borrado, con «Deshacer»");
  await p.click("#toast button"); await p.waitForTimeout(300);
  ok(await rows("Cafetería Sol").count() === 1, "«Deshacer» lo recupera");
  // nombres
  await p.fill("#gQ", "ana prueba"); await p.waitForTimeout(350);
  ok(/^Ana Prueba/.test((await p.locator("#gList .grow .name").first().textContent()).trim()), "«Transfer to Ana Prueba» sale como «Ana Prueba»");
  await p.locator("#gList .grow").first().click(); await p.waitForTimeout(200); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(250);
  await p.fill("#gQ", "transfer to ana"); await p.waitForTimeout(350); ok(await p.locator("#gList .grow").count() === 3, "y se encuentra por el texto del extracto");
  // entra y sale
  await tab(p, "ingresos"); ok(await p.locator("#incBars .bar-r .trk.out").count() === 6 && /De media entran 2000\s€/.test(await p.textContent("#incAvg")), "«Entra y sale» con la media");
  // análisis sin extracto: una sola tarjeta dice qué falta
  await tab(p, "analisis"); ok(await p.isHidden("#cDivs") && await p.isHidden("#cReal") && await p.isVisible("#cMore"), "Análisis no enseña tarjetas vacías");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "nada se sale a 360 px");

  const n = await page(b, { viewport: { width: 360, height: 780 } }); await n.addInitScript(nativeMock); await login(n, { native: true, demo: true });
  await n.reload(); await n.waitForTimeout(300); await n.fill("#usr", "prueba"); await n.fill("#pw1", PW); await n.click("#lockBtn"); await n.waitForSelector("#lock", { state: "hidden" });
  await n.waitForFunction(() => __fs.some((x) => x[0] === "writeFile" && x[1].directory === "DOCUMENTS"), null, { timeout: 12000 });
  const f = await n.evaluate(() => __fs.filter((x) => x[0] === "writeFile" && x[1].directory === "DOCUMENTS")[0][1]);
  ok(/^Jxxvault\/jxxvault-auto-\d{4}-\d\d-\d\d\.json$/.test(f.path) && !/Supermercado|gastos/.test(f.data), "copia automática cifrada en Documentos");
  ok((await openBk(JSON.parse(f.data), PW)).data.gastos.length === 45, "y se abre con la contraseña");
  await settings(n); await n.waitForTimeout(200);
  const malas = await n.evaluate(() => [...document.querySelectorAll("#setv .setr")].filter((e) => e.offsetParent && (e.offsetWidth < 300 || e.offsetHeight > 84)).map((e) => e.textContent.trim()));
  ok(!malas.length, "las filas de Ajustes ocupan su ancho" + (malas.length ? ": " + malas : ""));
  await done(b, [p, n]);
})();
