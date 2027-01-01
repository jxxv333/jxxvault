// Lo que se repite y apunta la persona: un gasto, una deuda a plazos y un ingreso. Se anotan solos el día que toca, el movimiento del banco
// los sustituye sin duplicar, lo que se borra no vuelve, y van en la copia. También «Se repite cada mes» desde «+».
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, lista, cierra, anio, importa, reloj, tmp, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 }, hoy: "2027-01-08T10:00:00" }), d = anio();
  d.banks.push({ id: "b2", name: "Banco Inventado", amount: 50, cur: "EUR" });
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const t = async (s) => (await p.textContent(s)).replace(/\s+/g, " ").trim(), hojas = () => p.$$eval("#gCal .cal-day li", (l) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
  const pon = async (k, o) => { if (k) await p.click(`#sheet .seg [data-v="${k}"]`); for (const [s, v] of Object.entries(o)) { if (s === "ev" || s === "acc") await p.selectOption("#r-" + s, v); else if (s === "cat") await p.click(`#r-cat [data-c="${v}"]`); else await p.fill("#r-" + s, v); } await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450); };
  const fila = (n) => p.$$eval("#gFix li", (l, n) => (l.map((x) => x.textContent.replace(/\s+/g, " ").trim()).find((x) => x.startsWith(n)) || ""), n);
  const anota = async (n) => { await lista(p); const r = await p.$$eval("#gList .grow", (l, n) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()).filter((x) => x.includes(n)), n); await cierra(p); return r; };

  // desde Mi mes, «+»: lo que falta se dice
  await p.click("#gCal [data-rec]"); await p.waitForTimeout(250); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(150); ok(/Ponle un nombre/.test(await t("#sheet .err")), "sin nombre, lo dice");
  await pon("", { n: "Gimnasio Inventado", v: "29,90", d: "2027-01-10", acc: "Banco Inventado", cat: "salud" });
  ok(/Gimnasio Inventado, en 2 días/.test(await t("#toast")) && (await hojas()).some((x) => /^Gimnasio Inventado en 2 días ?29,90/.test(x)), "un gasto que se repite sale en «Próximos cobros»: " + (await hojas())[0]);
  await p.click("#gFixVer"); await p.waitForTimeout(300); ok(/Día 10 de cada mes, Banco Inventado/.test(await fila("Gimnasio")), "con su día y su cuenta: " + await fila("Gimnasio"));
  ok(/Alquiler Inventado/.test(await t("#gFix")), "junto a lo que se reconoce solo por el extracto");
  // una deuda: cuántas cuotas quedan
  await p.click("#pgA"); await p.waitForTimeout(250); await p.click('#sheet .seg [data-v="debt"]'); await p.fill("#r-n", "Coche Inventado"); await p.fill("#r-v", "150"); await p.fill("#r-d", "2027-01-20"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(150);
  ok(/última cuota/.test(await t("#sheet .err")), "una deuda pide hasta cuándo"); await p.fill("#r-fin", "2027-10"); ok(/10 cuotas, 1500 € por pagar/.test(await t("#r-finq")), "y hace la cuenta: " + await t("#r-finq"));
  await p.click("#sheet button[type=submit]"); await p.waitForTimeout(400); ok(/Deudas/.test(await t("#gFix")) && /Faltan 10 cuotas/.test(await fila("Coche")), "sale en su apartado: " + await fila("Coche"));
  await p.click('#gFix li:has-text("Coche") button'); await p.waitForTimeout(250); ok(/Queda por pagar ?1500 €/.test(await t("#sheet")) && /hasta octubre (de )?2027/i.test(await t("#sheet")), "su ficha dice lo que queda: " + (await t("#sheet .rstats"))); await p.click("#sheet [data-x]"); await p.waitForTimeout(150);
  // uno anual: entre doce
  const mes = async () => parseFloat((await t("#gFix .kpi .v")).replace(/\./g, "")); const m0 = await mes(); await p.click("#pgA"); await p.waitForTimeout(250); await pon("out", { n: "Seguro Inventado", v: "240", d: "2027-03-05", ev: "12", cat: "hogar" });
  ok(Math.abs(await mes() - m0 - 20) <= 1 && /Cada año, el 5 de marzo/.test(await fila("Seguro")), "lo anual suma una doceava parte al mes: " + m0 + " → " + await mes());
  // un ingreso
  await p.click("#pgA"); await p.waitForTimeout(250); await pon("in", { n: "Alquiler plaza", v: "70", d: "2027-01-09" }); ok(/Ingresos/.test(await t("#gFix")) && /\+70,00 €/.test(await fila("Alquiler plaza")), "y los ingresos, aparte"); await cierra(p);
  await cierra(p); await tab(p, "gastos"); await p.waitForTimeout(250); ok(/pv up/.test(await p.getAttribute('.cd[data-d="9"]', "class")) && /\bpv\b/.test(await p.getAttribute('.cd[data-d="20"]', "class")), "en el calendario, lo que tiene que entrar y lo que se va a cobrar");
  ok(!(await t("#incList")).includes("Alquiler plaza"), "antes de su día no está apuntado");

  // el día 10 se apuntan solos, y se puede deshacer
  await p.addInitScript(reloj, 2 * 864e5); await login(p); await reveal(p); await p.waitForTimeout(300);
  ok(/2 recurrentes apuntados/.test(await t("#toast")), "el día que toca, se apuntan solos: " + await t("#toast")); await tab(p, "gastos"); ok((await anota("Gimnasio Inventado")).length === 1, "el gimnasio, en los gastos");
  await tab(p, "ingresos"); ok(/Alquiler plaza/.test(await t("#incList")), "y el ingreso, en los ingresos");
  await login(p); await reveal(p); await tab(p, "gastos"); ok((await anota("Gimnasio Inventado")).length === 1, "al volver a entrar no se repite");
  ok((await hojas()).some((x) => /^Gimnasio.*el 10 feb/.test(x)), "el siguiente, el mes que viene");

  // llega el extracto: el del banco se queda en su sitio, con su nombre de siempre, y no hay dos
  const csv = path.join(tmp, "rec.csv"); fs.writeFileSync(csv, "Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nCARD_PAYMENT,Current,2027-01-10 08:00:00,2027-01-10 08:00:00,GYM INVENTADO SL,-29.90,0,EUR,COMPLETED,100\nCARD_PAYMENT,Current,2027-01-09 08:00:00,2027-01-09 08:00:00,Mercadona,-31,0,EUR,COMPLETED,100");
  await p.setInputFiles("#gasFile", csv); await p.waitForSelector("#sheet[open] .lead"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(500); await p.evaluate(() => { if (sheet.open) sheet.close(); });
  const g = (await anota("29,90")); ok(g.length === 1 && /Gimnasio Inventado/.test(g[0]), "el movimiento del banco lo sustituye, con tu nombre: " + g.join(" | "));
  await p.click("#gFixVer"); await p.waitForTimeout(300); ok((await p.$$eval("#gFix li", (l) => l.filter((x) => /29,90/.test(x.textContent)).length)) === 1 && /cobrado el 10/.test(await fila("Gimnasio")), "y en Recurrentes es uno solo, ya cobrado: " + await fila("Gimnasio"));
  // en febrero, aunque el banco lo llame distinto, se sigue sabiendo que es ese. Y lo que se borra no vuelve
  await cierra(p); await p.addInitScript(reloj, 31 * 864e5); await login(p); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300); ok((await anota("Coche Inventado")).length === 0 && (await anota("Gimnasio Inventado")).length === 1, "el 10 de febrero, el de febrero");
  await lista(p); await p.click('#gList .grow:has-text("Gimnasio Inventado")'); await p.waitForTimeout(250); await p.click("#sheet [data-del]"); await p.waitForTimeout(300); await cierra(p); await login(p); await reveal(p); await tab(p, "gastos"); ok((await anota("Gimnasio Inventado")).length === 0, "lo que se borra no vuelve a salir");
  await p.click("#gPrev"); await p.waitForTimeout(400); ok((await anota("Coche Inventado")).length === 1, "y la cuota del coche quedó en enero"); await p.click("#gNext");
  // dejar de repetirlo no toca lo apuntado
  await p.click("#gFixVer"); await p.waitForTimeout(300); await p.click('#gFix li:has-text("Coche") button'); await p.waitForTimeout(250); ok(/Faltan 9|9 cuotas/.test(await t("#sheet")), "quedan nueve cuotas"); await p.click("#fx-no"); await p.waitForTimeout(350); ok(!(await fila("Coche")), "«Dejar de repetirlo» lo quita"); await p.click("#toast button"); await p.waitForTimeout(300); ok(!!(await fila("Coche")), "y se puede deshacer"); await cierra(p);

  // «+» → se repite cada mes
  await p.click("#addBtn"); await p.waitForTimeout(250); await p.fill("#n-amt", "9,50"); await p.click('#n-cathost [data-c="ocio"]'); await p.click("#n-rep"); ok(await p.getAttribute("#n-rep", "aria-pressed") === "true", "al apuntar un gasto, «Se repite cada mes»"); await p.click("#sheet button[type=submit]"); await p.waitForTimeout(450);
  await p.click("#gFixVer"); await p.waitForTimeout(300); ok(/Ocio/.test(await t("#gFix")) && /Día 10 de cada mes/.test(await fila("Ocio")), "queda entre los recurrentes: " + await fila("Ocio")); await cierra(p);

  // en la copia van, y en otro móvil siguen; una copia sin ellos vale igual
  const bk = anio(); bk.rec = [{ id: "rx11", n: "Comunidad Inventada", v: 42, k: "out", day: 31, ev: 1, m0: "2027-01", u: "2027-01" }, { id: "mal", n: "", v: -3 }, { id: "rx22", n: "<b>x</b>", v: 5, k: "raro", day: 40, m0: "x" }];
  const q = await page(b, { hoy: "2027-02-10T10:00:00" }); await login(q); await importa(q, bk); await reveal(q); await tab(q, "gastos"); await q.click("#gFixVer"); await q.waitForTimeout(300); const qt = (await q.textContent("#gFix")).replace(/\s+/g, " ");
  ok(/Comunidad Inventada/.test(qt) && /el 28 feb/.test(qt) && !/raro|<b>/.test(qt), "se importan, los mal formados no, y el día 31 cae en el último de febrero");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "nada se sale a 360 px");
  await done(b, [p, q]);
})();
