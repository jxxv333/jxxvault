// node --test simulador/
import test from "node:test";
import assert from "node:assert/strict";
import * as M from "./motor.mjs";
import { crearCiclo } from "./ciclo.mjs";
const T = 1.8e12, S = 15000, no = () => 0.99;
const par = (o = {}) => ({ par: "A", mint: "a", sim: "AAA", precio: 1, liq: 1e5, vol5: 9000, vol1h: 20000, compras5: 50, ventas5: 20, cambio5: 5, creado: T - M.HORA, ...o });
function abierta(o) { const s = M.nuevo(T), p = { A: par(o) }; assert.equal(M.avanzar(s, p, T, no).length, 1); assert.ok(M.decidir(s, p.A, "ok", p, T, no)); M.avanzar(s, p, T + S, no); return s; }

test("compra: tamaño máximo y costes", () => {
  const s = abierta(); assert.equal(s.est.pos.length, 1); assert.equal(s.est.caja, 160); assert.equal(s.est.pos[0].usd, 40);
  const eq = M.patrimonio(s.est, s.r); assert.ok(eq < 199 && eq > 197, eq);
});
test("stop: vende una lectura tarde y al precio real, no a -18%", () => {
  const s = abierta(); M.avanzar(s, { A: par({ precio: 0.8 }) }, T + 2 * S, no); assert.equal(s.est.pos.length, 1);
  M.avanzar(s, { A: par({ precio: 0.6 }) }, T + 3 * S, no); assert.equal(s.est.hist[0].motivo, "stop"); assert.ok(s.est.hist[0].g < -16);
});
test("trailing protege la ganancia", () => {
  const s = abierta(); [3, 2.2, 2.2].forEach((precio, i) => M.avanzar(s, { A: par({ precio }) }, T + (i + 2) * S, no));
  assert.equal(s.est.hist[0].motivo, "beneficio"); assert.ok(s.est.hist[0].g > 40);
});
test("retirada de liquidez y par desaparecido", () => {
  const s = abierta(); [2, 3].forEach((i) => M.avanzar(s, { A: par({ precio: 0.5, liq: 0 }) }, T + i * S, no)); assert.equal(s.est.hist[0].cobra, 0);
  const z = abierta(); M.avanzar(z, {}, T + 2 * S, no); assert.equal(z.est.pos.length, 1); M.avanzar(z, {}, T + 11 * M.MIN, no); assert.equal(z.est.hist[0].motivo, "desaparecido");
});
test("compra fallida si el precio se escapa; devuelve el dinero menos la red", () => {
  const s = M.nuevo(T), p = { A: par() }; M.avanzar(s, p, T, no); M.decidir(s, p.A, "ok", p, T, no);
  M.avanzar(s, { A: par({ precio: 1.3 }) }, T + S, no); assert.equal(s.est.fallidas, 1); assert.equal(s.est.caja, 199.9);
});
test("riesgo: veta, y sin comprobar no entra", () => {
  for (const q of ["veto", "?"]) { const s = M.nuevo(T), p = { A: par() }; assert.equal(M.decidir(s, p.A, q, p, T, no), false); assert.equal(s.est.pend.length, 0); }
});
test("freno diario y reinicio al día siguiente", () => {
  const s = M.nuevo(T); assert.ok(M.puedeAbrir(s.est, s.r, T)); s.est.caja = 139; assert.ok(!M.puedeAbrir(s.est, s.r, T + 1)); assert.ok(M.puedeAbrir(s.est, s.r, T + M.DIA));
});
test("tras una interrupción no abre y la marca", () => {
  const s = abierta(), p = { A: par(), B: par({ par: "B" }) }; assert.equal(M.avanzar(s, p, T + M.HORA, no, true).length, 0); assert.ok(s.est.pos[0].hueco);
});
test("ciclo: el dinero cuadra y un fallo de red no cierra nada", async () => {
  const rnd = M.azar(7); let t = T, roto = false; const px = {}; const id = Array.from({ length: 40 }, (_, i) => "P" + i); id.forEach((i) => { px[i] = 1; });
  const red = { descubrir: async () => id, riesgo: async (m) => (m === "P1" ? "veto" : "ok"), precios: async () => { if (roto) throw new Error("red"); return { sol: 100, pares: Object.fromEntries(id.map((i) => { px[i] *= Math.exp((rnd() - 0.5) * 0.12); return [i, par({ par: i, mint: i, sim: i, precio: px[i], vol5: rnd() < 0.05 ? 9000 : 500 })]; })) }; } };
  const s = M.nuevo(T), paso = crearCiclo(s, red, rnd);
  for (let k = 0; k < 2000; k++) { t += S; await paso(() => t); assert.ok(s.est.caja >= -1); assert.ok(s.est.pos.length + s.est.pend.length <= 5); }
  for (const c of [s.est, s.ctl]) {
    assert.ok(c.hist.length > 5);
    const antes = c.caja + c.pend.reduce((a, x) => a + x.usd, 0) + c.pos.reduce((a, x) => a + x.usd, 0) - c.hist.reduce((a, h) => a + h.g, 0);
    assert.ok(antes <= 200.001 && antes > 190, antes); // la diferencia son solo tasas de órdenes fallidas
  }
  const foto = JSON.stringify([s.est, s.ctl]); roto = true; await assert.rejects(paso(() => t + S)); assert.equal(JSON.stringify([s.est, s.ctl]), foto);
});
test("laboratorio: reproducible y con extremos lógicos", () => {
  assert.deepEqual(M.laboratorio({}), M.laboratorio({})); assert.equal(M.laboratorio({ acierto: 0, estafa: 0, noches: 100 }).pierde, 1);
});
