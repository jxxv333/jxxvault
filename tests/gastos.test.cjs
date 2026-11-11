// Gastos: buscador en todos los meses, filtro por importe y exportación a CSV.
const fs = require("fs");
const { ok, browser, page, login, tab, settings, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b);
  await login(p, { demo: true }); await tab(p, "gastos");
  const n0 = await p.locator("#gList .grow").count(); ok(n0 > 0, "lista del mes: " + n0);
  await p.fill("#gQ", "libreria"); await p.waitForTimeout(350);
  const r = await p.evaluate(() => ({ h: gListH.textContent, rows: [...document.querySelectorAll("#gList .grow .name")].map((e) => e.textContent) }));
  ok(r.h === "Resultados" && r.rows.length === 4 && r.rows.every((x) => /Librería Luna/.test(x)), "«libreria» encuentra los 4 meses (sin tildes): " + r.rows.length);
  await p.fill("#gQ", "zzzz"); await p.waitForTimeout(350); ok(/Nada coincide/.test(await p.textContent("#gList")), "sin resultados lo dice");
  await p.fill("#gQ", ""); await p.waitForTimeout(350); ok(await p.locator("#gList .grow").count() === n0, "al borrar vuelve la lista del mes");
  await p.click('#gAmt button[data-a="50"]'); await p.waitForTimeout(250);
  const big = await p.locator("#gList .grow").count(); ok(big > 0 && big < n0, `+50 €: ${big} de ${n0}`);
  await settings(p);
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#csvBtn")]);
  const csv = fs.readFileSync(await d.path(), "utf8"), lines = csv.split("\r\n").filter(Boolean);
  ok(csv.charCodeAt(0) === 0xfeff && lines[0].slice(1).startsWith("Fecha;Nombre;") && lines.length === 37, `CSV para Excel: ${lines.length - 1} movimientos`);
  ok(lines.some((l) => /;Librería Luna;.*;Gasto;\d+,\d\d;/.test(l)), "CSV con coma decimal y la categoría");
  await done(b, [p]);
})();
