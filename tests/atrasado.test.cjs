// El extracto se ha quedado atrás (se trae a mano): lo que aún no se sabe no cuenta como «sin gastar». Las comparaciones, las medias y la previsión
// van con los días que se conocen, lo dice arriba y no da por atrasado un cobro que seguramente ya ha pasado.
const { anio, browser, cierra, done, importa, login, ok, page, reveal, tab } = require("./lib.cjs");
(async () => {
  const b = await browser(), ps = [], t = (p) => async (s) => ((await p.textContent(s)) || "").replace(/\s+/g, " ").trim();
  const ene = (d, desc, amt, o) => Object.assign({ id: "e" + d + desc, d: "2027-01-" + String(d).padStart(2, "0"), desc, amt, k: "out", ccy: "EUR", t: "CARD_PAYMENT" }, o || {});
  const datos = () => { const d = anio(); d.gLim = 1700;
    for (let m = 9; m <= 12; m++) d.gastos.push({ id: "g" + m, d: "2026-" + String(m).padStart(2, "0") + "-12", desc: "Gimnasio Ejemplo", amt: 30, k: "out", ccy: "EUR", t: "CARD_PAYMENT", cat: "salud" });
    d.gastos.push(ene(1, "Alquiler Inventado", 600, { t: "TRANSFER", cat: "hogar" }), ene(3, "Mercadona", 52), ene(5, "Telefonía Ejemplo", 20, { cat: "hogar" }), ene(6, "Cafetería Luna", 3.5), ene(8, "Mercadona", 24.5));
    d.gastos.sort((a, z) => a.d < z.d ? 1 : -1); d.income.push({ id: "n13", month: "2027-01", d: "2027-01-02", concept: "Nómina", amount: 1800, cur: "EUR" }); return d; };

  const hasta8 = { at: new Date("2027-01-09T10:00:00").getTime(), file: "x.csv", from: "2026-01-01", to: "2027-01-08", n: 9 };
  await Promise.all([
  // día 20, con el extracto hasta el 8
  (async () => { const p = await page(b, { hoy: "2027-01-20T18:00:00" }), d = datos(), T = t(p); d.gImp = hasta8;
  await login(p); await importa(p, d); await reveal(p); await tab(p, "gastos"); await p.waitForTimeout(400);
  ok(/Te quedan/.test(await T("#mStK")) && /hasta el 8 de enero/.test(await T("#mDia")), "arriba dice hasta dónde llega: " + await T("#mStS"));
  ok(/Faltan los gastos desde el 9 de enero/.test(await T("#mTraer")), "y lo que falta por traer");
  const st = await T("#gStats"); ok(/Frente al 8 de diciembre/.test(st), "se compara con los mismos días: " + st);
  const dif = +(st.match(/Frente al 8 de diciembre([−+-]?)(\d+)/) || [])[2]; ok(dif < 60, "sin la semana y media que falta: " + dif + " €");
  await p.click("#gDias"); await p.waitForTimeout(300); ok(/3 días sin gastar/.test(await T('#pgB [data-m="2027-01"]')), "los días sin traer no son días sin gastar: " + await T('#pgB [data-m="2027-01"]')); await cierra(p);
  ok(/Hasta el 8 de enero/.test(await T("#rCard")), "la racha llega hasta donde se sabe: " + await T("#rCard"));
  const gim = await p.$$eval("#gHojas .hoja", (l) => l.map((x) => x.textContent).find((x) => /Gimnasio/.test(x)) || ""); ok(/^feb/i.test(gim) && /12/.test(gim), "lo que tocaba el 12 ya se habrá cobrado: sale el de febrero (" + gim + ")");
  await p.click("#storyBtn"); await p.waitForTimeout(300); ok(/Enero, hasta el 8/.test(await T("#stBody")) && /a estas alturas/.test(await T("#stBody")), "las historias, también"); await p.click("#stX"); await p.waitForTimeout(200);
  await tab(p, "analisis"); await p.waitForTimeout(400); const c = await T('#cuads [data-q="meses"]'); ok(/en enero, hasta el 8/.test(c) && !/menos/.test(c), "el cuadro de gasto dice hasta cuándo: " + c);
  ok(/en enero/.test(await T('#cuads [data-q="ahorro"]')), "el ahorro, el de este mes: " + await T('#cuads [data-q="ahorro"]'));
  await p.click('#cuads [data-q="meses"]'); await p.waitForTimeout(400); ok(/que el 8 de diciembre/.test(await T("#pgB .chg")), "gasto por meses: " + await T("#pgB .chg")); await cierra(p); ps.push(p); })(),

  // el día 2 de enero, con diciembre traído hasta el 18: el mes no se da por entero
  (async () => { const q = await page(b, { hoy: "2027-01-02T10:00:00" }), e = datos(), Q = t(q); e.gastos = e.gastos.filter((g) => g.d <= "2026-12-18"); e.gImp = { at: new Date("2026-12-19T10:00:00").getTime(), file: "x.csv", from: "2026-01-01", to: "2026-12-18", n: 9 };
  await login(q); await importa(q, e); await reveal(q); await tab(q, "gastos"); await q.waitForTimeout(400); ok(/Aún sin traer del banco/.test(await Q("#mTkt")) && !/diciembre/.test(await Q("#mTkt")), "enero empieza con lo suyo: " + await Q("#mTkt"));
  await q.click("#gPrev"); await q.waitForTimeout(500); const k = await Q("#mTkt");
  ok(/Traer gastos desde el día 19/.test(k) && /Al bolsillode momento/.test(k) && !/más barato|menos que en/.test(k), "el cierre pide lo que falta y no saca conclusiones: " + k.slice(0, 120));
  await tab(q, "analisis"); await q.waitForTimeout(400); ok(/en enero/.test(await Q('#cuads [data-q="meses"]')) && /en enero/.test(await Q('#cuads [data-q="ahorro"]')) && !/diciembre/.test(await Q("#cuads")), "los cuadros, solo de enero: " + await Q('#cuads [data-q="meses"]'));
  await q.click('#cuads [data-q="meses"]'); await q.waitForTimeout(400); await q.click('#pgB .tms [data-j="4"]'); await q.waitForTimeout(300); ok(/faltan los gastos desde el 19/.test(await Q("#pgB .chg")), "y en gasto por meses: " + await Q("#pgB .chg")); await cierra(q); ps.push(q); })(),

  // quien empezó a mitad de noviembre: ese mes no cuenta en las medias ni para comparar
  (async () => { const r = await page(b, { hoy: "2027-01-02T10:00:00" }), f = datos(), R = t(r); f.gastos = f.gastos.filter((g) => g.d >= "2026-11-14" && g.d < "2027"); f.gImp = { at: new Date("2027-01-01T10:00:00").getTime(), file: "x.csv", from: "2026-11-14", to: "2026-12-31", n: 9 };
  await login(r); await importa(r, f); await reveal(r); await tab(r, "analisis"); await r.waitForTimeout(400); await r.click('#cuads [data-q="vida"]'); await r.waitForTimeout(400);
  const dic = f.gastos.filter((g) => g.d >= "2026-12").reduce((a, g) => a + g.amt, 0), meses = 6000 / dic; ok(new RegExp("^" + Math.floor(meses) + " meses").test(await R("#vdB")), "«Sin trabajar» sale de diciembre, no de medio noviembre: " + await R("#vdB") + " (" + meses.toFixed(1) + ")"); await cierra(r);
  await tab(r, "gastos"); await r.click("#gPrev"); await r.waitForTimeout(500); ok(!/que en noviembre/.test(await R("#mTkt")), "ni se compara con él: " + (await R("#mTkt")).slice(0, 100)); ps.push(r); })(),

  // quien dejó el extracto y apunta a mano casi a diario no ve avisos de que falte nada
  (async () => { const s = await page(b, { hoy: "2027-01-20T18:00:00" }), g = datos(), S = t(s); g.gastos = g.gastos.filter((x) => x.d <= "2027-01-08").concat([9, 10, 12, 13, 15, 16, 18, 20].map((n) => ene(n, "Bar Ejemplo", 6, { id: "m" + n, t: "MANUAL", cat: "rest" }))).sort((a, z) => a.d < z.d ? 1 : -1); g.gImp = hasta8;
  await login(s); await importa(s, g); await reveal(s); await tab(s, "gastos"); await s.waitForTimeout(400);
  ok(await s.isHidden("#mTraer") && /al día/.test(await S("#mDia")) && /Frente al 20 de diciembre/.test(await S("#gStats")), "apuntando a mano no falta nada: " + await S("#mDia")); ps.push(s); })(),
  ]);
  await done(b, ps);
})();
