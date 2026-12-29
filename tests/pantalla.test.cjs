// Diseño: nada se sale por los lados, cuatro pestañas, la cabecera cabe en 360 px y «Tu mes» no se corta.
const { ok, browser, page, login, tab, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), ps = [];
  for (const w of [360, 412]) {
    const p = await page(b, { viewport: { width: w, height: 800 } }); ps.push(p);
    await login(p, { demo: true });
    ok(await p.locator(".tabbar button[data-tab]").count() === 4 && await p.isVisible("#addBtn"), `w${w}: cuatro pestañas y «Apuntar»`);
    const hdr = await p.evaluate(() => Math.max(...[...document.querySelectorAll(".top button,.top .seg")].map((e) => e.getBoundingClientRect().right)));
    ok(hdr <= w - 4, `w${w}: la cabecera cabe (${Math.round(hdr)} px)`);
    for (const t of ["cartera", "analisis", "gastos", "ingresos"]) {
      await tab(p, t);
      const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      ok(o.sw === o.iw, `w${w} ${t}: sin desplazamiento lateral`);
    }
    await tab(p, "gastos");
    const tl = await p.evaluate(() => [...document.querySelectorAll(".mt .l")].every((e) => e.scrollWidth <= e.clientWidth));
    ok(tl, `w${w}: las etiquetas de «Tu mes» caben`);
    await tab(p, "analisis");
    ok(await p.locator("#tab-analisis #cHist").isVisible(), `w${w}: «Patrimonio por mes» está en Análisis`);
    ok(!(await p.evaluate(() => /Último extracto/.test(document.body.innerText))), `w${w}: sin textos de «Último extracto»`);
  }
  await done(b, ps);
})();
