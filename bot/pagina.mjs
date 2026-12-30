import * as M from "./motor.mjs";
import * as red from "./fuentes.mjs";
import * as B from "./bolsa.mjs";

const $ = (i) => document.getElementById(i), CLAVES = { cripto: "botCriptos.v1", bolsa: "botBolsa.v1" }, clave = () => CLAVES[$("bot").value], ENERO = Date.UTC(2023, 0, 16);
const dec = (x, d) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" });
const usd = (x) => (x < 0 ? "-$" : "$") + dec(Math.abs(x), 2), gan = (x) => (x > 0 ? "+" : "") + usd(x);
const pct = (x, d = 0) => dec(x * 100, d) + "%", mas = (x, d = 1) => (x > 0 ? "+" : "") + pct(x, d);
const precio = (x) => "$" + (x >= 100 ? dec(x, 2) : x.toLocaleString("es-ES", { maximumSignificantDigits: 4 }));
const fecha = (t) => new Date(t).toLocaleString("es-ES", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const signo = (x) => (x > 0 ? "up" : x < 0 ? "down" : "");
const NS = "http://www.w3.org/2000/svg", sv = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };

const leer = () => { try { const x = JSON.parse(localStorage.getItem(clave())); return x?.inicio > 0 && x.capital > 0 ? x : null; } catch { return null; } };
let turno = 0, vista = null, nOps = 15; const cache = new Map();

// series: [[t, v1, v2...]]; marcas: [{t, v, cls, txt}]
function grafico(caja, series, { nombres, fmt, marcas = [], titulo }) {
  const W = caja.clientWidth || 320, H = 200, g = sv("svg", { class: "g", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": titulo }), globo = el("div", null, "globo"); globo.hidden = true;
  const val = series.flatMap((p) => p.slice(1)).concat(marcas.map((m) => m.v)); let lo = Math.min(...val), hi = Math.max(...val); const pad = (hi - lo) * 0.08 || hi * 0.02; lo = Math.max(0, lo - pad); hi += pad;
  const t0 = series[0][0], t1 = series.at(-1)[0], x = (t) => 58 + (t - t0) / (t1 - t0 || 1) * (W - 68), y = (v) => 10 + (hi - v) / (hi - lo) * (H - 36);
  for (let i = 0; i < 3; i++) { const v = lo + (hi - lo) * i / 2; g.append(sv("line", { x1: 58, x2: W - 10, y1: y(v), y2: y(v), class: "eje" }), sv("text", { x: 52, y: y(v) + 4, "text-anchor": "end" }, fmt(v))); }
  const f = (t) => new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "2-digit" });
  g.append(sv("text", { x: 58, y: H - 4 }, f(t0)), sv("text", { x: W - 10, y: H - 4, "text-anchor": "end" }, f(t1)));
  for (let k = series[0].length - 1; k; k--) g.append(sv("path", { class: "l" + k, d: series.map((p, i) => (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[k]).toFixed(1)).join("") }));
  for (const m of marcas) { const izq = x(m.t) > W - 70; g.append(sv("circle", { cx: x(m.t), cy: y(m.v), r: 6, class: m.cls }), sv("text", { x: x(m.t) + (izq ? -10 : 10), y: Math.max(12, y(m.v) - 8), "text-anchor": izq ? "end" : "start" }, m.txt)); }
  const cruz = sv("line", { y1: 10, y2: H - 26, class: "cruz", visibility: "hidden" }); g.append(cruz);
  g.addEventListener("pointermove", (ev) => {
    const px = ev.clientX - g.getBoundingClientRect().left, p = series.reduce((a, b) => (Math.abs(x(b[0]) - px) < Math.abs(x(a[0]) - px) ? b : a)), X = x(p[0]);
    cruz.setAttribute("x1", X); cruz.setAttribute("x2", X); cruz.setAttribute("visibility", "visible");
    globo.textContent = [fecha(p[0]), ...nombres.map((n, i) => `${n} ${fmt(p[i + 1])}`)].join("\n"); globo.hidden = false;
    globo.style.left = Math.min(W - globo.offsetWidth, Math.max(0, X - globo.offsetWidth / 2)) + "px";
  });
  g.addEventListener("pointerleave", () => { globo.hidden = true; cruz.setAttribute("visibility", "hidden"); });
  caja.replaceChildren(g, globo);
}

function filaOp(o) {
  const li = el("li", null, "op"), b = el("button"), i = el("span", o.sim), d = el("b", o.t1 ? gan(o.g) : "Abierta", o.t1 ? signo(o.g) : ""); b.type = "button"; b.setAttribute("aria-expanded", "false");
  i.append(el("small", `Compró ${usd(o.usd)} a ${precio(o.p0)} · ${fecha(o.t0)}`), el("small", "Porque " + (o.porque || M.ESTRATEGIAS[o.k].compra)));
  if (o.t1) { i.append(el("small", `Vendió a ${precio(o.p1)} · ${fecha(o.t1)}`), el("small", "Motivo: " + o.motivo)); d.append(el("small", mas(o.g / o.usd))); }
  b.append(i, d); li.append(b);
  b.onclick = () => {
    const ya = li.querySelector(".marco"); b.setAttribute("aria-expanded", String(!ya)); if (ya) return ya.remove();
    const fin = o.t1 || vista.b.t, largo = Math.max(vista.paso * 12, fin - o.t0), s = vista.serie(o.sim).filter((v) => v[0] >= o.t0 - Math.max(vista.paso * 30, largo * 0.4) && v[0] <= fin + Math.max(vista.paso * 12, largo * 0.3));
    const caja = el("div", null, "marco"); li.append(caja);
    grafico(caja, s, { nombres: [o.sim], fmt: precio, titulo: `Precio de ${o.sim} con la compra y la venta`, marcas: [{ t: Math.max(o.t0, s[0][0]), v: o.p0, cls: "compra", txt: "Compra" }, ...(o.t1 ? [{ t: Math.min(o.t1, s.at(-1)[0]), v: o.p1, cls: "venta", txt: "Venta" }] : [])] });
  };
  return li;
}

function pintarOps() {
  const ops = [...vista.b.ops].reverse();
  $("ops").replaceChildren(...(ops.length ? ops.slice(0, nOps).map(filaOp) : [el("li", "Todavía no ha comprado nada.", "nota")]));
  $("mas").hidden = ops.length <= nOps;
}
$("mas").onclick = () => { nOps += 30; pintarOps(); };

function pintar() {
  const { b, btc, cesta, capital, vivo, desde, ref, cripto } = vista, cur = b.curva, s = M.resumen(b.ops, cur, capital), hay = cur.length > 1;
  const sb = M.resumen([], btc, capital), sc = M.resumen([], cesta, capital), g = s.eq - capital, dias = (b.t - desde) / M.DIA;
  $("ley2").textContent = ref.guardar; $("th2").textContent = ref.n; $("th3").textContent = ref.n3;
  $("todo").hidden = $("sAhora").hidden = $("sOps").hidden = false;
  $("eq").textContent = usd(s.eq); $("eqg").textContent = `${gan(g)} (${mas(g / capital)})`; $("eqg").className = signo(g);
  $("veredicto").textContent = vivo && dias < 90 || vivo && cripto && s.ops < 30 ? `Aún es pronto para juzgarlo: ${Math.max(0, Math.floor(dias))} de 90 días${cripto ? ` y ${s.ops} de 30 operaciones` : ""}.`
    : g <= 0 ? `Pierde dinero en este periodo${s.eq > sb.eq ? `, aunque menos que ${ref.el}.` : ` y le va peor que ${ref.al}.`}` : s.eq > sb.eq ? `Gana dinero y supera ${ref.al} en este periodo.` : `Gana dinero, pero habrías ganado más comprando ${ref.el} y guardándolo.`;
  if (hay) { const paso = Math.ceil(cur.length / 400); grafico($("graf"), cur.map((p, i) => [p[0], p[1], btc[i][1]]).filter((_, i, a) => i % paso === 0 || i === a.length - 1), { nombres: ["El bot", ref.n], fmt: (v) => "$" + dec(v, 0), titulo: `Dinero del bot frente a ${ref.el}; los valores están en la tabla` }); }
  else $("graf").replaceChildren(el("p", cripto ? "El gráfico aparece tras las primeras 8 horas." : "El gráfico aparece tras dos cierres de bolsa.", "nota"));
  const o = (x, f) => (x == null ? "–" : f(x)), fila = (n, v) => { const tr = el("tr"); tr.append(el("td", n), ...v.map((x) => el("td", x))); return tr; };
  $("tabla").replaceChildren(fila("Dinero final", [s, sb, sc].map((x) => usd(x.eq))), fila("Resultado", [s, sb, sc].map((x) => mas(x.eq / capital - 1))), fila("Peor caída", [s, sb, sc].map((x) => pct(-x.caida || 0))),
    fila("Operaciones cerradas", [s.ops, "–", "–"]), fila("Aciertos", [o(s.aciertos, pct), "–", "–"]), fila("Media al ganar", [o(s.mediaGana, usd), "–", "–"]), fila("Media al perder", [o(s.mediaPierde, usd), "–", "–"]));

  (cripto ? ahoraCripto : ahoraBolsa)();
  pintarOps();
}

function ahoraCripto() {
  const { b, ahoraPx } = vista, est = b.k >= 0 ? M.ESTRATEGIAS[b.k].nombre : null;
  $("ahora").textContent = (!b.alza ? "No compra: bitcoin está en tendencia bajista y el bot espera con el dinero quieto." : !est ? "No compra: ninguna de sus tres estrategias ha ganado en los últimos 90 días." : `Busca compras con la estrategia «${est}», la que mejor ha ido en los últimos 90 días.`)
    + (b.pend.length ? ` Va a comprar ${b.pend.map((q) => q.m.sim).join(", ")}.` : "") + ` Vuelve a decidir a las ${new Date(b.t + M.H4).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}.`;
  $("pos").replaceChildren(...(b.pos.length ? b.pos.map((p) => { const px = ahoraPx[p.m.sim] || p.ult, y = p.uds * px * (1 - b.r.comision - b.r.deslizamiento) - p.op.usd, li = el("li"), i = el("span", p.m.sim); i.append(el("small", `${usd(p.op.usd)} desde ${fecha(p.op.t0)}`), el("small", `Ahora ${precio(px)} · vende si baja a ${precio(p.stop)}`)); li.append(i, el("b", gan(y), signo(y))); return li; }) : [el("li", "No tiene ninguna cripto comprada.", "nota")]));
}
function ahoraBolsa() {
  const { b } = vista, viejo = Date.now() - b.t > 5 * B.DIA, dist = pct(Math.abs(b.margen), 1);
  $("ahora").textContent = (b.dentro ? `Quiere estar dentro del Nasdaq-100: el S&P 500 está un ${dist} por encima de su media de 100 días. Venderá si la pierde.` : `Quiere estar fuera, en efectivo: el S&P 500 está un ${dist} por debajo de su media de 100 días. Comprará si la recupera.`)
    + ` Último cierre: ${new Date(b.t).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}.` + (viejo ? " Ojo: faltan cierres recientes porque el robot de datos del repositorio no se ha ejecutado." : "");
  if (!b.pos) return $("pos").replaceChildren(el("li", "Ahora no tiene nada comprado.", "nota"));
  const y = b.curva.at(-1)[1] - b.pos.op.usd, li = el("li"), i = el("span", "QQQ (Nasdaq-100)"); i.append(el("small", `${usd(b.pos.op.usd)} desde ${fecha(b.pos.op.t0)}`)); li.append(i, el("b", gan(y), signo(y))); $("pos").replaceChildren(li);
}

async function comparaAzar(id) {
  const { P, b, desde, capital, vivo } = vista; $("azar").textContent = "";
  if (!vista.cripto || vivo || b.ops.length < 20) return;
  $("azar").textContent = "Comparando con bots que compran al azar…";
  const res = [], una = (prob, semilla) => M.correrAzar(P, { capital, desde, prob, semilla });
  let prob = 0.004; for (let i = 0; i < 4; i++) { await new Promise((ok) => setTimeout(ok)); prob = Math.min(0.5, prob * b.ops.length / Math.max(1, una(prob, 900 + i).ops)); }
  for (let i = 0; i < 100; i++) { if (i % 5 === 0) { await new Promise((ok) => setTimeout(ok)); if (id !== turno) return; } res.push(una(prob, i + 1).eq); }
  res.sort((x, y) => x - y);
  $("azar").textContent = `De 100 bots que compran al azar con el mismo control de riesgo, este gana a ${res.filter((x) => x < b.eq).length}. El bot al azar típico acaba con ${usd(res[50])}.`;
}

async function cargar(silencio) {
  const id = ++turno, prueba = leer(), modo = $("periodo").value, vivo = modo === "vivo", cripto = $("bot").value === "cripto";
  pintarReglas(cripto);
  $("empezar").hidden = !vivo || !!prueba; $("borrar").hidden = !vivo || !prueba; $("capital").disabled = vivo && !!prueba;
  if (vivo && prueba) $("capital").value = String(prueba.capital);
  if (vivo && !prueba) { vista = null; $("todo").hidden = $("sAhora").hidden = $("sOps").hidden = true; $("estado").textContent = `Elige el dinero ficticio y empieza. El bot decide solo ${$("bot").value === "cripto" ? "cada 4 horas" : "al cierre de cada día de bolsa"}. Puedes cerrar la página: al volver verás todo lo que ha hecho.`; return; }
  if (!silencio) { $("estado").textContent = "Descargando precios…"; $("todo").hidden = $("sAhora").hidden = $("sOps").hidden = true; }
  try {
    if (!cripto) {
      const f = await red.bolsa(); if (id !== turno) return;
      const D = B.unir(f.base, f.spy, f.qqq), capital = vivo ? prueba.capital : +$("capital").value, desde = vivo ? prueba.inicio : modo === "todo" ? Date.UTC(2007, 0, 1) : Date.now() - modo * M.DIA, b = B.correrBolsa(D, { capital, desde });
      vista = { b, capital, desde, vivo, cripto, btc: b.nasdaq, cesta: b.sp, paso: M.DIA, serie: () => D.t.map((t, i) => [t, D.QQQ[i]]), ref: { n: "Nasdaq", n3: "S&P 500", el: "el Nasdaq-100", al: "al Nasdaq-100", guardar: "Comprar el Nasdaq-100 y guardar" } };
      $("estado").textContent = vivo ? `Tu prueba empezó el ${fecha(prueba.inicio)}.` : "Esto es una simulación con precios pasados, dividendos incluidos.";
      pintar(); $("azar").textContent = ""; return;
    }
    const cierre = Math.floor(Date.now() / M.H4) * M.H4, capital = vivo ? prueba.capital : +$("capital").value;
    const desde = vivo ? prueba.inicio : modo === "todo" ? ENERO : cierre - modo * M.DIA, ini = Math.floor((desde - M.PREVIO) / M.H4) * M.H4, llave = ini + ":" + cierre;
    let P = cache.get(llave), ahoraPx = {};
    if (!P || vivo) {
      const datos = await red.todas(ini, Date.now()); if (id !== turno) return;
      for (const k in datos) { if (Date.now() - datos[k].at(-1)?.[0] < 2 * M.H4) ahoraPx[k] = datos[k].at(-1)[4]; datos[k] = datos[k].filter((v) => v[0] < cierre); }
      if (!datos.BTC.length) throw new Error("no hay datos de bitcoin");
      P = M.preparar(datos); cache.clear(); cache.set(llave, P);
    }
    const b = M.correr(P, { capital, desde });
    vista = { P, b, capital, desde, vivo, ahoraPx, cripto, paso: M.H4, ref: { n: "Bitcoin", n3: "Las 24", el: "bitcoin", al: "a bitcoin", guardar: "Comprar bitcoin y guardar" }, serie: (s) => [...P.m[s].c].map((c, j) => [P.t0 + (j + 1) * M.H4, c]).filter((v) => v[1] > 0), btc: M.comprarYGuardar(P, ["BTC"], { capital, desde }), cesta: M.comprarYGuardar(P, Object.keys(P.m), { capital, desde }) };
    $("estado").textContent = vivo ? `Tu prueba empezó el ${fecha(prueba.inicio)}.` : "Esto es una simulación con precios pasados: lo que habría hecho el bot, decidiendo cada vez solo con lo que se sabía entonces.";
    pintar(); if (!silencio || !vivo) comparaAzar(id);
  } catch (e) { if (id === turno) $("estado").textContent = "No se han podido leer los precios (" + e.message + "). Prueba de nuevo en un rato."; }
}
const cambiar = () => { nOps = 15; cargar(); };
$("bot").onchange = $("periodo").onchange = $("capital").onchange = cambiar;
$("empezar").onclick = () => { try { localStorage.setItem(clave(), JSON.stringify({ inicio: Date.now(), capital: +$("capital").value })); } catch { $("estado").textContent = "Este navegador no deja guardar la prueba."; return; } cambiar(); };
$("borrar").onclick = () => { if (confirm("¿Borrar tu prueba y empezar de cero?")) { localStorage.removeItem(clave()); cambiar(); } };
let ult = Date.now(); const refrescar = () => { if (document.visibilityState === "visible" && $("periodo").value === "vivo" && leer() && Date.now() - ult > 5 * 60e3) { ult = Date.now(); cargar(true); } };
document.addEventListener("visibilitychange", refrescar); setInterval(refrescar, 60e3);
let ancho = innerWidth; addEventListener("resize", () => { if (vista && innerWidth !== ancho) { ancho = innerWidth; pintar(); } });

const R = M.REGLAS;
function pintarReglas(cripto) { $("reglas").replaceChildren(...(cripto ? ["Vigila 24 criptos grandes y revisa todas cada 4 horas.",
  "Tiene tres formas de comprar: cuando una supera su máximo de 10 días, cuando empieza una tendencia de subida y cuando se recupera de una caída fuerte.",
  "Las tres practican siempre en segundo plano. Cada lunes el bot elige la que mejor ha ido en los últimos 90 días. Si ninguna gana, no compra.",
  "Tampoco compra mientras bitcoin esté en tendencia bajista.",
  `Arriesga alrededor del ${pct(R.riesgo)} del dinero en cada compra, con un máximo del ${pct(R.maxPorOperacion)} por cripto y ${R.maxPosiciones} a la vez.`,
  "Cada compra lleva un stop que va subiendo con el precio para proteger la ganancia.",
  `Paga un ${pct(R.comision, 2)} de comisión y un ${pct(R.deslizamiento, 2)} de deslizamiento al comprar y al vender.`] : [
  "Compra el Nasdaq-100 (las 100 grandes tecnológicas y similares) cuando el S&P 500 cierra por encima de su media de 100 días.",
  "Vende todo y espera en efectivo cuando el S&P 500 cierra por debajo.",
  "Decide con el cierre de un día y ejecuta al cierre del siguiente.",
  `Paga un ${pct(B.COSTE, 2)} por compra y por venta. No cuenta impuestos ni el cambio entre euros y dólares.`]).map((t) => el("li", t))); }
cargar();
