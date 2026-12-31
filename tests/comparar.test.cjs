// Análisis → Comparar: con los ingresos y los gastos de cada mes, separa lo que ha hecho el mercado.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, fila, demo, tmp, ymOff, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { viewport: { width: 360, height: 780 } }), d = demo();
  const foto = (dia, total) => ({ at: new Date(dia + "T12:00:00").getTime(), rate: 1, v: { spx: total, gold: 0, silver: 0, btc: 0, fiat: 0, dep: 0 }, h: { VUAA: [10, total / 10] }, spy: 600 });
  const a = ymOff(-2) + "-28", z = ymOff(-1) + "-28"; d.data.days = { [a]: foto(a, 10000), [z]: foto(z, 11500) };
  const m = ymOff(-1), gasto = d.data.gastos.filter((g) => g.d.slice(0, 7) === m && g.k === "out" && !/Digital Assets/.test(g.desc)).reduce((t, g) => t + g.amt, 0);
  const f = path.join(tmp, "fotos.json"); fs.writeFileSync(f, JSON.stringify(d));
  await login(p); await p.setInputFiles("#importFile", f); await p.waitForFunction(() => /importada/.test(document.getElementById("backupMsg").textContent)); await reveal(p); await tab(p, "analisis"); await p.waitForTimeout(300);
  await fila(p, "cHist"); await p.click('#cmpQuick [data-days="all"]'); await p.waitForTimeout(200);
  const kv = await p.evaluate(() => { const c = [...document.querySelectorAll("#cmpInc>span")], o = {}; c.forEach((e, i) => { if (e.classList.contains("k") && c[i + 1]) o[e.textContent.replace(/ \(.*/, "")] = +c[i + 1].textContent.replace("−", "-").replace(/[^\d-]/g, ""); }); return o; });
  ok(kv["Ingresos"] === 2000 && kv["Gastos"] === Math.round(gasto) && kv["Cambio del patrimonio"] === 1500, "ingresos, gastos y cambio: " + JSON.stringify(kv));
  ok(Math.abs(kv["Mercado e intereses"] - (1500 - 2000 + gasto)) <= 1, "mercado = cambio − ingresos + gastos: " + kv["Mercado e intereses"] + " €");
  ok(await p.evaluate(() => document.documentElement.scrollWidth) === 360, "nada se sale a 360 px");
  await done(b, [p]);
})();
