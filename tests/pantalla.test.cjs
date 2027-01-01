// Diseño: nada se sale por los lados, cuatro pestañas, la cabecera cabe en 360 px y «Tu mes» no se corta.
const { ok, browser, page, login, tab, demo, importa, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), ps = [];
  for (const w of [360, 412]) {
    const p = await page(b, { viewport: { width: w, height: 800 } }); ps.push(p);
    const d = demo(); d.data.q = { ...d.data.q, btc: .01, gold: 5, silver: 50, dep: 700 }; await login(p); await importa(p, d.data);
    ok(await p.locator(".tabbar button[data-tab]").count() === 4 && await p.isVisible("#addBtn"), `w${w}: cuatro pestañas y «Apuntar»`);
    const hdr = await p.evaluate(() => Math.max(...[...document.querySelectorAll(".top button,.top .seg")].map((e) => e.getBoundingClientRect().right)));
    ok(hdr <= w - 4, `w${w}: la cabecera cabe (${Math.round(hdr)} px)`);
    for (const t of ["cartera", "analisis", "gastos", "ingresos"]) {
      await tab(p, t);
      const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      ok(o.sw === o.iw, `w${w} ${t}: sin desplazamiento lateral`);
    }
    // cada icono que se pide está dentro de la app (con todos los tipos de activo a la vista), y las hojas de «+» caben, también en septiembre
    const rotos = await p.evaluate(() => [...new Set([...document.querySelectorAll("use")].map((u) => u.getAttribute("href")).filter((h) => h && !document.querySelector(h)))]); ok(!rotos.length, `w${w}: todos los iconos existen ${rotos}`);
    await p.click("#addBtn"); await p.waitForTimeout(200);
    for (const k of ["gas", "inc", "inv"]) { await p.click(`#sheet [data-ap="${k}"]`); await p.waitForTimeout(150); if (k === "inc") await p.fill("#s-mon", "2026-09"); ok(await p.evaluate(() => { const c = document.querySelector("#sheet .apr"), m = c.getBoundingClientRect().right; return [...c.children].every((e) => e.getBoundingClientRect().right <= m + 1); }), `w${w}: la fila de «Apuntar» cabe (${k})`); }
    await p.click("#sheet [data-x]"); await p.waitForTimeout(200);
    await tab(p, "gastos");
    const tl = await p.evaluate(() => [...document.querySelectorAll(".mt .l")].every((e) => e.scrollWidth <= e.clientWidth));
    ok(tl, `w${w}: las etiquetas de «Tu mes» caben`);
    await tab(p, "analisis");
    ok(await p.locator("#tab-analisis #cHist").isVisible(), `w${w}: «Patrimonio por mes» está en Análisis`);
    ok(!(await p.evaluate(() => /Último extracto/.test(document.body.innerText))), `w${w}: sin textos de «Último extracto»`);
  }
  await done(b, ps);
})();
