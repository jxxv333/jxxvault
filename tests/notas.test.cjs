// Notas a boli en el ticket del día: una sola, y solo si ese día hubo algo que contar. Diciembre de 2026, con datos inventados.
const { ok, browser, page, login, reveal, tab, anio, importa, done } = require("./lib.cjs");
(async () => {
  const b = await browser(), p = await page(b, { hoy: "2026-12-31T20:00:00" }), d = anio();
  const g = (x, desc, amt, o) => d.gastos.push(Object.assign({ id: "k" + d.gastos.length, d: x, desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o || {}));
  d.gastos = d.gastos.filter((x) => !(x.d === "2026-12-05"));
  g("2026-12-05", "Telefonía Ejemplo", 23, { cat: "hogar" });                                                       // costaba 20
  g("2026-12-07", "Parking Centro", 12.4, { cat: "trans" }); g("2026-12-07", "Parking Centro", 12.4, { cat: "trans" });  // dos veces el mismo día
  g("2026-12-12", "Museo Inventado", 11, { cat: "ocio" });                                        // la primera vez
  g("2026-12-18", "Taller Inventado", 310, { cat: "trans" });                                     // lo más caro
  g("2026-12-19", "Zapatería Prueba", 35, { cat: "compras", k: "in", t: "CARD_REFUND", amt: 35 });
  g("2026-12-31", "Panadería Sol", 2.1, { cat: "super" });
  g("2026-12-14", "Restaurantes y bares", 21, { id: "mvago", t: "MANUAL", cat: "rest" });         // apuntado solo con la categoría
  d.gLim = 1170;
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(400);
  const dia = async (n) => { await p.focus("#mDesl"); const v = () => p.evaluate(() => +mDesl.getAttribute("aria-valuenow")); let a = await v(); while (a !== n) { await p.keyboard.press(a > n ? "ArrowLeft" : "ArrowRight"); const z = await v(); if (z === a) break; a = z; } await p.waitForTimeout(60);
    return p.evaluate(() => { const T = document.getElementById("mTkt"), q = T.querySelector(".boli"), a = T.querySelector(".aro"); return { t: q ? q.textContent : "", n: T.querySelectorAll(".boli").length, aro: a ? a.closest("button").querySelector(".n").textContent : "", raya: !!T.querySelector(".raya"), dia: T.querySelector(".tk-h b").textContent }; }); };
  let r = await dia(5); ok(/^Ha subido 3\s€$/.test(r.t) && r.aro === "Telefonía Ejemplo", "un cobro fijo que sube: " + JSON.stringify(r));
  r = await dia(7); ok(r.t === "¿Te lo han cobrado dos veces?" && r.aro === "Parking Centro", "dos cobros iguales: " + r.t);
  r = await dia(12); ok(r.t === "Primera vez en Museo Inventado", "la primera vez: " + r.t);
  r = await dia(14); ok(!/Primera vez|récord/.test(r.t), "apuntado solo con la categoría, no hay «primera vez»: " + (r.t || "nada"));
  r = await dia(18); ok(r.t === "Aquí pasaste el límite" && r.raya && !r.aro, "el día que se pasa el límite, subrayado: " + r.t);
  r = await dia(28); ok(r.t === "Día de cobro", "el día de la nómina: " + r.t);
  r = await dia(30); ok(/^(Tres|Cuatro|Cinco|Seis) días sin soltar un euro$/.test(r.t), "una racha sin gastar: " + r.t);
  r = await dia(31); ok(!r.t && /^Hoy/.test(r.dia), "un día normal no lleva nota: " + JSON.stringify(r));
  let con = 0; for (let i = 1; i <= 31; i++) { r = await dia(i); if (r.t) con++; if (r.n > 1) ok(false, "más de una nota el día " + i); } ok(con >= 6 && con <= 20, "no todos los días tienen nota: " + con + " de 31");
  // con los importes ocultos no hay cifras en la nota
  await p.click("#privBtn"); await p.waitForTimeout(300); r = await dia(5); ok(r.t === "Ha subido", "con los importes ocultos, sin cifras: " + r.t);
  await done(b, [p]);
})();
