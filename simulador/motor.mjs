// Motor del simulador. Dinero SIEMPRE ficticio: aquí no hay wallet, claves ni forma de enviar una orden.
// No toca la red ni el reloj: recibe los datos y la hora, así se puede probar.
export const MIN = 60e3, HORA = 60 * MIN, DIA = 24 * HORA;

export const REGLAS = {
  capital: 200,
  maxPorOperacion: 0.20,     // del patrimonio
  maxDeLiquidez: 0.01,       // la orden nunca supera el 1% de la liquidez del par
  maxPosiciones: 5,
  minOrden: 5,
  liqMin: 15000,             // $ de liquidez
  edadMin: 10 * MIN, edadMax: 24 * HORA,
  aceleracion: 3,            // volumen de 5 min frente a la media de la última hora
  volMin: 3000,              // $ negociados en 5 min
  stop: -0.18,
  activaTrailing: 0.40,      // desde +40%...
  trailing: 0.25,            // ...vende si cae un 25% desde el máximo
  maxDuracion: 2 * HORA,
  perdidaDiaria: 0.30,       // con -30% en el día no abre más hasta el siguiente
  // Costes, a propósito pesimistas
  comision: 0.01,            // por lado
  deslizamiento: 0.01,       // por lado, además del impacto de la propia orden
  red: 0.10,                 // $ por transacción, también si falla
  toleranciaCompra: 0.15,    // si el precio sube más que esto antes de ejecutar, la compra falla
  fallaVenta: 0.10,          // probabilidad de que una venta falle y haya que repetirla
  sinDatos: 10 * MIN,        // si el par desaparece este tiempo, se da por perdido
};

const cartera = (c) => ({ caja: c, pend: [], pos: [], hist: [], usados: {}, fallidas: 0, costes: 0, dia: null, frenos: 0 });
export function nuevo(ahora, reglas = {}) {
  const r = { ...REGLAS, ...reglas };
  return { v: 1, inicio: ahora, ultimo: ahora, r, est: cartera(r.capital), ctl: cartera(r.capital), sol0: null, sol: null,
    curva: [], embudo: { vistos: 0, senales: 0, vetados: 0, sinVerificar: 0 }, vigilados: {}, huecos: 0 };
}

// Producto constante: la mitad de la liquidez está en el lado de la moneda de pago.
const impacto = (v, liq) => (liq > 0 ? (liq / 2) * v / (liq / 2 + v) : 0);
export const bruto = (v, liq, r) => impacto(v, liq) * (1 - r.comision) * (1 - r.deslizamiento);
export const valorVenta = (p, r) => Math.max(0, bruto(p.tokens * p.precio, p.liq, r) - r.red);
export const patrimonio = (c, r) => c.caja + c.pend.reduce((s, x) => s + x.usd, 0) + c.pos.reduce((s, p) => s + valorVenta(p, r), 0);

export const pasaBase = (d, r, t) => d.precio > 0 && d.liq >= r.liqMin && d.creado > 0 && t - d.creado >= r.edadMin && t - d.creado <= r.edadMax;
export function aceleracion(d, t) {
  const min = Math.min(60, (t - d.creado) / MIN);
  if (min <= 5) return 0;
  const media = Math.max(0, d.vol1h - d.vol5) / (min - 5) * 5;
  return media > 0 ? d.vol5 / media : 0;
}
export const haySenal = (d, r, t) => pasaBase(d, r, t) && d.vol5 >= r.volMin && d.compras5 > d.ventas5 && d.cambio5 > 0 && aceleracion(d, t) >= r.aceleracion;

function cerrar(c, p, cobra, motivo, t) {
  c.caja += cobra;
  c.pos.splice(c.pos.indexOf(p), 1);
  c.hist.push({ sim: p.sim, t0: p.t0, t1: t, usd: p.usd, cobra, g: cobra - p.usd, motivo, hueco: !!p.hueco });
}

function gestionar(c, pares, r, t, rnd, hueco) {
  for (const o of c.pend.splice(0)) {                       // las compras se ejecutan un ciclo DESPUÉS de la señal
    const d = pares[o.par];
    if (hueco || !d || !(d.precio > 0) || d.liq < r.liqMin || d.precio > o.precio * (1 + r.toleranciaCompra)) {
      c.caja += o.usd - r.red; c.costes += r.red; c.fallidas++; continue;
    }
    const neto = bruto(o.usd - r.red, d.liq, r);
    c.costes += o.usd - neto;
    c.pos.push({ par: o.par, sim: d.sim, usd: o.usd, tokens: neto / d.precio, entrada: d.precio, precio: d.precio, max: d.precio, liq: d.liq, t0: t, visto: t });
  }
  for (const p of [...c.pos]) {
    const d = pares[p.par];
    if (hueco) { p.hueco = true; p.visto = t; }             // mientras estaba parado no hubo vigilancia
    if (!d || !(d.precio > 0) || d.liq == null) {
      if (t - p.visto >= r.sinDatos) cerrar(c, p, 0, "desaparecido", t);
      continue;
    }
    p.visto = t; p.precio = d.precio; p.liq = d.liq; p.max = Math.max(p.max, d.precio);
    if (p.salida) {                                         // la venta también llega un ciclo tarde
      if (rnd() < r.fallaVenta) { c.caja -= r.red; c.costes += r.red; continue; }
      const v = p.tokens * p.precio, cobra = valorVenta(p, r);
      c.costes += v - cobra;
      cerrar(c, p, cobra, p.salida, t);
      continue;
    }
    const g = p.precio / p.entrada - 1;
    if (g <= r.stop) p.salida = "stop";
    else if (p.max >= p.entrada * (1 + r.activaTrailing) && p.precio <= p.max * (1 - r.trailing)) p.salida = "beneficio";
    else if (t - p.t0 >= r.maxDuracion) p.salida = "tiempo";
  }
}

export function puedeAbrir(c, r, t) {
  const eq = patrimonio(c, r), dia = Math.floor(t / DIA);
  if (!c.dia || c.dia.d !== dia) c.dia = { d: dia, eq, freno: false };
  if (!c.dia.freno && eq <= c.dia.eq * (1 - r.perdidaDiaria)) { c.dia.freno = true; c.frenos++; }
  return !c.dia.freno && c.pos.length + c.pend.length < r.maxPosiciones && c.caja >= r.minOrden;
}
function pedir(c, d, r, t) {
  const usd = Math.min(patrimonio(c, r) * r.maxPorOperacion, c.caja, d.liq * r.maxDeLiquidez);
  if (usd < r.minOrden) return false;
  c.caja -= usd; c.usados[d.par] = t;
  c.pend.push({ par: d.par, usd, precio: d.precio });
  return true;
}

// Primera mitad del ciclo: actualiza precios y salidas; devuelve los pares con señal que hay que pasar por el filtro antiestafas.
export function avanzar(s, pares, t, rnd = Math.random, hueco = false) {
  if (hueco) s.huecos++;
  for (const c of [s.est, s.ctl]) {
    gestionar(c, pares, s.r, t, rnd, hueco);
    for (const k in c.usados) if (t - c.usados[k] > s.r.edadMax) delete c.usados[k];
  }
  s.ultimo = t;
  const abre = puedeAbrir(s.est, s.r, t);
  puedeAbrir(s.ctl, s.r, t);
  if (hueco || !abre) return [];
  return Object.values(pares).filter((d) => !s.est.usados[d.par] && haySenal(d, s.r, t)).sort((a, b) => aceleracion(b, t) - aceleracion(a, t));
}

// Segunda mitad: riesgo es "ok", "veto" o "?" (no se pudo comprobar: tampoco se entra).
export function decidir(s, d, riesgo, pares, t, rnd = Math.random) {
  if (s.est.usados[d.par] || !puedeAbrir(s.est, s.r, t)) return false;
  if (riesgo === "?") { s.embudo.sinVerificar++; return false; }
  s.embudo.senales++;
  if (riesgo !== "ok") { s.est.usados[d.par] = t; s.embudo.vetados++; return false; }
  if (!pedir(s.est, d, s.r, t)) return false;
  // Control: en ese mismo momento, un par cualquiera sin mirar momento ni riesgo.
  if (puedeAbrir(s.ctl, s.r, t)) {
    const op = Object.values(pares).filter((x) => !s.ctl.usados[x.par] && pasaBase(x, s.r, t));
    if (op.length) pedir(s.ctl, op[Math.floor(rnd() * op.length)], s.r, t);
  }
  return true;
}

export function anotar(s, sol, t) {
  if (sol > 0) { s.sol0 ??= sol; s.sol = sol; }
  const u = s.curva.at(-1);
  if (u && t - u[0] < 5 * MIN) return;
  s.curva.push([t, +patrimonio(s.est, s.r).toFixed(2), +patrimonio(s.ctl, s.r).toFixed(2), +valorSol(s).toFixed(2)]);
  if (s.curva.length > 1200) s.curva = s.curva.filter((_, i, a) => i % 2 === 0 || i === a.length - 1);
}
export const valorSol = (s) => (s.sol0 ? s.r.capital * s.sol / s.sol0 : s.r.capital);

export function resumen(c, r) {
  const h = c.hist, gan = h.filter((x) => x.g > 0), per = h.filter((x) => x.g <= 0), sum = (a) => a.reduce((s, x) => s + x.g, 0);
  const mejor = h.reduce((m, x) => Math.max(m, x.g), 0), eq = patrimonio(c, r);
  return { eq, ops: h.length, aciertos: h.length ? gan.length / h.length : null, mediaGana: gan.length ? sum(gan) / gan.length : null,
    mediaPierde: per.length ? sum(per) / per.length : null, sinMejor: eq - mejor, costes: c.costes, fallidas: c.fallidas };
}
export const META = { ops: 200, dias: 28 };
export function veredicto(s) {
  const e = resumen(s.est, s.r), c = resumen(s.ctl, s.r), dias = (s.ultimo - s.inicio) / DIA, cap = s.r.capital;
  if (e.eq < cap * 0.2) return { tipo: "mal", txt: "Ha perdido más del 80% del dinero ficticio. Con estas reglas no funciona." };
  if (e.ops < META.ops || dias < META.dias) return { tipo: "espera", txt: `Aún no se puede concluir nada: ${e.ops} de ${META.ops} operaciones y ${Math.floor(dias)} de ${META.dias} días.` };
  if (e.eq <= cap) return { tipo: "mal", txt: "Pierde dinero después de costes. No funciona." };
  if (e.eq <= c.eq || e.eq <= valorSol(s)) return { tipo: "mal", txt: "Gana, pero no supera a entrar al azar o a guardar SOL. Las reglas no aportan nada." };
  if (e.sinMejor <= cap) return { tipo: "duda", txt: "Gana solo gracias a una operación. Parece suerte más que método." };
  return { tipo: "bien", txt: "Supera al azar y a SOL en esta prueba. Es una señal, no una garantía: repítela antes de creértela." };
}

// ---------- Laboratorio: noches INVENTADAS a partir de supuestos ----------
export function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function laboratorio({ acierto = 0.35, gana = 0.6, pierde = 0.24, estafa = 0.05, coste = 0.045, ops = 11, noches = 20000, semilla = 1 }) {
  const rnd = azar(semilla), fin = new Float64Array(noches);
  for (let n = 0; n < noches; n++) {
    let cap = 200;
    for (let i = 0; i < ops; i++) {
      const u = rnd();
      // Los aciertos siguen una exponencial de media «gana»: muchos pequeños y alguno enorme.
      const g = u < estafa ? -0.95 : u < estafa + (1 - estafa) * acierto ? -Math.log(1 - rnd()) * gana : -pierde;
      cap += cap * 0.2 * Math.max(-1, g - coste);
    }
    fin[n] = cap;
  }
  fin.sort();
  const q = (p) => fin[Math.floor(p * (noches - 1))], prob = (f) => fin.reduce((s, x) => s + (f(x) ? 1 : 0), 0) / noches;
  return { mediana: q(0.5), p5: q(0.05), p95: q(0.95), max: fin[noches - 1], pierde: prob((x) => x < 200), dobla: prob((x) => x >= 400), post: prob((x) => x >= 5285), noches };
}
