import * as M from "./motor.mjs";
import * as red from "./fuentes.mjs";
import { crearCiclo, CADA } from "./ciclo.mjs";

const $ = (i) => document.getElementById(i), CLAVE = "simMemecoins.v1";
const usd = (x) => (x < 0 ? "-$" : "$") + Math.abs(x).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gan = (x) => (x > 0 ? "+" : "") + usd(x);
const pct = (x, d = 0) => (x * 100).toLocaleString("es-ES", { maximumFractionDigits: d }) + "%";
// Todo texto entra con textContent: nunca se interpreta HTML que venga de fuera.
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const signo = (x) => (x > 0 ? "up" : x < 0 ? "down" : "");

function leer() { try { const s = JSON.parse(localStorage.getItem(CLAVE)); return s?.v === 1 ? s : null; } catch { return null; } }
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(s)); return true; } catch { return false; } }
let s = leer(), paso = null, activo = false, temporizador = 0, soltar = null, pantalla = null, ultimaOk = 0;

function filaTabla(n, v) { const tr = el("tr"); tr.append(el("td", n), ...v.map((x) => el("td", x))); return tr; }
function pintar() {
  const v = s || M.nuevo(Date.now()), r = v.r, e = M.resumen(v.est, r), c = M.resumen(v.ctl, r), sol = M.valorSol(v), g = e.eq - r.capital;
  $("veredicto").textContent = s ? M.veredicto(v).txt : "Pulsa Empezar. El bot buscará pares nuevos y operará con $200 ficticios a precios reales.";
  $("eq").textContent = usd(e.eq);
  $("eqg").textContent = `${gan(g)} (${pct(g / r.capital, 1)})`; $("eqg").className = signo(g);
  $("marcha").textContent = activo ? "Pausar" : s ? "Continuar" : "Empezar";
  $("copiar").hidden = $("borrar").hidden = !s;
  $("estado").textContent = activo ? (ultimaOk ? "En marcha. Última lectura: " + new Date(ultimaOk).toLocaleTimeString("es-ES") + ". Deja esta pantalla abierta y el móvil cargando." : "Conectando…") : s ? "En pausa. Mientras está parado nadie vigila los stops." : "";
  const o = (x, f) => (x == null ? "–" : f(x));
  $("tabla").replaceChildren(
    filaTabla("Dinero", [usd(e.eq), usd(c.eq), usd(sol)]), filaTabla("Operaciones", [e.ops, c.ops, "–"]),
    filaTabla("Aciertos", [o(e.aciertos, pct), o(c.aciertos, pct), "–"]), filaTabla("Media al ganar", [o(e.mediaGana, usd), o(c.mediaGana, usd), "–"]),
    filaTabla("Media al perder", [o(e.mediaPierde, usd), o(c.mediaPierde, usd), "–"]), filaTabla("Sin la mejor operación", [usd(e.sinMejor), usd(c.sinMejor), "–"]),
    filaTabla("Costes pagados", [usd(e.costes), usd(c.costes), "–"]), filaTabla("Compras fallidas", [e.fallidas, c.fallidas, "–"]));
  const m = v.embudo;
  $("embudo").textContent = `Pares encontrados: ${m.vistos}. Señales comprobadas: ${m.senales}. Vetadas por riesgo: ${m.vetados}. Intentos sin poder comprobar el riesgo: ${m.sinVerificar}. Interrupciones: ${v.huecos}.`;
  const item = (a, b, d, cls) => { const li = el("li"), x = el("span", a); x.append(el("small", b)); li.append(x, el("b", d, cls)); return li; };
  const nada = (t) => el("li", t, "nota");
  $("pos").replaceChildren(...(v.est.pos.length ? v.est.pos.map((p) => { const y = M.valorVenta(p, r) - p.usd; return item(p.sim, `${usd(p.usd)} · ${Math.round((v.ultimo - p.t0) / M.MIN)} min`, gan(y), signo(y)); }) : [nada("Ninguna")]));
  $("hist").replaceChildren(...(v.est.hist.length ? v.est.hist.slice(-20).reverse().map((h) => item(h.sim, `${usd(h.usd)} · ${h.motivo}${h.hueco ? " · con interrupción" : ""} · ${new Date(h.t1).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`, gan(h.g), signo(h.g))) : [nada("Todavía ninguna")]));
  $("reglas").replaceChildren(...[
    `Capital ficticio de ${usd(r.capital)}; como mucho el ${pct(r.maxPorOperacion)} por operación y ${r.maxPosiciones} a la vez.`,
    `Solo pares con ${usd(r.liqMin)} o más de liquidez y entre 10 minutos y 24 horas de vida.`,
    `Entra si el volumen de 5 minutos es ${r.aceleracion} veces el habitual, el precio sube y hay más compras que ventas.`,
    "RugCheck veta los tokens con riesgo grave. Si no responde, no se entra.",
    `Vende al caer un ${pct(-r.stop)}, al perder un ${pct(r.trailing)} desde el máximo tras ganar un ${pct(r.activaTrailing)}, o a las 2 horas.`,
    `Con un ${pct(r.perdidaDiaria)} de pérdida en el día deja de abrir hasta el siguiente.`,
    `Cada lado paga un ${pct(r.comision)} de comisión, un ${pct(r.deslizamiento)} de deslizamiento, ${usd(r.red)} de red y el impacto de la orden.`,
    `Las órdenes se ejecutan una lectura después (unos 30 segundos) y el ${pct(r.fallaVenta)} de las ventas falla y se repite.`].map((t) => el("li", t)));
  grafico(v);
}

const NS = "http://www.w3.org/2000/svg";
const sv = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
let geo = null;
function grafico(v) {
  const g = $("graf"), W = g.clientWidth || 320, H = 200, d = v.curva;
  g.setAttribute("viewBox", `0 0 ${W} ${H}`);
  if (d.length < 2) { geo = null; g.replaceChildren(sv("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "El gráfico aparece a los 5 minutos")); return; }
  const val = d.flatMap((p) => p.slice(1)); let lo = Math.min(...val), hi = Math.max(...val); const pad = Math.max(2, (hi - lo) * 0.08); lo = Math.max(0, lo - pad); hi += pad;
  const t0 = d[0][0], t1 = d.at(-1)[0], x = (t) => 46 + (t - t0) / (t1 - t0) * (W - 54), y = (n) => 10 + (hi - n) / (hi - lo) * (H - 36), out = [];
  for (let i = 0; i < 3; i++) { const n = lo + (hi - lo) * i / 2; out.push(sv("line", { x1: 46, x2: W - 8, y1: y(n), y2: y(n), class: "eje" }), sv("text", { x: 40, y: y(n) + 4, "text-anchor": "end" }, "$" + Math.round(n).toLocaleString("es-ES"))); }
  const f = (t) => new Date(t).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  out.push(sv("text", { x: 46, y: H - 4 }, f(t0)), sv("text", { x: W - 8, y: H - 4, "text-anchor": "end" }, f(t1)));
  for (const k of [3, 2, 1]) out.push(sv("path", { class: "l" + k, d: d.map((p, i) => (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[k]).toFixed(1)).join("") }));
  const cruz = sv("line", { y1: 10, y2: H - 26, class: "cruz", visibility: "hidden" }); out.push(cruz);
  g.replaceChildren(...out); geo = { d, x, W, cruz, f };
}
$("graf").addEventListener("pointermove", (ev) => {
  if (!geo) return;
  const px = ev.clientX - $("graf").getBoundingClientRect().left, p = geo.d.reduce((a, b) => (Math.abs(geo.x(b[0]) - px) < Math.abs(geo.x(a[0]) - px) ? b : a)), X = geo.x(p[0]);
  geo.cruz.setAttribute("x1", X); geo.cruz.setAttribute("x2", X); geo.cruz.setAttribute("visibility", "visible");
  const b = $("globo"); b.textContent = `${geo.f(p[0])}\nEl bot ${usd(p[1])}\nAl azar ${usd(p[2])}\nSOL ${usd(p[3])}`; b.hidden = false;
  b.style.left = Math.min(geo.W - b.offsetWidth, Math.max(0, X - b.offsetWidth / 2)) + "px";
});
$("graf").addEventListener("pointerleave", () => { $("globo").hidden = true; geo?.cruz.setAttribute("visibility", "hidden"); });

function avisar(t) { $("aviso").hidden = !t; $("aviso").textContent = t || ""; }
async function despierta() { try { if (activo && document.visibilityState === "visible") pantalla = await navigator.wakeLock?.request("screen"); } catch { /* el móvil decide */ } }
document.addEventListener("visibilitychange", despierta);

async function bucle() {
  if (!activo) return;
  let av = [], espera = CADA;
  try { av = (await paso()).avisos; ultimaOk = Date.now(); }
  catch (e) { av = ["No se han podido leer los precios (" + e.message + "). Se reintenta."]; espera = CADA * 2; }
  if (!s) return;
  if (!guardar()) av.push("No queda espacio para guardar la prueba en este dispositivo.");
  avisar(av.join(" ")); pintar();
  if (activo) temporizador = setTimeout(bucle, espera);
}
function parar() { activo = false; clearTimeout(temporizador); soltar?.(); soltar = null; pantalla?.release?.(); pantalla = null; pintar(); }
function arrancar() {
  s = leer() || M.nuevo(Date.now()); paso = crearCiclo(s, red); activo = true; ultimaOk = 0; avisar(""); pintar(); despierta(); bucle();
}
$("marcha").onclick = () => {
  if (activo) return parar();
  if (!navigator.locks) return arrancar();
  // Un solo motor a la vez, aunque haya dos pestañas abiertas.
  navigator.locks.request("simMemecoins", { ifAvailable: true }, (l) => {
    if (!l) { avisar("Ya está en marcha en otra pestaña."); return; }
    return new Promise((ok) => { soltar = ok; arrancar(); });
  });
};
$("borrar").onclick = () => { if (confirm("¿Borrar esta prueba y empezar de cero?")) { if (activo) parar(); localStorage.removeItem(CLAVE); s = null; avisar(""); pintar(); } };
$("copiar").onclick = async () => {
  const { vigilados, ...reg } = s;
  try { await navigator.clipboard.writeText(JSON.stringify(reg)); $("copiar").textContent = "Copiado"; } catch { $("copiar").textContent = "No se pudo copiar"; }
  setTimeout(() => { $("copiar").textContent = "Copiar registro"; }, 1800);
};

// Laboratorio
const MANDOS = { acierto: ["Operaciones que aciertan", 0.05, 0.95, 0.01], gana: ["Ganancia media al acertar", 0.1, 4, 0.05], pierde: ["Pérdida al fallar", 0.05, 0.6, 0.01], estafa: ["Estafas que se cuelan (-95%)", 0, 0.3, 0.01], coste: ["Costes por operación completa", 0, 0.15, 0.005] };
const PRE = { prudente: { acierto: 0.35, gana: 0.6, pierde: 0.24, estafa: 0.05, coste: 0.045 }, post: { acierto: 0.82, gana: 2.25, pierde: 0.18, estafa: 0, coste: 0 } };
let lab = { ...PRE.prudente };
function pintarLab() {
  for (const k in MANDOS) { $("m-" + k).value = lab[k]; $("o-" + k).textContent = pct(lab[k], 1); }
  const r = M.laboratorio(lab);
  const cif = [["Noche típica (mediana)", usd(r.mediana)], ["Noches que acaban perdiendo", pct(r.pierde, 1)], ["Noches que doblan el dinero", pct(r.dobla, 2)], ["Llegan a los $5.285 del post", r.post ? pct(r.post, 2) : "0 de 20.000"], ["Una de las peores (5%)", usd(r.p5)], ["Una de las mejores (5%)", usd(r.p95)]];
  $("lab").replaceChildren(...cif.map(([a, b]) => { const d = el("div"); d.append(el("dt", a), el("dd", b)); return d; }));
}
for (const k in MANDOS) {
  const [n, min, max, step] = MANDOS[k], l = el("label"), o = el("output"), i = el("input"); o.id = "o-" + k;
  Object.assign(i, { type: "range", id: "m-" + k, min, max, step }); i.oninput = () => { lab[k] = +i.value; pintarLab(); };
  l.append(el("span", n), o, i); $("mandos").append(l);
}
document.querySelectorAll("[data-lab]").forEach((b) => { b.onclick = () => { lab = { ...PRE[b.dataset.lab] }; pintarLab(); }; });
addEventListener("resize", () => pintar());
pintar(); pintarLab();
