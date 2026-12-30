// Motor del bot. Dinero SIEMPRE ficticio: no hay cuenta, claves ni forma de enviar una orden.
// Es una función pura de las velas: con los mismos precios da las mismas operaciones, así que no hace falta
// dejarlo encendido. Al abrir la página se recalcula todo desde el día en que empezó la prueba.
export const H4 = 4 * 3600e3, DIA = 24 * 3600e3, SEMANA = 7 * DIA;
export const PREVIO = 200 * DIA;      // historia que necesita antes de la primera decisión
export const REGLAS = { riesgo: 0.01, maxPorOperacion: 0.2, maxPosiciones: 5, minOrden: 10, comision: 0.001, deslizamiento: 0.0015, stopATR: 2.5, trailATR: 3, memoria: 90 * DIA };
export const ESTRATEGIAS = [
  { id: "ruptura", nombre: "Ruptura", compra: "superó su máximo de 10 días" },
  { id: "tendencia", nombre: "Tendencia", compra: "empezó una tendencia de subida" },
  { id: "rebote", nombre: "Rebote", compra: "empezó a recuperarse tras una caída fuerte" },
];
export const azar = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- indicadores: cada valor i usa solo velas hasta i ----------
const nan = (n) => new Float64Array(n).fill(NaN);
function ema(c, n) { const r = nan(c.length), k = 2 / (n + 1); let e = NaN, m = 0, s = 0; for (let i = 0; i < c.length; i++) { if (!(c[i] > 0)) continue; if (m < n) { s += c[i]; if (++m === n) e = s / n; } else e += k * (c[i] - e); r[i] = e; } return r; }
function rsi(c, n) { const r = nan(c.length); let g = 0, p = 0, m = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; if (!Number.isFinite(d)) continue; const a = Math.min(++m, n); g += (Math.max(d, 0) - g) / a; p += (Math.max(-d, 0) - p) / a; if (m >= n) r[i] = g + p ? 100 * g / (g + p) : 50; } return r; }
function atr(h, l, c, n) { const r = nan(c.length); let a = 0, m = 0; for (let i = 1; i < c.length; i++) { const x = Math.max(h[i], c[i - 1]) - Math.min(l[i], c[i - 1]); if (!Number.isFinite(x)) continue; a += (x - a) / Math.min(++m, n); if (m >= n) r[i] = a; } return r; }

export function preparar(datos) {
  let a = Infinity, b = -Infinity;
  for (const v of Object.values(datos)) if (v.length) { a = Math.min(a, v[0][0]); b = Math.max(b, v.at(-1)[0]); }
  const n = Math.round((b - a) / H4) + 1, m = {};
  for (const [sim, v] of Object.entries(datos)) {
    if (!v.length) continue;
    const o = nan(n), h = nan(n), l = nan(n), c = nan(n);
    let fin = 0;
    for (const k of v) { const i = Math.round((k[0] - a) / H4); o[i] = k[1]; h[i] = k[2]; l[i] = k[3]; c[i] = k[4]; fin = i; }
    const e20 = ema(c, 20), e50 = ema(c, 50), e200 = ema(c, 200), rs = rsi(c, 14), at = atr(h, l, c, 14);
    const entra = ESTRATEGIAS.map(() => new Uint8Array(n)), sale = ESTRATEGIAS.map(() => new Uint8Array(n)), fuerza = nan(n);
    for (let i = 61; i < n; i++) {
      if (!(at[i] > 0 && e200[i] > 0)) continue;
      let max = 0; for (let j = i - 60; j < i; j++) if (h[j] > max) max = h[j];
      entra[0][i] = c[i] > max && c[i] > e200[i];
      entra[1][i] = e20[i] > e50[i] && e20[i - 1] <= e50[i - 1] && c[i] > e200[i];
      entra[2][i] = rs[i] >= 30 && rs[i - 1] < 30 && c[i] > e200[i] * 0.9;
      sale[1][i] = e20[i] < e50[i]; sale[2][i] = rs[i] > 60;
      fuerza[i] = c[i] / c[i - 60] - 1;
    }
    m[sim] = { sim, o, h, l, c, at, e200, entra, sale, fuerza, fin };
  }
  return { t0: a, n, m, lista: Object.values(m) };
}

const nueva = (cap) => ({ caja: cap, pos: [], ops: [], pend: [], curva: [], cap });
const valor = (c, p, i, r) => { const x = p.m.c[i]; return p.uds * (x > 0 ? x : p.ult) * (1 - r.comision - r.deslizamiento); };
const total = (c, i, r) => c.caja + c.pos.reduce((s, p) => s + valor(c, p, i, r), 0);

function vender(c, p, precio, t, motivo, r) {
  const px = precio * (1 - r.deslizamiento), cobra = p.uds * px * (1 - r.comision);
  c.caja += cobra; c.pos.splice(c.pos.indexOf(p), 1);
  Object.assign(p.op, { t1: t, p1: px, cobra, g: cobra - p.op.usd, motivo });
}

// Una vela de 4 horas para una cartera. `activa` = estrategia que puede abrir (-1: ninguna).
function vela(c, P, i, activa, entradas, r) {
  const t = P.t0 + i * H4;
  for (const p of [...c.pos]) {                                 // ventas decididas en la vela anterior: a la apertura
    if (i > p.m.fin) vender(c, p, p.ult, t, "dejó de cotizar", r);
    else if (p.salida && p.m.o[i] > 0) vender(c, p, p.m.o[i], t, p.salida, r);
  }
  for (const q of c.pend.splice(0)) {                           // compras decididas en la vela anterior
    const o = q.m.o[i]; if (!(o > 0)) continue;
    const usd = Math.min(q.usd, c.caja); if (usd < r.minOrden) continue;
    const px = o * (1 + r.deslizamiento), uds = usd * (1 - r.comision) / px;
    const op = { sim: q.m.sim, k: q.k, t0: t, p0: px, usd };
    c.caja -= usd; c.ops.push(op);
    c.pos.push({ m: q.m, k: q.k, uds, op, max: px, stop: px - r.stopATR * q.atr, ult: o });
  }
  for (const p of [...c.pos]) {
    const { o, l, c: ci, at } = p.m; if (!(ci[i] > 0)) continue;
    // Si abre ya por debajo del stop se vende a ese precio peor, no al del stop.
    if (l[i] <= p.stop) { vender(c, p, Math.min(o[i], p.stop), t + H4, p.stop > p.op.p0 ? "protegió la ganancia" : "tocó el stop", r); continue; }
    p.ult = ci[i]; p.max = Math.max(p.max, ci[i]); p.stop = Math.max(p.stop, p.max - r.trailATR * at[i]);
    if (p.k >= 0 && p.m.sale[p.k][i]) p.salida = p.k === 2 ? "rebote completado" : "se acabó la tendencia";
  }
  const eq = total(c, i, r);
  if (activa !== -1) {
    let libres = r.maxPosiciones - c.pos.filter((p) => !p.salida).length;
    if (libres > 0) for (const m of entradas(i)) {
      if (!libres) break;
      if (c.pos.some((p) => p.m === m)) continue;
      const dist = r.stopATR * m.at[i] / m.c[i]; if (!(dist > 0)) continue;
      const usd = Math.min(eq * r.riesgo / dist, eq * r.maxPorOperacion);
      if (usd >= r.minOrden) { c.pend.push({ m, k: activa, usd, atr: m.at[i] }); libres--; }
    }
  }
  c.eq = eq;
  return eq;
}
const porFuerza = (P, k) => (i) => P.lista.filter((m) => m.entra[k][i]).sort((a, b) => b.fuerza[i] - a.fuerza[i]);

// El bot: tres estrategias practican en la sombra y cada semana usa la que mejor ha ido en los últimos 90 días.
// Si ninguna gana, o si bitcoin está en tendencia bajista, no compra.
export function correr(P, { capital = 1000, desde, reglas = {} }) {
  const r = { ...REGLAS, ...reglas }, sombra = ESTRATEGIAS.map(() => nueva(1000)), hist = ESTRATEGIAS.map(() => new Float64Array(P.n)), ent = ESTRATEGIAS.map((_, k) => porFuerza(P, k));
  const bot = nueva(capital), i0 = Math.max(0, Math.ceil((desde - P.t0) / H4)), mem = Math.round(r.memoria / H4), btc = P.m.BTC, decisiones = [];
  let k = -1, sem = null;
  for (let i = 0; i < P.n; i++) {
    const t = P.t0 + i * H4, alza = btc.c[i] > btc.e200[i];
    ESTRATEGIAS.forEach((_, j) => { hist[j][i] = vela(sombra[j], P, i, alza ? j : -1, ent[j], r); });
    if (i < i0) continue;
    const w = Math.floor((t - 4 * DIA) / SEMANA);               // lunes 00:00 UTC
    if (w !== sem) {
      sem = w;
      const notas = hist.map((h) => (i >= mem && h[i - mem] > 0 ? h[i] / h[i - mem] - 1 : 0));
      const j = notas.indexOf(Math.max(...notas)); k = notas[j] > 0 ? j : -1;
      decisiones.push({ t, k, notas });
    }
    bot.curva.push([t + H4, vela(bot, P, i, alza ? k : -1, k >= 0 ? ent[k] : null, r)]);
  }
  return { ...bot, k, decisiones, alza: btc.c[P.n - 1] > btc.e200[P.n - 1], t: P.t0 + P.n * H4, r };
}

// Mismo tamaño, stops, costes y filtro de bitcoin, pero eligiendo qué y cuándo comprar al azar.
export function correrAzar(P, { capital = 1000, desde, prob, semilla }) {
  const r = REGLAS, c = nueva(capital), rnd = azar(semilla), i0 = Math.ceil((desde - P.t0) / H4);
  const btc = P.m.BTC, e = (i) => !(btc.c[i] > btc.e200[i]) ? [] : P.lista.filter((m) => m.c[i] > 0 && m.at[i] > 0 && rnd() < prob).sort(() => rnd() - 0.5);
  let max = capital, caida = 0;
  for (let i = i0; i < P.n; i++) { const q = vela(c, P, i, -2, e, r); max = Math.max(max, q); caida = Math.max(caida, 1 - q / max); }
  return { eq: c.eq, ops: c.ops.length, caida };
}

export function comprarYGuardar(P, sims, { capital = 1000, desde, reglas = REGLAS }) {
  const i0 = Math.max(0, Math.ceil((desde - P.t0) / H4)), coste = reglas.comision + reglas.deslizamiento, ms = sims.map((s) => P.m[s]).filter((m) => m?.o[i0] > 0), out = [];
  const uds = ms.map((m) => capital / ms.length * (1 - coste) / m.o[i0]);
  for (let i = i0; i < P.n; i++) out.push([P.t0 + (i + 1) * H4, ms.reduce((s, m, j) => s + uds[j] * m.c[Math.min(i, m.fin)] * (1 - coste), 0)]);
  return out;
}

export function resumen(ops, curva, capital) {
  const h = ops.filter((o) => o.t1), g = h.filter((o) => o.g > 0), p = h.filter((o) => o.g <= 0), s = (a) => a.reduce((x, o) => x + o.g, 0);
  let max = capital, caida = 0; for (const [, v] of curva) { max = Math.max(max, v); caida = Math.max(caida, 1 - v / max); }
  return { eq: curva.length ? curva.at(-1)[1] : capital, ops: h.length, aciertos: h.length ? g.length / h.length : null, mediaGana: g.length ? s(g) / g.length : null, mediaPierde: p.length ? s(p) / p.length : null, caida };
}
