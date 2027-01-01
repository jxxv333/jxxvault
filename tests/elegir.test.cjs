// «Elegir de diciembre»: los recurrentes se marcan de una lista con lo del mes pasado, de una vez. Lo que parece fijo sale marcado, se puede deshacer,
// «Amazon» no mezcla la suscripción con las compras, el cobro del banco no se duplica y, con el extracto a medias, no falta lo de final de mes.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, lista, cierra, anio, importa, reloj, tmp, done } = require("./lib.cjs");
const mas = (d, l) => { l.forEach(([dd, desc, amt, o], i) => d.gastos.unshift(Object.assign({ id: "z" + i + dd.replace(/-/g, ""), d: dd, desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o || {}))); d.gastos.sort((a, z) => (a.d < z.d ? 1 : -1)); return d; };
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-02T10:00:00" });
  const d = mas(anio(), [["2026-12-04", "Simyo", 7], ["2026-12-09", "Amazon Prime*2K4", 4.99], ["2026-12-12", "Amazon", 32.5], ["2026-12-22", "Gimnasio Ejemplo", 29.9], ["2026-12-23", "Peluquería Ejemplo", 16], ["2026-12-28", "Seguro Ejemplo", 120]]);
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const t = async (s, q = p) => (await q.textContent(s)).replace(/\s+/g, " ").trim();
  const filas = (q = p) => q.$$eval("#sheet .rq li", (l) => l.map((x) => ({ n: x.querySelector(".n").textContent, s: x.querySelector(".s").textContent, v: x.querySelector(".a b").textContent, on: x.querySelector("input").checked, h: x.querySelector("label").getBoundingClientRect().height, g: x.parentNode.previousElementSibling.textContent })));
  const cual = (l, n, v) => l.find((x) => x.n === n && (!v || x.v.includes(v))) || {};
  const abre = async (q = p) => { await q.click("#pg [data-eli]"); await q.waitForTimeout(300); return filas(q); };
  const guarda = async (q = p) => { await q.click("#sheet button[type=submit]"); await q.waitForTimeout(350); };
  const marca = (n, v) => p.click(`#sheet .rq li:has(.n:text-is("${n}"))${v ? `:has-text("${v}")` : ""} label`);
  const fijos = (q = p) => q.$$eval("#gFix li", (l) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()));

  await p.click("#gFixVer"); await p.waitForTimeout(300);
  ok(/Elegir de diciembre ?Parecen fijos: Amazon Prime, Simyo/.test(await t("#pg .rqb")), "en Recurrentes, lo que parece fijo y aún no está: " + await t("#pg .rqb"));
  let l = await abre(); const antes = await fijos();
  ok(["Simyo", "Amazon Prime", "Gimnasio Ejemplo", "Seguro Ejemplo", "Nómina"].every((n) => cual(l, n).on), "lo que suele repetirse ya sale marcado");
  ok(!cual(l, "Amazon", "32,50").on && !cual(l, "Peluquería Ejemplo").on, "lo demás, no"); ok(!l.some((x) => x.n === "Mercadona"), "el súper de cada semana no sale");
  ok(cual(l, "Alquiler Inventado").g === "Ya están" && cual(l, "Alquiler Inventado").on, "lo que ya se reconocía va aparte");
  ok(l.every((x) => x.h >= 40) && await p.evaluate(() => document.documentElement.scrollWidth) === 360 && await p.$eval("#sheet form", (f) => f.scrollWidth <= f.clientWidth), "cada línea se toca bien y nada se sale a 360 px");

  // desmarcar, marcar y cada cuánto
  ok(await t("#sheet button[type=submit]") === "Añadir 5", "el botón dice cuántos"); await marca("Nómina"); await marca("Peluquería Ejemplo"); await marca("Gimnasio Ejemplo");
  ok(await t("#sheet button[type=submit]") === "Añadir 4", "y se actualiza"); await p.selectOption('#sheet select[aria-label$="Seguro Ejemplo"]', "12"); await guarda();
  ok(/4 recurrentes añadidos/.test(await t("#toast")), "se añaden todos de una vez"); let f = await fijos();
  ok(["Simyo", "Amazon Prime", "Peluquería Ejemplo"].every((n) => f.some((x) => x.startsWith(n))) && !f.some((x) => x.startsWith("Gimnasio")), "y quedan en la página: " + f.length);
  ok(/Cada año, el 28 de diciembre/.test(f.find((x) => x.startsWith("Seguro")) || ""), "el seguro, al año: " + f.find((x) => x.startsWith("Seguro")));
  ok(/Día 4 de cada mes.*en 2 días/.test(f.find((x) => x.startsWith("Simyo"))), "con el día en que se cobró: " + f.find((x) => x.startsWith("Simyo")));
  await p.click("#toast button"); await p.waitForTimeout(300); ok(JSON.stringify(await fijos()) === JSON.stringify(antes), "«Deshacer» los quita todos");

  // quitar uno de los que ya están
  l = await abre(); for (const n of ["Simyo", "Amazon Prime", "Gimnasio Ejemplo", "Seguro Ejemplo", "Nómina", "Telefonía Ejemplo"]) await marca(n);
  ok(await t("#sheet button[type=submit]") === "Guardar", "sin nada nuevo, «Guardar»"); await guarda(); ok(/Telefonía Ejemplo ya no se repite/.test(await t("#toast")) && !(await fijos()).some((x) => x.startsWith("Telefonía")), "desmarcar uno de los que ya están lo quita");
  await p.click("#toast button"); await p.waitForTimeout(300); ok((await fijos()).some((x) => x.startsWith("Telefonía")), "y vuelve al deshacer");

  // desde «+» también se llega
  await p.click("#pgA"); await p.waitForTimeout(250); ok(/Elegir de diciembre/.test(await t("#sheet .rqb")), "«Añadir uno» lo ofrece arriba"); await p.click("#sheet .rqb"); await p.waitForTimeout(300); ok(await t("#sheet h2") === "¿Qué se repite?", "y lleva a la lista"); await marca("Nómina"); await guarda();
  await cierra(p);

  // días después se apuntan solos; con el extracto no se duplican y otra compra de Amazon no es la suscripción
  await p.addInitScript(reloj, 8 * 864e5); await login(p); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const anota = async (n) => { await lista(p); const r = await p.$$eval("#gList .grow", (l, n) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()).filter((x) => x.includes(n)), n); await cierra(p); return r; };
  ok((await anota("Simyo")).length === 1 && (await anota("Amazon Prime")).length === 1, "el día que toca se apuntan solos");
  const csv = path.join(tmp, "eli.csv"); fs.writeFileSync(csv, "Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nCARD_PAYMENT,Current,2027-01-04 08:00:00,2027-01-04 08:00:00,Simyo,-7.50,0,EUR,COMPLETED,100\nCARD_PAYMENT,Current,2027-01-08 08:00:00,2027-01-08 08:00:00,Amazon,-21.30,0,EUR,COMPLETED,100\nCARD_PAYMENT,Current,2027-01-09 08:00:00,2027-01-09 08:00:00,Amazon Prime*9ZX81,-4.99,0,EUR,COMPLETED,90\n");
  await p.setInputFiles("#gasFile", csv); await p.waitForSelector("#sheet[open] .lead"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(500); await p.evaluate(() => { if (sheet.open) sheet.close(); });
  const s = await anota("Simyo"), a = await anota("Amazon"); ok(s.length === 1 && /7,50/.test(s[0]), "el cobro del banco sustituye al apuntado: " + s.join(" | ")); ok(a.length === 2 && a.some((x) => /Amazon Prime.*4,99/.test(x)) && a.some((x) => /21,30/.test(x)), "y la compra de Amazon va aparte: " + a.join(" | "));
  await p.click("#gFixVer"); await p.waitForTimeout(300); f = await fijos(); ok(f.filter((x) => /^Simyo/.test(x)).length === 1 && f.filter((x) => /^Amazon/.test(x)).length === 1, "en Recurrentes, uno de cada"); await cierra(p);

  // con el extracto de diciembre a medias, lo de final de mes se mira en noviembre; con los importes ocultos no hay cifras
  const m = mas(anio(), [["2026-11-20", "Simyo", 7], ["2026-12-05", "Netflix", 13.99]]); m.gastos = m.gastos.filter((g) => g.d <= "2026-12-08"); const q = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-01T10:00:00" });
  await login(q); await importa(q, m); await tab(q, "gastos"); await q.click("#gFixVer"); await q.waitForTimeout(300); l = await abre(q);
  ok(cual(l, "Simyo").on && /20 de noviembre/.test(cual(l, "Simyo").s) && cual(l, "Netflix").on, "extracto a medias: Simyo sale con su fecha: " + cual(l, "Simyo").s); ok(!/\d,\d\d/.test(await t("#sheet .rq", q)), "con los importes ocultos no se ven cifras");
  await guarda(q); f = await fijos(q); ok(f.some((x) => /^Simyo ?Día 20 de cada mes/.test(x)), "y queda para el día 20");
  // sin nada aún: la página vacía también lo ofrece
  const v = await page(b, { hoy: "2027-01-01T10:00:00" }), z = anio(); z.income = []; z.gastos = [{ id: "u1", d: "2026-12-10", desc: "Simyo", amt: 7, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }];
  await login(v); await importa(v, z); await tab(v, "gastos"); await v.click("#gFixVer"); await v.waitForTimeout(300); ok(/Parece fijo: Simyo/.test(await t("#pg .rqb", v)), "con la página vacía también: " + await t("#pg .rqb", v));
  await done(b, [p, q, v]);
})();
