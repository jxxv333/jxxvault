// node --test bot/pruebas.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as M from "./motor.mjs";
const T = Date.UTC(2024, 0, 1), N = 3000;
function mercado(semilla, n = N) {
  const r = M.azar(semilla), d = {};
  for (const s of ["BTC", "AAA", "BBB", "CCC", "DDD", "EEE", "FFF"]) { let p = 100; d[s] = []; for (let i = 0; i < n; i++) { const o = p; p *= Math.exp((r() - 0.495) * 0.05 + Math.sin(i / 150) * 0.003); d[s].push([T + i * M.H4, o, Math.max(o, p) * (1 + r() * 0.01), Math.min(o, p) * (1 - r() * 0.01), p]); } }
  return d;
}
const desde = T + M.PREVIO, d = mercado(3), b = M.correr(M.preparar(d), { desde });

test("no mira al futuro: quitar velas posteriores no cambia lo ya hecho", () => {
  assert.ok(b.ops.length > 20);
  for (const k of [1500, 2200, 2750]) {
    const corte = Object.fromEntries(Object.entries(d).map(([s, v]) => [s, v.slice(0, k)])), c = M.correr(M.preparar(corte), { desde });
    assert.deepEqual(c.curva, b.curva.slice(0, c.curva.length));
    const fin = T + k * M.H4, ya = (o) => o.t1 && o.t1 <= fin; assert.deepEqual(c.ops.filter(ya), b.ops.filter((o) => ya(o)).slice(0, c.ops.filter(ya).length));
  }
});
test("el dinero cuadra y respeta los límites", () => {
  assert.ok(Math.abs(b.caja + b.pos.reduce((s, p) => s + p.op.usd, 0) - b.ops.reduce((s, o) => s + (o.g || 0), 0) - 1000) < 1e-6); assert.ok(b.caja >= 0);
  for (const o of b.ops) { const eq = b.curva.filter((x) => x[0] <= o.t0).at(-1)[1]; assert.ok(o.usd <= eq * 0.2 + 1e-6); assert.ok(b.ops.filter((x) => x.t0 <= o.t0 && (x.t1 || Infinity) > o.t0).length <= 5); }
});
test("compra y vende siempre peor que el precio de mercado", () => {
  const P = M.preparar(d); for (const o of b.ops) { const i = (o.t0 - P.t0) / M.H4; assert.ok(o.p0 > P.m[o.sim].o[i]); if (o.motivo === "tocó el stop") assert.ok(o.p1 < o.p0); }
});
test("con bitcoin cayendo no compra", () => {
  const x = mercado(3); x.BTC = x.BTC.map((v, i) => { const p = 1e5 * 0.999 ** i; return [v[0], p, p, p * 0.999, p * 0.999]; }); assert.equal(M.correr(M.preparar(x), { desde }).ops.length, 0);
});
test("una cripto que deja de cotizar se vende y no bloquea", () => {
  const x = mercado(3); for (const s of ["AAA", "BBB", "CCC"]) x[s] = x[s].slice(0, 2000); const r = M.correr(M.preparar(x), { desde });
  assert.ok(r.pos.every((p) => p.m.fin === N - 1)); assert.ok(r.curva.every((p) => Number.isFinite(p[1])));
});
test("prueba recién empezada: sin operaciones y con el capital intacto", () => {
  const r = M.correr(M.preparar(d), { desde: T + N * M.H4 + 1 }); assert.equal(r.ops.length, 0); assert.equal(r.caja, 1000); assert.equal(M.resumen(r.ops, r.curva, 1000).eq, 1000);
});

// ---------- bolsa ----------
import * as B from "./bolsa.mjs";
import { readFileSync } from "node:fs";
const base = JSON.parse(readFileSync(new URL("./bolsa.json", import.meta.url)));
test("bolsa: no mira al futuro y el dinero cuadra", () => {
  const D = B.unir(base), o = { desde: Date.UTC(2007, 0, 1) }, t = B.correrBolsa(D, o), k = 3000, c = B.correrBolsa({ t: D.t.slice(0, k), SPY: D.SPY.slice(0, k), QQQ: D.QQQ.slice(0, k) }, o);
  assert.deepEqual(c.curva, t.curva.slice(0, c.curva.length));
  const g = t.ops.reduce((s, x) => s + (x.g || 0), 0); assert.ok(Math.abs((t.pos ? t.pos.op.usd : t.caja) - 1000 - g) < 1e-6);
});
test("bolsa: une cierres recientes sin saltos", () => {
  const f = 1.7, b = { d: base.d.slice(0, 1000), SPY: base.SPY.slice(0, 1000), QQQ: base.QQQ.slice(0, 1000) }, r = (s) => ({ d: base.d.slice(900, 1200), c: base[s].slice(900, 1200).map((x) => x * f) }), D = B.unir(b, r("SPY"), r("QQQ"));
  assert.equal(D.t.length, 1200); assert.ok(Math.abs(D.QQQ[1199] / base.QQQ[1199] - 1) < 1e-9); assert.equal(B.unir(b, null, null).t.length, 1000);
});
