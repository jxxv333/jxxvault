// Genera index.html juntando src/: la plantilla src/index.html y lo que incluye con
//   /* @include ruta */   (CSS y JS)   o   <!-- @include ruta -->   (HTML y SVG)
// cada uno en su propia línea; la ruta es relativa a src/. index.html se sigue guardando en el repo porque la web
// (PWA) lo abre tal cual. Con --check no escribe nada: falla si index.html no coincide con src/ (para las pruebas).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(root, "src");
const INC = /^[ \t]*(?:\/\* @include (\S+) \*\/|<!-- @include (\S+) -->)[ \t]*$/;

function expand(file, seen = []) {
  if (seen.includes(file)) throw new Error("Inclusión circular: " + [...seen, file].join(" → "));
  const text = readFileSync(join(SRC, file), "utf8");
  return text.split("\n").map((line) => {
    const m = line.match(INC);
    if (!m) return line;
    const inner = expand(m[1] || m[2], [...seen, file]);
    if (!inner.endsWith("\n")) throw new Error(`${m[1] || m[2]} debe acabar en un salto de línea`);
    return inner.slice(0, -1);
  }).join("\n");
}

const out = expand("index.html");
const dest = join(root, "index.html");
if (process.argv.includes("--check")) {
  let cur = "";
  try { cur = readFileSync(dest, "utf8"); } catch {}
  if (cur !== out) { console.error("index.html no coincide con src/: ejecuta «npm run build»."); process.exit(1); }
  console.log("index.html al día con src/.");
} else {
  writeFileSync(dest, out);
  console.log(`index.html generado (${out.split("\n").length} líneas, ${Math.round(out.length / 1024)} KB).`);
}
