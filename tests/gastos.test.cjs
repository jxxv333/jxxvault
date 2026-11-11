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
  // dos compras de Amazon: cada una con su descripción y su categoría
  await p.click('#gAmt button[data-a="0"]'); await p.waitForTimeout(200);
  const amz = async (i, note) => {
    await p.locator("#gList .grow", { hasText: "Amazon" }).nth(i).click(); await p.waitForTimeout(250);
    const all = await p.isChecked("#g-all");
    const cur = await p.getAttribute('#g-cathost [aria-checked="true"]', "data-c").catch(() => null);
    const cats = await p.$$eval("#g-cathost [data-c]", (bs) => bs.map((b) => b.dataset.c));
    const pick = cats.filter((c) => c !== cur)[i];
    await p.fill("#g-note", note); await p.click('#g-cathost [data-c="' + pick + '"]'); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
    return { all, pick };
  };
  const r1 = await amz(0, "Tóner impresora"), r2 = await amz(1, "Filtro de aceite y filtro de aire");
  ok(!r1.all && !r2.all, "en Amazon, «siempre» viene desmarcado");
  const cs = await p.evaluate(() => [...document.querySelectorAll("#gList .grow")].filter((b) => /Amazon/.test(b.textContent)).map((b) => b.querySelector(".sub").textContent));
  ok(cs.length === 2 && cs.some((t) => /^Tóner impresora · /.test(t)) && cs.some((t) => /^Filtro de aceite/.test(t)), "la descripción sale en la lista: " + cs.join(" | "));
  ok(r1.pick !== r2.pick && cs.filter((t) => /Tóner/.test(t))[0].split(" · ")[2] !== cs.filter((t) => /Filtro/.test(t))[0].split(" · ")[2], "cada compra en su categoría");
  await p.fill("#gQ", "toner"); await p.waitForTimeout(350);
  ok(await p.locator("#gList .grow").count() === 1, "el buscador encuentra la descripción («toner»)");
  await p.fill("#gQ", ""); await p.waitForTimeout(300);
  await p.locator("#gList .grow", { hasText: "Tóner" }).click(); await p.waitForTimeout(250);
  ok(await p.inputValue("#g-note") === "Tóner impresora", "la descripción se guarda"); await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  await settings(p);
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#csvBtn")]);
  const csv = fs.readFileSync(await d.path(), "utf8"), lines = csv.split("\r\n").filter(Boolean);
  ok(csv.charCodeAt(0) === 0xfeff && lines[0].slice(1).startsWith("Fecha;Nombre;") && lines.length === 39, `CSV para Excel: ${lines.length - 1} movimientos`);
  ok(lines.some((l) => /;Librería Luna;.*;Gasto;\d+,\d\d;/.test(l)), "CSV con coma decimal y la categoría");
  ok(lines.some((l) => /;Amazon;Amazon;Tóner impresora;/.test(l)), "CSV con la descripción");
  await done(b, [p]);
})();
