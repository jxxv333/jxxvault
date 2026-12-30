// Une motor y fuentes. Lo usan igual la página y la versión de terminal.
import { avanzar, decidir, anotar, MIN } from "./motor.mjs";
export const CADA = 30000, MAX_VIGILADOS = 87;

export function crearCiclo(s, red, rnd = Math.random) {
  const cache = new Map(), contados = new Set(Object.keys(s.vigilados));
  let nDesc = 0, tDesc = 0;
  return async function paso(ahora = Date.now) {
    const avisos = [];
    let t = ahora();
    if (t - tDesc >= MIN) {
      tDesc = t;
      const lista = nDesc++ % 2 ? "trending_pools" : "new_pools";
      try {
        for (const a of await red.descubrir(lista, 1 + (nDesc >> 1) % 3)) if (!s.vigilados[a]) { s.vigilados[a] = t; if (!contados.has(a)) { contados.add(a); s.embudo.vistos++; } }
      } catch (e) { avisos.push("Buscador: " + e.message); }
    }
    const abiertas = [...new Set([...s.est.pos, ...s.est.pend, ...s.ctl.pos, ...s.ctl.pend].map((p) => p.par))];
    const resto = Object.keys(s.vigilados).filter((a) => !abiertas.includes(a));
    // Si falla la lectura de precios no se toca nada: un fallo de red no es una estafa.
    const { pares, sol } = await red.precios([...abiertas, ...resto]);
    t = ahora();
    const hueco = t - s.ultimo > 2 * MIN && s.curva.length > 0;
    const senales = avanzar(s, pares, t, rnd, hueco);
    for (const d of senales.slice(0, 2)) {
      let q = cache.get(d.mint);
      if (!q) { try { q = await red.riesgo(d.mint); } catch (e) { q = "?"; avisos.push("Filtro antiestafas: " + e.message); } if (q !== "?") cache.set(d.mint, q); }
      decidir(s, d, q, pares, t, rnd);
    }
    // Limpieza: fuera lo viejo y lo que no despega; si no cabe, fuera lo de menos liquidez.
    for (const a of resto) {
      const d = pares[a], visto = t - s.vigilados[a];
      if (visto > 20 * MIN && (!d || !(d.liq >= s.r.liqMin / 2)) || d?.creado && t - d.creado > s.r.edadMax) delete s.vigilados[a];
    }
    const claves = Object.keys(s.vigilados);
    if (claves.length > MAX_VIGILADOS) claves.sort((a, b) => (pares[a]?.liq || 0) - (pares[b]?.liq || 0)).slice(0, claves.length - MAX_VIGILADOS).forEach((a) => delete s.vigilados[a]);
    anotar(s, sol, t);
    return { avisos, pares, elegibles: Object.keys(pares).length };
  };
}
