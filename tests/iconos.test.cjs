// El icono de cada comercio: el logo que sale solo (Simyo), elegir otro, un icono, o una imagen del móvil; que se recuerde, que vaya en la
// copia, que se pueda quitar, y que no se pida nada por internet. Datos inventados.
const fs = require("fs"), path = require("path");
const { ok, browser, page, login, reveal, tab, anio, importa, tmp, PW, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), o = { viewport: { width: 360, height: 780 }, hoy: "2027-01-05T10:00:00" }, p = await page(b, o), d = anio();
  const g = (dd, desc, amt, x) => d.gastos.push(Object.assign({ id: "z" + d.gastos.length, d: dd, desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, x || {}));
  for (const m of ["2026-10", "2026-11", "2026-12"]) { g(m + "-07", "Simyo", 7); g(m + "-22", "Gimnasio Ejemplo", 29.9); }
  g("2027-01-02", "Mercadona", 31.2); g("2027-01-03", "Amazon", 12); g("2026-12-09", "Amazon", 4.99);
  d.rec = [{ id: "prime1", n: "Amazon Prime", v: 4.99, k: "out", day: 9, ev: 1, m0: "2027-01", mk: "amazon" }, { id: "clase1", n: "Clases de Inglés", v: 45, k: "out", day: 20, ev: 1, m0: "2027-01" }]; d.gastos.sort((a, z) => a.d < z.d ? 1 : -1);
  const pide = []; p.on("request", (r) => { if (!/localhost|^data:|^blob:/.test(r.url())) pide.push(r.url()); });
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(300);
  const ic = (dia, q = p) => q.$eval('.cd[data-d="' + dia + '"] .gico', (e) => { const u = e.querySelector("use"), i = e.querySelector("img"); return u ? u.getAttribute("href") : i ? i.getAttribute("src").slice(0, 15) : ""; });
  const abre = async (dia, txt) => { if (await p.getAttribute('.cd[data-d="' + dia + '"]', "aria-pressed") !== "true") await p.click('.cd[data-d="' + dia + '"]'); await p.click('.cal-day li:has-text("' + txt + '") button'); await p.waitForTimeout(250); await p.click("#sheet .icb"); await p.waitForTimeout(200); };
  const cierraH = async () => { await p.click("#sheet [data-x]"); await p.waitForTimeout(150); };
  ok(await ic(7) === "#m-simyo", "Simyo sale con su logo sin hacer nada");
  // un logo de los de la app
  await abre(22, "Gimnasio"); ok(await p.evaluate(() => icv.open && document.querySelectorAll('#icvB [data-v^="m:"]').length > 100 && [...document.querySelectorAll("#icvB use")].every((u) => document.querySelector(u.getAttribute("href")))), "la galería, con todos los dibujos dentro de la app");
  ok(await p.evaluate(() => [...document.querySelectorAll("#icvB button")].every((x) => x.getBoundingClientRect().height >= 36) && icv.scrollWidth <= 360), "cabe a 360 px y se puede tocar");
  ok(await p.evaluate(() => { const n = [...document.querySelectorAll('#icvB [data-v^="m:"] span:last-child')].map((x) => x.textContent); return new Set(n).size === n.length; }), "ningún nombre repetido");
  await p.fill("#icvB input", "basic"); await p.waitForTimeout(100); ok(await p.locator("#icvB [data-v]:visible").count() === 1, "el buscador encuentra Basic-Fit");
  await p.click('#icvB [data-v="m:basicfit"]'); await p.waitForTimeout(200); ok(await p.evaluate(() => !icv.open && sheet.open) && await p.getAttribute("#sheet .icb use", "href") === "#m-basicfit", "al tocarlo se pone y vuelve a la ficha"); await cierraH();
  ok(await ic(22) === "#m-basicfit", "y el calendario lo enseña");
  // un icono, para todo lo de ese comercio
  await abre(2, "Mercadona"); await p.fill("#icvB input", "zzz"); await p.waitForTimeout(100); ok(/No está/.test(await p.textContent("#icvB .ic-n")) && await p.isVisible("#icvB .ic-n"), "si no está, dice qué hacer");
  await p.fill("#icvB input", "hogar"); await p.fill("#icvB input", ""); await p.click('#icvB [data-v="i:gift"]'); await p.waitForTimeout(200); await cierraH(); ok(await ic(2) === "#gi-gift", "un icono en lugar del de la categoría");
  await p.click('.hj [data-mv="-1"]'); await p.waitForTimeout(200); ok(await ic(10) === "#gi-gift", "también en lo de otros meses"); await p.click('.hj [data-mv="1"]'); await p.waitForTimeout(200);
  // Amazon Prime y las compras de Amazon, cada uno el suyo
  await abre(9, "Amazon Prime"); await p.click('#icvB [data-v="m:prime"]'); await p.waitForTimeout(200); await cierraH(); ok(await ic(9) === "#m-prime" && await ic(3) === "#m-amazon", "Prime con su logo, y las compras de Amazon con el de siempre");
  // una imagen del móvil, con borde blanco: se encaja sola
  const q = await b.newPage({ viewport: { width: 400, height: 800 } }); await q.setContent('<body style="margin:0;background:#fff"><div style="position:absolute;left:60px;top:500px;width:120px;height:120px;background:#0a7d4f"></div>'); const f = path.join(tmp, "logo-inventado.png"); await q.screenshot({ path: f }); await q.close();
  const sube = async (file) => { const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click("#icvB [data-img]")]); await fc.setFiles(file); await p.waitForTimeout(400); };
  await abre(20, "Clases"); await sube(f); const col = (x, y) => p.$eval("#icvB canvas", (c, a) => [...c.getContext("2d").getImageData(a[0], a[1], 1, 1).data].slice(0, 3).join(), [x, y]);
  ok(await col(300, 300) === "10,125,79" && await col(70, 70) === "10,125,79" && await col(20, 20) === "255,255,255", "el logo, centrado y grande aunque en la foto estuviera en una esquina: " + await col(300, 300));
  const r = await p.locator("#icvB canvas").boundingBox(); await p.mouse.move(r.x + 150, r.y + 150); await p.mouse.down(); await p.mouse.move(r.x + 250, r.y + 150, { steps: 4 }); await p.mouse.up(); ok(await col(70, 300) === "255,255,255", "se mueve con el dedo");
  await p.click("#icvB [data-no]"); await p.waitForTimeout(150); ok(await ic(20) === "#gi-" + (await p.$eval("#sheet .icb use", (u) => u.getAttribute("href"))).slice(4), "«Cancelar» no cambia nada");
  await p.click("#sheet .icb"); await p.waitForTimeout(150); await sube(f); await p.click("#icvB [data-si]"); await p.waitForTimeout(250); await cierraH(); ok(/^data:image\/(webp|jpeg)/.test(await p.$eval('.cd[data-d="20"] img', (i) => i.src)) && await p.$eval('.cd[data-d="20"] img', (i) => i.naturalWidth === 96 && i.src.length < 30000), "su logo, pequeño, en el calendario");
  const malo = path.join(tmp, "no-es.png"); fs.writeFileSync(malo, "hola"); await abre(20, "Clases"); await sube(malo); ok(/No se puede abrir/.test(await p.textContent("#toast")) && await p.evaluate(() => icv.contains(document.getElementById("toast"))), "un archivo que no es una imagen lo dice"); await p.click("#icvX"); await p.waitForTimeout(150); await cierraH();
  // se recuerda y va en la copia
  await p.waitForTimeout(300); await p.reload(); await login(p); await reveal(p); await p.waitForTimeout(300); ok(await ic(22) === "#m-basicfit" && await ic(2) === "#gi-gift" && await ic(9) === "#m-prime" && await ic(20) === "data:image/webp", "se recuerda al volver a entrar");
  await p.click("[data-settings]"); await p.waitForTimeout(200); const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exportBtn").then(async () => { await p.waitForTimeout(200); const s = p.locator("#sheet[open] button[type=submit]"); if (await s.count()) await s.click(); })]); const bk = path.join(tmp, "iconos.json"); await dl.saveAs(bk);
  ok(!/basicfit|data:image/.test(fs.readFileSync(bk, "utf8")), "en la copia no se lee"); await p.click("#setvX"); await p.waitForTimeout(150);
  const v = await page(b, o); await login(v); await importa(v, (await require("./bkdec.cjs")(JSON.parse(fs.readFileSync(bk, "utf8")), PW)).data); await reveal(v); await tab(v, "gastos"); await v.waitForTimeout(300); ok(await ic(22, v) === "#m-basicfit" && await ic(20, v) === "data:image/webp" && await ic(9, v) === "#m-prime", "la copia se los lleva a otro móvil");
  // quitarlo
  await abre(22, "Gimnasio"); await p.click("#icvB [data-def]"); await p.waitForTimeout(200); await cierraH(); ok(/^#gi-/.test(await ic(22)), "«Quitarlo» vuelve al de siempre");
  await abre(20, "Clases"); await p.click("#icvB [data-def]"); await p.waitForTimeout(200); await cierraH(); ok(/^#gi-/.test(await ic(20)), "también en un recurrente");
  // una copia retocada no mete nada raro
  const w = await page(b, o); d.gIco = { mercadona: "data:image/svg+xml;base64,PHN2Zz4=", "gimnasio ejemplo": 'm:x"><img src=x onerror=alert(1)>', simyo: "https://ejemplo.invalid/a.png" }; await login(w); await importa(w, d); await reveal(w); await tab(w, "gastos"); await w.waitForTimeout(300);
  ok(await ic(7, w) === "#m-simyo" && /^#gi-/.test(await ic(2, w)) && await w.locator("#gCal img").count() === 0, "solo se aceptan logos de la app, iconos e imágenes pequeñas");
  ok(!pide.some((u) => /simyo|basic|amazon|clearbit|favicon|icons/i.test(u)), "no se pide ningún logo por internet");
  await done(b, [p, v, w]);
})();
