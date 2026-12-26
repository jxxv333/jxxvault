// Pruebas de Jxxvault: «npm test». Comprueba que index.html está al día con src/, prepara www/ (la APK),
// levanta un servidor local y ejecuta cada tests/*.test.cjs en Chromium (Playwright). Uno concreto: npm test -- copia
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { execFileSync, spawn } from "node:child_process";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cpus } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css" };
execFileSync("node", ["scripts/build.mjs", "--check"], { cwd: root, stdio: "inherit" });
execFileSync("node", ["scripts/web.mjs"], { cwd: root, stdio: "inherit" });

const server = createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\.\.+/g, "");
  try { const body = await readFile(join(root, p.endsWith("/") ? p + "index.html" : p)); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));
const base = `http://localhost:${server.address().port}/`;

const only = process.argv.slice(2);
const files = (await readdir(join(root, "tests"))).filter((f) => f.endsWith(".test.cjs") && (!only.length || only.some((o) => f.includes(o)))).sort();
let bad = [];
// varias a la vez (cada una abre su propio navegador); la salida se enseña entera al acabar cada una
const cola = [...files], a_la_vez = Math.max(1, Math.min(4, cpus().length));
await Promise.all(Array.from({ length: a_la_vez }, async () => {
  for (let f; (f = cola.shift());) {
    let out = "";
    const code = await new Promise((r) => { const c = spawn("node", [join(root, "tests", f)], { env: { ...process.env, JXX_BASE: base } });
      c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d)); c.on("close", r); });
    console.log(`\n▶ ${f}\n${out.trimEnd()}`);
    if (code) bad.push(f);
  }
}));
server.close();
console.log(bad.length ? `\n✗ Fallan: ${bad.join(", ")}` : `\n✓ ${files.length} archivos de pruebas, todo bien.`);
process.exit(bad.length ? 1 : 0);
