// Versión de terminal: node simulador/noche.mjs [horas] [archivo.json]
import { readFileSync, writeFileSync, existsSync, renameSync } from "node:fs";
import * as M from "./motor.mjs";
import * as red from "./fuentes.mjs";
import { crearCiclo, CADA } from "./ciclo.mjs";
const horas = Number(process.argv[2] || 8), arch = process.argv[3] || "simulacion.json";
if (!(horas > 0)) { console.error("Uso: node simulador/noche.mjs [horas] [archivo.json]"); process.exit(1); }
const s = existsSync(arch) ? JSON.parse(readFileSync(arch, "utf8")) : M.nuevo(Date.now()), paso = crearCiclo(s, red), fin = Date.now() + horas * M.HORA;
let ops = s.est.hist.length;
while (Date.now() < fin) {
  try {
    const r = await paso();
    r.avisos.forEach((a) => console.log("aviso:", a));
    for (; ops < s.est.hist.length; ops++) { const h = s.est.hist[ops]; console.log(h.sim, h.motivo, h.g.toFixed(2)); }
    writeFileSync(arch + ".tmp", JSON.stringify(s)); renameSync(arch + ".tmp", arch);
  } catch (e) { console.log("error:", e.message, e.cause?.code || ""); }
  await new Promise((ok) => setTimeout(ok, CADA));
}
console.log("Bot", M.resumen(s.est, s.r), "Azar", M.resumen(s.ctl, s.r), "SOL", M.valorSol(s).toFixed(2), s.embudo, M.veredicto(s).txt);
