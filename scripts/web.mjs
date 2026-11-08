// Prepara www/, que es lo que Capacitor mete dentro de la APK.
// - Copia la app (index.html, manifest e iconos). sw.js no se copia: en la APK los archivos ya van dentro (CLAUDE.md, regla 8).
// - Copia capacitor.js (el puente con Android, de node_modules: nada de CDN, regla 1) y lo carga en www/index.html
//   antes del script de la app, registrando los complementos nativos que usa. El index.html de la web no cambia.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const FILES = ["index.html", "manifest.json", "icon-192.png", "icon-512.png"];
const PLUGINS = ["App", "Filesystem", "Share", "NativeBiometric"];   // CapacitorHttp y SystemBars ya vienen en capacitor.js

rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const f of FILES) cpSync(f, `www/${f}`);
cpSync("node_modules/@capacitor/core/dist/capacitor.js", "www/capacitor.js");

const html = readFileSync("www/index.html", "utf8");
const at = html.indexOf("<script>");
if (at < 0 || html.indexOf("<script>", at + 1) > -1) throw new Error("index.html debe tener exactamente un <script> de la app");
const bridge =
  '<script src="capacitor.js"></script>\n' +
  "<script>(function(){var r=window.capacitorExports&&capacitorExports.registerPlugin;if(r)" +
  JSON.stringify(PLUGINS) + ".forEach(function(n){r(n)});})();</script>\n";
writeFileSync("www/index.html", html.slice(0, at) + bridge + html.slice(at));
console.log("www/ listo:", [...FILES, "capacitor.js"].join(", "));
