// Ordenar por importe o por fecha: la lista de gastos y la de ingresos (con el día en que entró).
const fs = require("fs"), path = require("path");
const { reveal, ok, browser, page, login, tab, demo, tmp, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b);
  await login(p, { demo: true }); await reveal(p); await tab(p, "gastos");
  await p.click("#gPrev"); await p.waitForTimeout(250);
  const rows = () => p.$$eval("#gList .grow", (bs) => bs.map((b) => ({ d: +b.closest("li").dataset.d.slice(8), v: parseFloat(b.querySelector(".v").textContent.replace(/\./g, "").replace(",", ".")) })));
  const asc = (a) => a.every((x, i) => !i || a[i - 1] <= x), desc = (a) => a.every((x, i) => !i || a[i - 1] >= x);
  let r = await rows(); ok(r.length > 5 && desc(r.map((x) => x.v)), "por defecto, de mayor a menor importe");
  ok(await p.textContent('#gSort [data-s="date"]') === "Fecha ↓", "botón «Fecha ↓»");
  await p.click('#gSort [data-s="date"]'); await p.waitForTimeout(200);
  r = await rows(); ok(desc(r.map((x) => x.d)) && r[0].d > r[r.length - 1].d, "Fecha ↓: lo más reciente arriba (" + r.map((x) => x.d).join(",") + ")");
  await p.click('#gSort [data-s="date"]'); await p.waitForTimeout(200);
  r = await rows(); ok(asc(r.map((x) => x.d)) && await p.textContent('#gSort [data-s="date"]') === "Fecha ↑", "otra vez: Fecha ↑, lo más antiguo arriba");
  await p.click("#gNext"); await p.waitForTimeout(200);
  r = await rows(); ok(asc(r.map((x) => x.d)), "el orden se mantiene al cambiar de mes");
  await p.click('#gSort [data-s="amt"]'); await p.waitForTimeout(200);
  r = await rows(); ok(desc(r.map((x) => x.v)), "«Importe» vuelve a ordenar por importe");
  // ingresos: el día en que entró y el orden
  await tab(p, "ingresos");
  const add = async (con, amt, day) => {
    await p.click("[data-incadd]"); await p.waitForTimeout(250);
    await p.fill("#s-con", con); await p.fill("#s-amt", amt); await p.fill("#s-day", day);
    await p.click("#sheet button[type=submit]"); await p.waitForTimeout(300);
  };
  const mon = new Date().toISOString().slice(0, 7);
  await add("Intereses", "12", mon + "-03"); await add("Venta", "300", mon + "-01");
  const names = () => p.$$eval("#incList .name", (n) => n.map((x) => x.textContent));
  ok(!(await p.isHidden("#iSort")), "con varias entradas sale el orden");
  ok((await names()).join(",") === "Nómina,Venta,Intereses", "por importe: " + (await names()).join(","));
  await p.click('#iSort [data-s="date"]'); await p.waitForTimeout(200);
  ok((await names()).join(",") === "Intereses,Venta,Nómina", "Fecha ↓ (la nómina sin día va al final): " + (await names()).join(","));
  await p.click('#iSort [data-s="date"]'); await p.waitForTimeout(200);
  ok((await names()).join(",") === "Nómina,Venta,Intereses", "Fecha ↑");
  ok(/^3 \S+ · /.test(await p.textContent("#incList li:last-child .sub")), "la entrada dice su día: " + await p.textContent("#incList li:last-child .sub"));
  // «Cuenta en»: lo que entra el día 30 puede contar en el mes siguiente
  await p.click("[data-incadd]"); await p.waitForTimeout(250);
  await p.fill("#s-day", mon + "-02"); ok(await p.inputValue("#s-mon") === mon, "el mes sigue al día");
  await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
  // un mes con muchos gastos enseña los 15 primeros y «Ver los N»; al buscar, 40
  const q = await page(b, { viewport: { width: 360, height: 780 } }), d = demo(), base = d.data.gastos.filter((g) => g.desc === "Cine Central").pop();
  for (let i = 0; i < 40; i++) d.data.gastos.push({ ...base, id: "y" + i, desc: "Quiosco " + i, amt: 1 + i / 100 });
  const f = path.join(tmp, "largo.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(q); await q.setInputFiles("#importFile", f); await q.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await tab(q, "gastos"); await q.waitForTimeout(300);
  ok(await q.locator("#gList .grow").count() === 15 && /Ver los \d+/.test(await q.textContent("#gList .gmas")), "lista larga: 15 y «" + await q.textContent("#gList .gmas") + "»");
  await q.click("#gList .gmas"); await q.waitForTimeout(200); ok(await q.locator("#gList .grow").count() > 45, "y al pedirlo, todos");
  await done(b, [p, q]);
})();
