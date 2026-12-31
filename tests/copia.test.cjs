// Copia de seguridad cifrada: no se lee nada en el archivo, se abre con la contraseña de cuando se hizo (también en otro
// móvil con otra contraseña), con otra no, y las fotos de los tickets viajan con ella.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, lista, settings, jpeg, tmp, PW, done } = require("./lib.cjs");
const openBk = require("./bkdec.cjs");
(async () => {
  const b = await browser(), a = await page(b);
  await login(a, { demo: true }); await reveal(a); await tab(a, "gastos"); await lista(a);
  await a.locator("#gList .grow").first().click(); await a.waitForTimeout(200);
  await a.setInputFiles("#g-tks input[data-in=gal]", await jpeg(a));
  await a.waitForFunction(() => document.querySelectorAll("#g-tks .tk[data-i]").length === 1, null, { timeout: 15000 });
  await a.click("#sheet [data-x]"); await a.waitForTimeout(250);
  await settings(a);
  ok(!(await a.isHidden("#bkTkRow")), "sale la casilla de las fotos");
  const [dl] = await Promise.all([a.waitForEvent("download"), a.click("#exportBtn")]);
  const raw = fs.readFileSync(await dl.path(), "utf8"), j = JSON.parse(raw);
  ok(j.enc === 1 && j.key && typeof j.ct === "string" && !j.data && !j.tickets, `el archivo va cifrado (${Math.round(raw.length / 1024)} KB)`);
  const leaks = ["Supermercado", "Nómina", "Librería", '"gastos"', '"desc"', '"income"', '"tickets"', '"user"', "prueba"].filter((w) => raw.includes(w));
  ok(!leaks.length, "no se lee ningún dato" + (leaks.length ? ": " + leaks : ""));
  const dec = await openBk(j, PW); ok(dec.data.gastos.length === 45 && Object.keys(dec.tickets || {}).length === 1, "se abre fuera de la app con la contraseña");
  let bad = false; try { await openBk(j, "otra-cosa"); } catch { bad = true; } ok(bad, "con otra contraseña no se abre");
  const cp = path.join(tmp, "cp.json"), mal = path.join(tmp, "cp-mal.json"); fs.writeFileSync(cp, raw);
  const t = JSON.parse(raw); t.ct = (t.ct[5] === "A" ? "B" : "A").repeat(1) + t.ct.slice(1, 5) + (t.ct[5] === "A" ? "B" : "A") + t.ct.slice(6); fs.writeFileSync(mal, JSON.stringify(t));
  // otro móvil con otra contraseña
  const c = await page(b); await login(c, { pw: "distinta99" }); await settings(c);
  await c.setInputFiles("#importFile", cp); await c.waitForSelector("#bk-pw");
  await c.fill("#bk-pw", "mala"); await c.click("#sheet button[type=submit]");
  await c.waitForFunction(() => !document.querySelector("#sheet .err").hidden, null, { timeout: 15000 });
  ok(await c.textContent("#sheet .err") === "Contraseña incorrecta.", "contraseña mala: lo dice");
  await c.fill("#bk-pw", PW); await c.click("#sheet button[type=submit]");
  await c.waitForFunction(() => /Copia importada/.test(document.getElementById("backupMsg").textContent), null, { timeout: 20000 });
  ok(/1 ticket/.test(await c.textContent("#backupMsg")), "importada en el otro móvil con su foto");
  await c.click("#setvX"); await reveal(c, "distinta99"); await tab(c, "gastos"); await lista(c);
  await c.fill("#gQ", "supermercado"); await c.waitForTimeout(350);
  ok(await c.locator("#gList .grow").count() === 4, "los gastos están en el otro móvil");
  await c.evaluate(() => { gQ.value = ""; gQ.dispatchEvent(new Event("input")); }); await c.waitForTimeout(300);
  await c.locator("#gList .grow:has(.tki)").first().click();
  await c.waitForFunction(() => { const i = document.querySelector("#g-tks .tk img"); return i && i.naturalWidth > 0; }, null, { timeout: 8000 });
  ok(true, "la foto se ve, ya cifrada con la clave del otro móvil");
  await c.click("#sheet [data-x]"); await c.waitForTimeout(200); await settings(c);
  await c.setInputFiles("#importFile", mal); await c.waitForSelector("#bk-pw"); await c.fill("#bk-pw", PW); await c.click("#sheet button[type=submit]");
  await c.waitForFunction(() => !document.querySelector("#sheet .err").hidden, null, { timeout: 15000 });
  ok(/dañada/.test(await c.textContent("#sheet .err")), "archivo dañado: lo dice");
  await done(b, [a, c]);
})();
